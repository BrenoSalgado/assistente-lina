<div align="center">

# Assistente da LINA

**Chatbot de dúvidas da LINA, a Liga de Robótica e Inteligência Artificial da FACOM-UFU.**

Responde sobre a liga, o processo seletivo, as regras de participação e o certificado, com base no site, no edital e no estatuto.

![HTML](https://img.shields.io/badge/HTML%20%2B%20JS-puro-0000e6?style=flat-square)
![IA](https://img.shields.io/badge/IA-Gemini%20ou%20Claude-182aca?style=flat-square)
![Vercel](https://img.shields.io/badge/deploy-Vercel%20gr%C3%A1tis-060c86?style=flat-square)

</div>

## Teste agora

**[assistente-lina.vercel.app](https://assistente-lina.vercel.app)** (com IA)

Versão reserva, só com respostas prontas: [brenosalgado.github.io/assistente-lina](https://brenosalgado.github.io/assistente-lina/)

## Demonstração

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
    P([Pergunta]) --> S["/api/chat<br/>(Vercel ou site da liga)"]
    S -- ok --> C[Gemini ou Claude<br/>+ base de conhecimento]
    S -- "sem chave, sem cota<br/>ou fora do ar" --> K[Modo offline:<br/>respostas prontas]
    C --> R([Resposta])
    K --> R
```

A página tenta três caminhos, nesta ordem:

1. **Dentro do claude.ai** (como artifact): usa o Claude da própria pessoa.
2. **Num servidor com a rota `/api/chat`** (Vercel ou o site da liga): a rota chama o Gemini (plano gratuito) ou o Claude (pago por uso), com a chave guardada no servidor.
3. **Em qualquer outro caso**, como no GitHub Pages: modo offline, com respostas prontas por palavra-chave.

Se a IA falhar ou a cota do dia acabar, a página responde com o modo offline.

## Publicando de graça com IA (Vercel + Gemini)

São duas contas gratuitas, que só o dono pode criar.

**1. Chave do Gemini**
1. Entre em [aistudio.google.com/apikey](https://aistudio.google.com/apikey) com uma conta Google e crie uma chave.
2. **Não ative o faturamento (billing) nesse projeto.** Sem ele, a chave fica no plano gratuito: quando a cota acaba, o Google recusa o pedido em vez de cobrar.

**2. Deploy na Vercel**
1. Entre em [vercel.com](https://vercel.com) com sua conta do GitHub e escolha o plano Hobby, que é gratuito.
2. **Add New → Project** e importe este repositório. Não precisa mudar nenhuma configuração.
3. Em **Environment Variables**, adicione `GEMINI_API_KEY` com a chave do passo 1.
4. Clique em **Deploy**. O chat fica em `https://<nome-do-projeto>.vercel.app`.

Nunca coloque a chave no código nem no repositório. Para trocar ou tirar a chave, edite a variável na Vercel e faça um novo deploy.

### Limites do plano gratuito

- **Cota diária.** O Google mostra a cota de cada projeto em [aistudio.google.com/rate-limit](https://aistudio.google.com/rate-limit). Relatos de setembro e outubro de 2026 falam em cerca de 15 perguntas por minuto e 500 por dia nos modelos Flash-Lite. A rota tenta o 3.5 Flash-Lite e, se a cota dele acabar, o 3.1 Flash-Lite.
- **Privacidade.** No plano gratuito, o Google pode usar as perguntas para melhorar os produtos dele, com leitura por revisores humanos. Por isso a página pede para não enviar dados pessoais.
- **Idade.** Os [termos da API](https://ai.google.dev/gemini-api/terms) não permitem o uso em sites voltados a menores de 18 anos ou que eles provavelmente acessem. Avalie isso antes de abrir o chat para calouros no site da liga.

### Alternativa paga: Claude

Com `ANTHROPIC_API_KEY` no lugar de `GEMINI_API_KEY`, a rota usa o Claude Haiku 5.5. A API do Claude não tem plano gratuito: é preciso comprar créditos. A estimativa é de US$ 0,0007 por pergunta, ou cerca de US$ 0,70 por mil perguntas.

### Proteções contra picos

- Até **60 perguntas a cada 10 minutos por IP**. O número é folgado porque o Wi-Fi da universidade pode ter um IP só para muita gente (`LIMITE_POR_IP`, em `api/chat.js`). A contagem é aproximada, porque fica na memória de cada instância do servidor.
- Histórico de até 12 mensagens e perguntas de até 1.000 caracteres.
- Se a IA estiver sem cota, a pergunta recebe uma resposta pronta e a próxima tenta a IA de novo.

## No site da liga (Next.js)

A rota foi escrita no formato que o Next.js também entende. Para colocar o chat em `lina.facom.ufu.br`:

1. Copie `api/chat.js` para `app/api/chat/route.js` e `api/_prompt.js` para `app/api/chat/_prompt.js`.
2. Rode `npm install @anthropic-ai/sdk` no projeto do site.
3. Coloque `GEMINI_API_KEY` (ou `ANTHROPIC_API_KEY`) nas variáveis de ambiente do servidor.
4. Sirva o `index.html` numa página do site, por exemplo em `public/chat/index.html`, ou transforme a interface num componente.

## Estrutura

```
assistente-lina/
├── index.html                # o chatbot pronto (gerado pelo build.py)
├── template.html             # interface: HTML, CSS e JS
├── base-de-conhecimento.md   # tudo o que o bot sabe sobre a LINA
├── regras-do-assistente.md   # como o bot deve responder
├── api/
│   ├── chat.js               # rota /api/chat (Vercel ou Next.js)
│   └── _prompt.js            # regras + base para o servidor (gerado pelo build.py)
├── build.py                  # gera index.html e api/_prompt.js
├── dev-server.mjs            # servidor local para testes
└── demo/                     # vídeo e imagem do README
```

## Rodando localmente

```bash
npm install
python build.py
npm run dev                     # http://localhost:3000
```

Sem `GEMINI_API_KEY` nem `ANTHROPIC_API_KEY`, o chat abre no modo offline. Com uma delas definida, usa a IA.

## Atualizando o que o bot sabe

1. Edite o [`base-de-conhecimento.md`](base-de-conhecimento.md) (por exemplo, quando sair um edital novo) ou o [`regras-do-assistente.md`](regras-do-assistente.md).
2. Rode `python build.py`.
3. Faça commit e push. O GitHub Pages publica a nova versão sozinho. A Vercel só faz isso se o projeto estiver conectado a este repositório; sem a conexão, é preciso enviar os arquivos de novo.

As respostas do modo offline ficam no array `FAQ`, dentro do `template.html`.

## Fontes

A base de conhecimento foi montada a partir de:

- o site oficial: [lina.facom.ufu.br](https://lina.facom.ufu.br);
- o Edital 01/2026 do processo seletivo;
- o projeto da liga e a minuta do estatuto;
- o Regimento das Ligas Acadêmicas da FACOM (Resolução CONFACOM nº 24, de 28/07/2025).

Quando as fontes discordam (por exemplo, 12h ou 16h semanais), vale o que está no site.

## Próximos passos

- [x] Publicar o modo offline no GitHub Pages.
- [x] Publicar na Vercel com IA para a liga testar.
- [ ] Colocar o chat no site da liga (veja a seção "No site da liga").
- [ ] Atualizar a base quando sair o próximo edital.
- [ ] Levar o mesmo bot para o WhatsApp ou o Discord da liga.

---

<sub>O nome, o logo e as informações da LINA pertencem à liga. Na dúvida, confirme sempre no [site oficial](https://lina.facom.ufu.br) ou pelo e-mail lina@facom.ufu.br.</sub>
