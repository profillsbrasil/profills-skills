# Instalar e conectar a extensão

Roteiro para quando a ferramenta do navegador não existe, não responde ou não mostra nenhum navegador conectado (intenção `navegador-pronto` do adaptador). O usuário é comercial: conduza um passo por vez e confirme cada um antes do próximo.

Antes de começar, avise o que vai acontecer: "a extensão que deixa eu ler páginas no seu navegador não está pronta nesta máquina. Vou te guiar na instalação, leva uns 3 minutos".

## Qual navegador

A extensão vai no mesmo navegador em que o LinkedIn e o Instagram dele já estão logados, porque a coleta depende desse login e a extensão o aproveita. Com o LinkedIn aberto num navegador e a extensão em outro, a coleta abre deslogada. Se não souber qual é, pergunte qual navegador ele usa no dia a dia para essas redes. As duas extensões funcionam no Chrome e nos derivados de Chromium (Edge, Brave, Opera, Vivaldi; o Claude in Chrome também no Arc). Firefox e Safari ficam fora.

## Claude Code: extensão Claude in Chrome

A extensão só funciona em conta Claude de plano pago. Confira junto com o usuário em claude.ai, em **Settings** e depois **Plan**. Se a conta for gratuita, diga o que muda em vez de parar em silêncio:

- continua funcionando buscar empresas pela web (`acompanhar`, só com o que a busca mostra, sem abrir as páginas) e escrever posts a partir de catálogo já coletado (`criar-post`);
- fica bloqueado coletar posts novos (`acompanhar`), que precisa do navegador logado.

1. Instale a extensão **"Claude"** (desenvolvedor: Anthropic) no navegador da seção acima, pelo link direto da Chrome Web Store, `https://chromewebstore.google.com/detail/claude/fcoeoabgfenejglbffodgkkbkcdhcgfn`, botão "Adicionar ao Chrome".
2. Quando a extensão pedir, ele entra com a mesma conta do claude.ai.
3. Fixe o ícone: o quebra-cabeça no canto do navegador, depois o alfinete ao lado de "Claude". Com o ícone fixo, fica mais fácil ver os pedidos de permissão.
4. Conecte a extensão a esta conversa. O comando, com a opção que vale para sempre, está no adaptador (`claude-code.md`, seção do Claude in Chrome). Se o Claude Code mostrar "Claude wants to use your browser", siga o guiado. Se o caminho alternativo do adaptador reinicia o Claude Code, avise antes que a conversa fecha e peça para ele te chamar de novo quando voltar.
5. Explique as permissões por site. Na primeira ação em cada site aparece uma caixa "Claude in Chrome wants to...", com duas opções: "Allow this action" (só desta vez) e "Always allow actions on this site" (recomendada para os sites de trabalho, como LinkedIn e Instagram). Dá para revogar depois na aba de permissões da extensão.
6. Com o navegador novo na lista de conectados, sugira dar um nome a ele já ("PC escritório", "notebook"). Com vários computadores na conta, o nome é o que evita a aba abrir no lugar errado.

### Se travar

Confira o Claude Desktop antes de repetir os passos genéricos.

| Sintoma | O que fazer |
|---|---|
| Claude Desktop instalado na mesma máquina | A extensão prende no host do Desktop e ignora o Claude Code (issues #55524 no macOS, #58201 no Windows, ambas fechadas sem correção). Não há conserto oficial: desinstale ou desative o Claude Desktop nessa máquina, ou use outra |
| Extensão instalada, mas não conecta | Confira o plano pago ativo, limpe cache e cookies de claude.ai, desabilite extensões conflitantes e conecte de novo pelo comando do adaptador |
| Login por API key ou por `setup-token` | A integração com o navegador fica desligada, porque a extensão não autentica com essa credencial. Entre com a conta do claude.ai no Claude Code |
| Claude Code rodando em WSL | A integração com o navegador não é suportada. Rode o Claude Code no Windows nativo |
| Site não abre | A extensão bloqueia alguns domínios por padrão (bancos, cripto, adulto) |

Fonte oficial para casos fora deste roteiro: coleção "Claude in Chrome" em support.claude.com, e code.claude.com/docs/en/chrome.

## Codex Desktop: extensão ChatGPT

A extensão trabalha pelo app ChatGPT desktop, na aba Codex, logado na conta do ChatGPT. O Codex num terminal comum não usa a extensão. Sem o app, a seção "Codex ausente" do adaptador (`codex.md`) diz o caminho.

1. Instale a extensão **"ChatGPT"** (desenvolvedor: OpenAI) no navegador da seção "Qual navegador", pelo link direto da Chrome Web Store, `https://chromewebstore.google.com/detail/chatgpt/hehggadaopoacecdllhhajmbjkdcmajg`, botão "Adicionar ao Chrome".
2. Ele entra na extensão com a mesma conta do ChatGPT do app.
3. No app ChatGPT desktop, em **Settings** e depois **Computer Use**, ele liga o uso do navegador com a extensão (documentação: learn.chatgpt.com/docs/chrome-extension). Se o app pedir para escolher o navegador, é o da seção "Qual navegador".
4. Fixe o ícone: o quebra-cabeça no canto do navegador, depois o alfinete ao lado de "ChatGPT".
5. Peça para ele dizer "pronto" aqui. Se a ferramenta do navegador continuar ausente nesta conversa, peça para ele abrir uma conversa nova no app e chamar esta skill de novo: a ferramenta entra quando a conversa começa (inferido).

### Se travar

| Sintoma | O que fazer |
|---|---|
| O estado não mostra navegador `extension` | Confira se a extensão está ativa no navegador certo e se o app ChatGPT está aberto, porque a ponte local com o navegador é do app |
| Abriu o navegador de dentro do app, sem o login dele | Esse navegador não serve para coletar. O adaptador manda usar só o navegador da extensão |

Fonte oficial: learn.chatgpt.com/docs/chrome-extension.

## O teste real, nos dois

A instalação só conta quando funciona. No fim do roteiro, faça o teste de verdade:

1. Detecte de novo (intenção `navegador-pronto`) e escolha o navegador pelo Fluxo do `SKILL.md`.
2. Abra uma aba própria (intenção `abrir-pagina`) em `https://www.linkedin.com/feed/`.
3. Leia o título da aba e a URL por dado estruturado (intenção `ler-pagina`, ou `document.title` pela intenção `rodar-js`), nunca por captura de tela.
4. Feche a aba de teste (intenção `fechar-aba`).

| Resultado | Quando | O que fazer |
|---|---|---|
| Passou | O título lido não está vazio e a URL continua em `linkedin.com/feed`: a extensão abriu, leu, e o LinkedIn está logado nesse navegador | Volte ao Fluxo do `SKILL.md` (passo 2) e siga a tarefa original do usuário |
| LinkedIn deslogado | A URL foi para `/login`, `/authwall` ou `/uas/login`: a extensão funciona, mas o LinkedIn não está logado nesse navegador | Peça para ele entrar no LinkedIn ali, ou instalar a extensão no navegador em que já está logado, e repita o teste |
| Falhou | Nenhum navegador, ferramenta que não responde ou aba que não abre | Volte ao passo que travou |

A tarefa original só segue depois do teste que passou. Diga o resultado em uma frase de comercial, com o que foi lido: "abri o LinkedIn no seu Chrome e li o título da página: está funcionando e você está logado". No teste, o título basta: post, nome e mensagem do feed dele ficam fora da leitura e da resposta.
