// Servidor local mínimo. Atende só este computador (127.0.0.1).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL(".", import.meta.url));
const PORTA = Number(process.env.PORT) || 8080;
const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};

createServer(async (req, res) => {
  try {
    const caminho = decodeURIComponent(new URL(req.url, "http://local").pathname);
    const arquivo = normalize(join(RAIZ, caminho === "/" ? "index.html" : caminho));
    const tipo = TIPOS[extname(arquivo)];
    if (!arquivo.startsWith(RAIZ.endsWith(sep) ? RAIZ : RAIZ + sep) || !tipo) throw new Error("fora do site");
    const corpo = await readFile(arquivo);
    res.writeHead(200, { "Content-Type": tipo, "Cache-Control": "no-cache" }).end(corpo);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Não encontrado");
  }
}).listen(PORTA, "127.0.0.1", () => console.log(`Quebra-cabeça em http://localhost:${PORTA}`));
