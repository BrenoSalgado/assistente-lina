// Rota /api/chat do Assistente da LINA.
//
// GET  -> {ok: true} quando há alguma chave de IA configurada (a página usa
//         isso para decidir entre o modo IA e o modo offline).
// POST -> {messages: [{role, content}, ...]} e devolve a resposta em texto,
//         em streaming.
//
// Funciona como Vercel Function (api/chat.js) e também como rota do Next.js
// (copie para app/api/chat/route.js junto com o _prompt.js).
//
// Provedor de IA, conforme a variável de ambiente que existir:
//   GEMINI_API_KEY    -> Gemini Flash-Lite, no plano gratuito do Google
//   ANTHROPIC_API_KEY -> Claude Haiku 5.5 (pago por uso)
// Com as duas, vale o Gemini. Se a IA falhar, a rota devolve 503 e a página
// responde com o modo offline.

import Anthropic from "@anthropic-ai/sdk";
import { REGRAS, BASE } from "./_prompt.js";

const MODEL_CLAUDE = "claude-haiku-5-5";
const MAX_TOKENS = 800;          // respostas curtas
// Se a cota do primeiro modelo acabar, tenta o seguinte.
const MODELOS_GEMINI = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
const URL_GEMINI = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const MAX_TOKENS_GEMINI = 2048;  // folga, caso o modelo gaste tokens pensando
const MAX_MENSAGENS = 12;        // histórico enviado ao modelo
const MAX_CARACTERES = 1000;     // por pergunta
const LIMITE_POR_IP = 60;        // perguntas por janela (o Wi-Fi da UFU pode ser um IP só para muita gente)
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
  return json(200, { ok: Boolean(process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY) });
}

class ErroIA extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

// Cada provedor é um gerador que entrega pedaços de texto.
async function* viaGemini(messages, hoje, signal) {
  let r;
  for (const model of MODELOS_GEMINI) {
    r = await fetch(URL_GEMINI, {
      method: "POST",
      signal,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.GEMINI_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        stream: true,
        max_tokens: MAX_TOKENS_GEMINI,
        messages: [{ role: "system", content: `${SYSTEM_FIXO}\n\nHoje é ${hoje}.` }, ...messages],
      }),
    });
    if (r.ok) break;
    console.error("Erro do Gemini:", model, r.status, (await r.text()).slice(0, 300));
    // Cota esgotada, modelo indisponível ou sobrecarga: vale tentar o próximo.
    if (![404, 429, 500, 503].includes(r.status)) break;
  }
  if (!r.ok) throw new ErroIA(r.status, "Gemini indisponível");

  const dec = new TextDecoder();
  let resto = "";
  for await (const pedaco of r.body) {
    resto += dec.decode(pedaco, { stream: true });
    const linhas = resto.split("\n");
    resto = linhas.pop();
    for (const linha of linhas) {
      if (!linha.startsWith("data:")) continue;
      const dado = linha.slice(5).trim();
      if (!dado || dado === "[DONE]") continue;
      const texto = JSON.parse(dado).choices?.[0]?.delta?.content;
      if (texto) yield texto;
    }
  }
}

async function* viaClaude(messages, hoje, signal) {
  const client = new Anthropic({ maxRetries: 1 });
  const stream = client.messages.stream({
    model: MODEL_CLAUDE,
    max_tokens: MAX_TOKENS,
    output_config: { effort: "low" },
    // A parte fixa (regras + base) fica em cache; a data vem depois para não invalidá-lo.
    system: [
      { type: "text", text: SYSTEM_FIXO, cache_control: { type: "ephemeral" } },
      { type: "text", text: `Hoje é ${hoje}.` },
    ],
    messages,
  }, { signal });
  for await (const ev of stream) {
    if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") yield ev.delta.text;
  }
}

export async function POST(request) {
  const gerar = process.env.GEMINI_API_KEY ? viaGemini : process.env.ANTHROPIC_API_KEY ? viaClaude : null;
  if (!gerar) return json(503, { error: "sem_chave" });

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

  // Espera o primeiro pedaço antes de responder: assim um erro da IA (chave
  // inválida, cota esgotada) vira 503 e a página usa o modo offline, em vez
  // de quebrar no meio da resposta.
  const parar = new AbortController();
  const pedacos = gerar(messages, hoje, parar.signal);
  let atual;
  try {
    atual = await pedacos.next();
    if (atual.done) throw new ErroIA(502, "resposta vazia");
  } catch (err) {
    console.error("Erro da IA:", err && err.status, err && err.message);
    // "ocupada" é passageiro (limite por minuto ou por dia): a página tenta de novo na próxima.
    return json(503, { error: err && err.status === 429 ? "ia_ocupada" : "ia_indisponivel" });
  }

  const enc = new TextEncoder();
  const corpoResposta = new ReadableStream({
    async start(controller) {
      try {
        for (; !atual.done; atual = await pedacos.next()) controller.enqueue(enc.encode(atual.value));
        controller.close();
      } catch (err) {
        if (parar.signal.aborted) return;
        console.error("Erro no meio da resposta:", err && err.message);
        controller.enqueue(enc.encode("\n\n(A resposta foi interrompida. Tente de novo.)"));
        controller.close();
      }
    },
    cancel() {
      parar.abort();
    },
  });

  return new Response(corpoResposta, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}
