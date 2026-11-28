# Gera index.html juntando o template com a base de conhecimento.
from pathlib import Path
here = Path(__file__).parent
kb = (here / "base-de-conhecimento.md").read_text(encoding="utf-8")
assert "</script" not in kb.lower()
html = (here / "template.html").read_text(encoding="utf-8").replace("__KB__", kb)
(here / "index.html").write_text(html, encoding="utf-8")
print("index.html:", len(html), "bytes")
