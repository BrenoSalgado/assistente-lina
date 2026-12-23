// Servidor local para testar: serve a página e a rota /api/chat.
// Uso: ANTHROPIC_API_KEY=... node dev-server.mjs   (ou GEMINI_API_KEY; sem chave, o chat fica no modo offline)
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { Readable } from "node:stream";
import * as rota from "./api/chat.js";

const PORTA = Number(process.env.PORT) || 3000;
const TIPOS = { ".html": "text/html; charset=utf-8", ".md": "text/markdown; charset=utf-8", ".png": "image/png", ".mp4": "video/mp4", ".js": "text/javascript" };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === "/api/chat") {
    const handler = rota[req.method];
    if (!handler) { res.writeHead(405).end(); return; }
    const corpo = req.method === "POST" ? Readable.toWeb(req) : undefined;
    const r = await handler(new Request(url, { method: req.method, headers: req.headers, body: corpo, duplex: "half" }));
    res.writeHead(r.status, Object.fromEntries(r.headers));
    if (r.body) for await (const pedaco of r.body) res.write(pedaco);
    res.end();
    return;
  }
  const caminho = normalize(join(process.cwd(), url.pathname === "/" ? "index.html" : url.pathname));
  if (!caminho.startsWith(process.cwd())) { res.writeHead(403).end(); return; }
  try {
    const dados = await readFile(caminho);
    res.writeHead(200, { "content-type": TIPOS[extname(caminho)] || "application/octet-stream" }).end(dados);
  } catch {
    res.writeHead(404).end("não encontrado");
  }
}).listen(PORTA, "127.0.0.1", () => console.log(`Assistente da LINA em http://localhost:${PORTA}`));
