<div align="center">

# Assistente da LINA

**Chatbot de dúvidas da LINA, a Liga de Robótica e Inteligência Artificial da FACOM-UFU.**

Responde sobre a liga, o processo seletivo, as regras de participação e o certificado, com base no site, no edital e no estatuto.

![HTML](https://img.shields.io/badge/HTML%20%2B%20JS-puro-0000e6?style=flat-square)
![Claude](https://img.shields.io/badge/IA-Claude-182aca?style=flat-square)
![Vercel](https://img.shields.io/badge/deploy-Vercel%20gr%C3%A1tis-060c86?style=flat-square)

</div>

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
    S -- ok --> C[Claude Haiku 5.5<br/>+ base de conhecimento]
    S -- "sem chave, sem créditos<br/>ou fora do ar" --> K[Modo offline:<br/>respostas prontas]
    C --> R([Resposta])
    K --> R
```

A página tenta três caminhos, nesta ordem:

1. **Dentro do claude.ai** (como artifact): usa o Claude da própria pessoa.
2. **Num servidor com a rota `/api/chat`** (Vercel ou o site da liga): a rota chama a API do Claude com a chave guardada no servidor.
3. **Em qualquer outro caso**: modo offline, com respostas prontas por palavra-chave.

Se a IA falhar no meio do caminho (por exemplo, quando os créditos acabam), a página passa sozinha para o modo offline. **O chat nunca fica fora do ar e nunca gera cobrança além do crédito que existir na conta.**

## Publicando de graça (Vercel)

Você precisa de duas contas gratuitas. Só o dono de cada conta pode criá-las.

**1. Chave da API do Claude**
1. Crie uma conta em [console.anthropic.com](https://console.anthropic.com). Contas novas recebem créditos grátis para testar a API.
2. Em **API Keys**, crie uma chave e copie (começa com `sk-ant-`).
3. **Não cadastre cartão nem ative recarga automática.** Assim o gasto nunca passa dos créditos grátis: quando eles acabam, o bot continua no ar no modo offline.

**2. Deploy na Vercel**
1. Entre em [vercel.com](https://vercel.com) com sua conta do GitHub. O plano Hobby é gratuito.
2. **Add New → Project** e importe este repositório. Não precisa mudar nenhuma configuração.
3. Em **Environment Variables**, adicione `ANTHROPIC_API_KEY` com a chave do passo 1.
4. Clique em **Deploy**. Em um minuto, o chat fica em `https://<nome-do-projeto>.vercel.app`.

Para trocar ou tirar a chave, edite a variável na Vercel e faça um novo deploy. Sem a chave, o site continua funcionando no modo offline.

### Quanto custa

| Item | Valor |
| --- | --- |
| Modelo | Claude Haiku 5.5: US$ 0,10 por milhão de tokens de entrada e US$ 0,50 por milhão de saída |
| Uma pergunta | cerca de US$ 0,0007, com regras, base e histórico. Fica menos com o cache da base |
| Mil perguntas | cerca de US$ 0,70 |
| Vercel Hobby | grátis |

### Proteções contra picos

- Até **20 perguntas a cada 10 minutos por pessoa** (por IP). Depois disso, o bot pede para esperar.
- Respostas curtas (no máximo 800 tokens), histórico de até 12 mensagens e perguntas de até 1.000 caracteres.
- A base de conhecimento vai em cache, então cada pergunta repetida sai mais barata.
- O teto real é o crédito da conta: sem recarga automática, não existe cobrança surpresa.

## No site da liga (Next.js)

A rota foi escrita no formato que o Next.js também entende. Para colocar o chat em `lina.facom.ufu.br`:

1. Copie `api/chat.js` para `app/api/chat/route.js` e `api/_prompt.js` para `app/api/chat/_prompt.js`.
2. Rode `npm install @anthropic-ai/sdk` no projeto do site.
3. Coloque `ANTHROPIC_API_KEY` nas variáveis de ambiente do servidor.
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

Sem `ANTHROPIC_API_KEY`, o chat abre no modo offline. Com a variável definida, usa a IA.

## Atualizando o que o bot sabe

1. Edite o [`base-de-conhecimento.md`](base-de-conhecimento.md) (por exemplo, quando sair um edital novo) ou o [`regras-do-assistente.md`](regras-do-assistente.md).
2. Rode `python build.py`.
3. Faça commit e push. A Vercel publica a nova versão sozinha.

As respostas do modo offline ficam no array `FAQ`, dentro do `template.html`.

## Fontes

A base de conhecimento foi montada a partir de:

- o site oficial: [lina.facom.ufu.br](https://lina.facom.ufu.br);
- o Edital 01/2026 do processo seletivo;
- o projeto da liga e a minuta do estatuto;
- o Regimento das Ligas Acadêmicas da FACOM (Resolução CONFACOM nº 24, de 28/07/2025).

Quando as fontes discordam (por exemplo, 12h ou 16h semanais), vale o que está no site.

## Próximos passos

- [ ] Publicar na Vercel para a liga testar.
- [ ] Colocar o chat no site da liga (veja a seção "No site da liga").
- [ ] Atualizar a base quando sair o próximo edital.
- [ ] Levar o mesmo bot para o WhatsApp ou o Discord da liga.

---

<sub>O nome, o logo e as informações da LINA pertencem à liga. Na dúvida, confirme sempre no [site oficial](https://lina.facom.ufu.br) ou pelo e-mail lina@facom.ufu.br.</sub>
