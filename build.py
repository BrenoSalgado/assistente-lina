# Gera os arquivos finais a partir das fontes:
#   index.html     = template.html + regras + base de conhecimento (a página)
#   api/_prompt.js = regras + base de conhecimento (o servidor)
import json
from pathlib import Path

here = Path(__file__).parent
kb = (here / "base-de-conhecimento.md").read_text(encoding="utf-8").strip()
regras = (here / "regras-do-assistente.md").read_text(encoding="utf-8").strip()
for nome, texto in (("base", kb), ("regras", regras)):
    assert "</script" not in texto.lower(), f"{nome} não pode conter </script"

html = (here / "template.html").read_text(encoding="utf-8")
html = html.replace("__REGRAS__", regras).replace("__KB__", kb)
(here / "index.html").write_text(html, encoding="utf-8")

js = (
    "// Gerado pelo build.py: não edite aqui. Edite regras-do-assistente.md e base-de-conhecimento.md.\n"
    f"export const REGRAS = {json.dumps(regras, ensure_ascii=False)};\n"
    f"export const BASE = {json.dumps(kb, ensure_ascii=False)};\n"
)
(here / "api" / "_prompt.js").write_text(js, encoding="utf-8")
print(f"index.html: {len(html)} bytes · api/_prompt.js: {len(js)} bytes")
