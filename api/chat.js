// Rota /api/chat do Assistente da LINA.
//
// GET  -> {ok: true} quando há chave da API configurada (a página usa isso
//         para decidir entre o modo IA e o modo offline).
// POST -> {messages: [{role, content}, ...]} e devolve a resposta em texto,
//         em streaming.
//
// Funciona como Vercel Function (api/chat.js) e também como rota do Next.js
// (copie para app/api/chat/route.js junto com o _prompt.js).
//
// Custo: usa o Claude Haiku 5.5, o modelo mais barato, com respostas curtas e
// a base de conhecimento em cache. Qualquer erro da API (sem chave, créditos
// esgotados, limite de gasto) vira 503 e a página cai para o modo offline,
// então o chat nunca fica fora do ar.

import Anthropic from "@anthropic-ai/sdk";
import { REGRAS, BASE } from "./_prompt.js";

const MODEL = "claude-haiku-5-5";
const MAX_TOKENS = 800;          // respostas curtas
const MAX_MENSAGENS = 12;        // histórico enviado ao modelo
const MAX_CARACTERES = 1000;     // por pergunta
const LIMITE_POR_IP = 20;        // perguntas por janela
const JANELA_MS = 10 * 60 * 1000;

const SYSTEM_FIXO = `${REGRAS}\n\nBASE DE CONHECIMENTO:\n${BASE}`;
const pedidos = new Map();       // limite por IP, por instância (melhor esforço)

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

function excedeuLimite(ip) {
  const agora = Date.now();
  const lista = (pedidos.get(ip) || []).filter((t) => agora - t < JANELA_MS);
  lista.push(agora);
  pedidos.set(ip, lista);
  if (pedidos.size > 5000) pedidos.clear();
  return lista.length > LIMITE_POR_IP;
}

function limparMensagens(bruto) {
  if (!Array.isArray(bruto)) return null;
  const msgs = [];
  for (const m of bruto.slice(-MAX_MENSAGENS)) {
    if (!m || (m.role !== "user" && m.role !== "assistant")) return null;
    if (typeof m.content !== "string") return null;
    const content = m.content.trim().slice(0, m.role === "user" ? MAX_CARACTERES : 4000);
    if (content) msgs.push({ role: m.role, content });
  }
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return null;
  return msgs;
}

export function GET() {
  return json(200, { ok: Boolean(process.env.ANTHROPIC_API_KEY) });
}

export async function POST(request) {
  if (!process.env.ANTHROPIC_API_KEY) return json(503, { error: "sem_chave" });

  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "anon";
  if (excedeuLimite(ip)) return json(429, { error: "limite" });

  let corpo;
  try {
    corpo = await request.json();
  } catch {
    return json(400, { error: "json_invalido" });
  }
  const messages = limparMensagens(corpo && corpo.messages);
  if (!messages) return json(400, { error: "mensagens_invalidas" });

  const hoje = new Date().toLocaleDateString("pt-BR", {
    day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo",
  });

  const client = new Anthropic({ maxRetries: 1 });
  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    output_config: { effort: "low" },
    // A parte fixa (regras + base) fica em cache; a data vem depois para não invalidá-lo.
    system: [
      { type: "text", text: SYSTEM_FIXO, cache_control: { type: "ephemeral" } },
      { type: "text", text: `Hoje é ${hoje}.` },
    ],
    messages,
  });

  // Espera o primeiro evento antes de responder: assim um erro da API
  // (chave inválida, créditos esgotados, limite de gasto) vira 503 e a
  // página troca para o modo offline, em vez de quebrar no meio da resposta.
  const eventos = stream[Symbol.asyncIterator]();
  let primeiro;
  try {
    primeiro = await eventos.next();
  } catch (err) {
    const status = err instanceof Anthropic.APIError ? err.status : undefined;
    console.error("Erro da API do Claude:", status, err && err.message);
    return json(503, { error: "ia_indisponivel", status });
  }

  const enc = new TextEncoder();
  const corpoResposta = new ReadableStream({
    async start(controller) {
      const texto = (ev) => {
        if (ev && ev.type === "content_block_delta" && ev.delta.type === "text_delta") {
          controller.enqueue(enc.encode(ev.delta.text));
        }
      };
      try {
        if (!primeiro.done) texto(primeiro.value);
        for (let r = await eventos.next(); !r.done; r = await eventos.next()) texto(r.value);
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(enc.encode("Não consigo ajudar com isso. Para dúvidas sobre a LINA, escreva para lina@facom.ufu.br."));
        }
      } catch (err) {
        console.error("Erro no meio da resposta:", err && err.message);
        controller.enqueue(enc.encode("\n\n(A resposta foi interrompida. Tente de novo.)"));
      }
      controller.close();
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(corpoResposta, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}
