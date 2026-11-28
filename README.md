<div align="center">

# Assistente da LINA

**Chatbot de dúvidas da LINA, a Liga de Robótica e Inteligência Artificial da FACOM-UFU.**

Responde sobre a liga, o processo seletivo, as regras de participação e o certificado, com base no site, no edital e no estatuto.

![HTML](https://img.shields.io/badge/HTML%20%2B%20JS-puro-0000e6?style=flat-square)
![Claude](https://img.shields.io/badge/IA-Claude-182aca?style=flat-square)
![Sem dependências](https://img.shields.io/badge/depend%C3%AAncias-zero-060c86?style=flat-square)

</div>

## Demonstração

<video src="https://github.com/BrenoSalgado/lina-chatbot/raw/main/demo/chatlina-demo.mp4" controls muted width="100%"></video>

<p align="center">
  <a href="https://youtu.be/0H5kRkBHMJg"><img src="demo/capa.png" alt="Assistente da LINA respondendo perguntas sobre a liga" width="100%"></a>
  <br>
  <a href="https://youtu.be/0H5kRkBHMJg"><b>▶ Assistir à demonstração no YouTube</b></a> · <a href="demo/chatlina-demo.mp4">baixar o vídeo (.mp4)</a>
</p>

## O que ele faz

- **Responde em linguagem natural** sobre a LINA: o que é a liga, as divisões, o processo seletivo, as horas exigidas, faltas, certificado, trancamento, contato.
- **Não inventa.** As respostas saem só da [base de conhecimento](base-de-conhecimento.md). Quando a informação não está lá, ele indica o e-mail da liga.
- **Sabe a data de hoje.** Por exemplo, avisa que o processo seletivo 2026-02 já acabou, em vez de mandar a pessoa se inscrever.
- **Tem modo offline.** Sem acesso à IA, ele responde por palavras-chave com cerca de 17 respostas prontas para as dúvidas mais comuns.
- **Segue a identidade visual da LINA:** as mesmas cores, fontes (Sora e Inter Tight) e logo do [site oficial](https://lina.facom.ufu.br), com tema claro e escuro e layout para celular.

## Como funciona

```mermaid
flowchart LR
    P([Pergunta]) --> M{IA disponível?}
    M -- sim --> C[Claude + base de conhecimento]
    M -- não --> K[Busca por palavras-chave<br/>nas respostas prontas]
    C --> R([Resposta])
    K --> R
```

O `build.py` junta o `template.html` (a interface) com o `base-de-conhecimento.md` (o que o bot sabe) e gera o `index.html`, um arquivo único e sem dependências.

No modo IA, cada pergunta vai para o Claude junto com as regras do assistente e a base inteira. As regras são: responder em português, ser curto, usar só a base e nunca inventar datas, nomes ou vagas. As últimas mensagens da conversa também vão junto, para ele entender perguntas de acompanhamento como "e se eu faltar?".

## Estrutura

```
lina-chatbot/
├── index.html                # o chatbot pronto (gerado pelo build.py)
├── template.html             # interface: HTML, CSS e JS
├── base-de-conhecimento.md   # tudo o que o bot sabe sobre a LINA
├── build.py                  # junta template + base → index.html
└── demo/                     # vídeo e imagem do README
```

## Rodando localmente

```bash
python build.py                 # gera o index.html
python -m http.server 8000      # abre em http://localhost:8000
```

Rodando localmente, o chat funciona no **modo offline**. O modo com IA usa o Claude quando a página é publicada como artifact no [claude.ai](https://claude.ai).

## Atualizando o que o bot sabe

1. Edite o [`base-de-conhecimento.md`](base-de-conhecimento.md). Por exemplo, quando sair um edital novo, troque as datas e as vagas.
2. Rode `python build.py`.
3. Publique o `index.html` de novo.

As respostas do modo offline ficam no array `FAQ`, dentro do `template.html`.

## Fontes

A base de conhecimento foi montada a partir de:

- o site oficial: [lina.facom.ufu.br](https://lina.facom.ufu.br);
- o Edital 01/2026 do processo seletivo;
- o projeto da liga e a minuta do estatuto;
- o Regimento das Ligas Acadêmicas da FACOM (Resolução CONFACOM nº 24, de 28/07/2025).

Quando as fontes discordam (por exemplo, 12h ou 16h semanais), vale o que está no site.

## Próximos passos

- [ ] Colocar o chat no site da liga: uma rota `/api/chat` no Next.js chamando a API do Claude, mais um botão flutuante com esta interface.
- [ ] Atualizar a base quando sair o próximo edital.
- [ ] Levar o mesmo bot para o WhatsApp ou o Discord da liga.

---

<sub>O nome, o logo e as informações da LINA pertencem à liga. Na dúvida, confirme sempre no [site oficial](https://lina.facom.ufu.br) ou pelo e-mail lina@facom.ufu.br.</sub>
