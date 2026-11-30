# As skills profills no Codex

As skills deste plugin falam por intenção: escrevem "pergunte com opções (intenção `perguntar`)", e não o nome de uma ferramenta. Este arquivo diz o que cada intenção é no Codex. Leia uma vez por sessão, antes do primeiro passo da primeira skill. O equivalente do Claude Code é o `claude-code.md` ao lado.

O alvo é o app Codex Desktop (o app do ChatGPT com a aba Codex), com a extensão ChatGPT no navegador do usuário. O Codex CLI puro num terminal fica fora do alvo, porque a navegação depende de variáveis que o app injeta.

Cada linha da tabela traz a ferramenta, como saber que ela falta, o que fazer sem ela e a evidência. Verificado quer dizer rodado na máquina do dono, lido na documentação oficial ou no código. Inferido quer dizer deduzido de evidência indireta. Quando a ferramenta falta, siga a coluna "Sem a ferramenta" em vez de pular o passo em silêncio.

Os "verificado" do navegador e da pergunta vêm do Codex Desktop 26.1120 para Linux, em testes só de leitura do próprio Codex em 2026-11-26, na máquina do dono (três rodadas na aba Publicações do LinkedIn para o `rodar-js` e o `rolar`).

## Intenções

| Intenção | No Codex Desktop | Sem a ferramenta | Evidência |
|---|---|---|---|
| `perguntar` | `request_user_input_async`, com opções em toda pergunta (a recomendada primeiro, com "(Recomendado)" e o porquê) | Ferramenta ausente, ou a skill pede escolha de várias: escreva as opções numeradas em texto, marque a recomendada, diga "pode responder mais de um número" quando for o caso, e termine a resposta na pergunta, esperando o comercial | A ferramenta existe na conversa do app: verificado, não disparada. Exigir opções em toda pergunta: verificado no código do CLI 0.172 (`request_user_input`). Escolha de várias numa chamada: não verificado |
| `invocar-skill` | Leia o `SKILL.md` da skill e siga-o: as do plugin ficam em `../<nome>/SKILL.md` a partir da pasta da skill atual; a `humanize-pt-br` fica em `~/.agents/skills/humanize-pt-br/SKILL.md` | Skill externa ausente: siga sem ela e diga em uma frase o que ficou de fora | Verificado: o prompt do Codex manda resolver caminho relativo à pasta do `SKILL.md`; o Codex lê `~/.agents/skills` |
| `chamar-skill-pelo-nome` | O que o comercial digita para chamar uma skill: `$profills` para começar sem saber qual, `$identidade`, `$criar-post` e assim por diante (o nome completo leva o prefixo do plugin, `$profills:criar-post`), ou o pedido em palavras | — | O `$` antes do nome: verificado na documentação (learn.chatgpt.com/docs/build-skills). O Codex lista as skills do plugin como `profills:<skill>`, as sete com o nome novo: verificado em 2026-11-30 com `codex debug prompt-input` (CLI 0.172), com o plugin instalado da pasta do repo num `CODEX_HOME` à parte. Que `$criar-post` sem o prefixo chama a skill do plugin no app: inferido |
| `buscar-web` | A busca web da sessão, quando o Codex a oferece, só para a lista de resultados (título, trecho e endereço): o site da empresa, a página no LinkedIn, o perfil no Instagram. Abrir um resultado é a intenção `abrir-pagina`, pela extensão ChatGPT, nunca pela busca | Sem busca web: a intenção `abrir-pagina` numa busca do Google no navegador do usuário, e leia os resultados com `ler-pagina` | Inferido: o Codex tem busca web, com outro nome e configuração não conferidos |
| `navegador-pronto` | Ferramenta `mcp__cua_repl.js`. Detecção e escolha na seção [Navegador certo](#navegador-certo-na-extensão-chatgpt) | Ferramenta ausente, ou nenhum navegador `type: "extension"` no estado: roteiro da extensão ChatGPT em `skills/navegador/references/instalacao.md` | Verificado |
| `abrir-pagina` | Pelo `cua` do `mcp__cua_repl.js`, numa aba nova do navegador `extension`. A chamada exata é a que a própria ferramenta documenta na sessão | Vai para `navegador-pronto` | Verificado: o teste abriu aba sem pedir permissão. Nome da chamada: não registrado no teste |
| `ler-pagina` | Árvore de acessibilidade da aba, pelo `cua` | Vai para `navegador-pronto` | Verificado: leu LinkedIn e Instagram logados |
| `rodar-js` | `page.playwright.evaluate(codigo)` no objeto da aba, com o código como texto. A ferramenta se descreve como "read-only page scope", e é: existem `document`, `window`, `Number`, `Math`, `Date`, `JSON`, `String`, `Array`, `Object`, `RegExp`, `Set`, `Map`, `isNaN`, `setTimeout`, `Promise` e `console`; faltam `parseFloat`, `parseInt`, `BigInt`, `Uint8Array`, `atob` e `globalThis`. Gravar em `window` lança `TypeError: Cannot add property __garimpo, object is not extensible`, nada do que o JS grava chega à chamada seguinte, e os elementos do DOM não têm `click` (`TypeError: g.click is not a function`). Por isso a extração da `navegacao.md` devolve `escopo: "so_leitura"` aqui e o texto se lê pela linha `TEXTOS`, e a ordenação devolve `clicar` em vez de clicar. O `extracao.test.js` roda os dois blocos num ambiente com essas quatro restrições | Sem JS na aba: leia com `ler-pagina` e registre na nota que a leitura foi à mão | Verificado no Codex Desktop 26.1120: a chamada, a lista de globais, o bloco de ordenação (que começa com `await`) rodando até o `g.click()`, o erro ao gravar em `window`, a falta de estado entre chamadas e a falta de `click`; o bloco de extração antigo rodou até a linha que gravava em `window`. Não verificado: os blocos novos (o `escopo`, a linha `TEXTOS` e o `clicar` da ordenação) numa página real, e o limite de tamanho do retorno. Verificado na quarta rodada: o bloco de extração até o fim com `escopo: "so_leitura"` e a leitura do texto em pedaços com `TEXTOS` |
| `clicar` | `await tab.playwright.getByRole(<papel>, { name: <texto> }).click()` no objeto da aba, fora do `evaluate`, com o papel e o texto que o JS devolveu (use `exact: true` quando o texto é a opção inteira) | O passo que pedia o clique não acontece: na ordenação, `erro_navegacao` com o motivo (passo 5 da `navegacao.md`); em "Exibir mais resultados", pare com o que carregou | Verificado no Codex Desktop 26.1120: os dois cliques da ordenação por Recentes, com `getByRole` pelo papel e pelo texto que o bloco devolveu, e o rótulo final "Classificar por: Recentes" |
| `rolar` | A tecla End pelo `cua`, ou a rolagem dele (há `cua.scroll` no código do app) | Clique em "Exibir mais resultados"; sem isso, pare a coleta com o que carregou | Verificado no Codex Desktop 26.1120: `await tab.scroll([x, y], "down", 1)` rolou a aba Publicações e a extração seguinte trouxe mais posts. A tecla End rolou numa rodada (0 a 7.566 px) e quase nada em outra (210 px): depois de rolar, confira a posição e use `tab.scroll` se ela não mudou |
| `capturar-tela` | Não há captura gravada em disco: a ferramenta devolve a imagem em bytes | `screenshot: null`, como manda a tabela de erros da `navegacao.md` | Verificado no Codex Desktop 26.1120 |
| `fechar-aba` | Pelo `cua`, só nas abas que a sessão abriu | — | Verificado: os testes fecharam as abas que abriram |
| `mostrar-pagina` | Não há Artifact. Grave o HTML autocontido (tudo inline) em `DADOS/catalog/_dashboard.html` e abra com `abrir-arquivo` | O comando não abriu: dê o caminho e peça para ele abrir o arquivo com dois cliques | Verificado no Codex Desktop 26.1120 que o `xdg-open` abre HTML local. O plugin `visualize` do app desenha na conversa, mas não é usado aqui |
| `abrir-arquivo` | Abrir um HTML local no navegador padrão do computador, pelo shell da sessão: `xdg-open "<arquivo>"` no Linux, `open "<arquivo>"` no Mac, `start "" "<arquivo>"` no Windows. Diga também o caminho, no formato do sistema dele Quando a skill pede uma seção da página (`#nome`), passe o endereço `file://` do arquivo com a seção no fim, em vez do caminho | O comando não abriu: dê o caminho e peça para ele abrir o arquivo com dois cliques | Verificado no Codex Desktop 26.1120 para Linux: o `xdg-open` abriu HTML local. Mac e Windows: inferido |
| `instrucoes-da-pasta` | O Codex lê `DADOS/AGENTS.md` quando a pasta é aberta como projeto no app | O Codex não lê `CLAUDE.md` (só com `project_doc_fallback_filenames`) | Verificado com `codex debug prompt-input` (CLI 0.172). Abrir a pasta como projeto no app: inferido, rótulo do botão não conferido |
| `instalar-plugin` | Seção [Plugin](#plugin) | — | Verificado no CLI 0.172 (`codex plugin --help`) |
| `instalar-skill-externa` | `npx skills add othavi0/skills --skill humanize-pt-br -g -y -a codex`; instalada quando `~/.agents/skills/humanize-pt-br/SKILL.md` existe | — | Inferido: o `npx skills` aceita `-a <agente>`; o Codex lê `~/.agents/skills` (verificado) |

## Navegador certo na extensão ChatGPT

1. **Estado**: rode `cua.getState()` pelo `mcp__cua_repl.js`. Com a extensão conectada, ele devolve o navegador com `type: "extension"` e um `extensionInstanceId` (verificado). Ferramenta ausente, erro de conexão ou nenhum navegador `type: "extension"` quer dizer que a extensão falta ou está desligada neste computador: conduza o roteiro de instalação. Diante de um erro estranho do `cua`, rode `mcp__cua_repl.js_reset` uma vez e `cua.getState()` de novo. Se voltar o mesmo erro, siga o roteiro de instalação.
2. **Qual navegador**: use só navegador `type: "extension"`. O `type: "iab"` é o navegador de dentro do app, sem os logins do comercial, e a coleta nunca passa por ele. Com mais de um `extension` (por exemplo Chrome e Brave, ou dois perfis), cada um vem com `family`, `name` e às vezes `profileName` (lido no código do app 26.1120, não exercitado). Pergunte (intenção `perguntar`) em qual deles o LinkedIn e o Instagram estão logados, uma opção por navegador, e use o escolhido na sessão inteira. Com um só, use-o e anuncie em uma frase: "abrindo no seu <nome do navegador>".
3. **Sem cache**: aqui não há cache em disco nem escolha entre computadores, porque a extensão ChatGPT fala com o app deste computador. O arquivo `~/.config/profills-navegador/browser` é só do Claude in Chrome.
4. **Prontidão**: abra uma aba própria, navegue e confirme que ela carregou lendo dado estruturado (o título da aba pela árvore de acessibilidade, ou `document.title` por JS de leitura), nunca por captura de tela.
5. **Handoff**: o navegador (`name` e `extensionInstanceId`) e o identificador da aba aberta.

Diante de login, captcha ou "atividade incomum" no meio da coleta, pare e peça ao comercial no chat, como no Claude.

Os contornos dos blocos JS da `navegacao.md` e da `navegacao-instagram.md` existem por causa do Claude in Chrome: o `_` a cada 4 dígitos no id, o espaço a cada 4 caracteres no código do post do Instagram e o texto em pedaços de 850. Aqui eles não atrapalham. Tire os `_` e os espaços e junte os pedaços do mesmo jeito.

O que se sabe dos blocos no Codex Desktop:

- Os blocos do Instagram não guardam estado nem clicam, e o `extracao.test.js` os roda no ambiente com as restrições daqui. Numa página real do Instagram no Codex Desktop eles não foram rodados. O que foi medido no Codex Desktop é que 15 comentários carregam ao abrir um post.
- Não foi medido se o retorno do `evaluate` também corta texto longo. A soma dos pedaços contra `texto_chars` mostra quando cortou.
- Os blocos de comentários da `prospectar` (`comentarios-linkedin.md` e `comentarios-instagram.md`) seguem as mesmas regras e rodaram aqui só no `comentarios.test.js`.

## Plugin

O app Codex Desktop e o CLI dividem a mesma pasta `~/.codex` (inferido: o app escreveu o `~/.codex/config.toml` que o CLI lê, verificado). Com o CLI no terminal:

| Passo | Comando |
|---|---|
| Conferir | `codex plugin list` mostra `profills@profills-skills` com `installed, enabled`. Se mostra `profills-skills@profills-skills`, é a instalação de antes de 2026-11-30, com os nomes antigos das skills: vá à linha "Trocar a instalação antiga" |
| Instalar | `codex plugin marketplace add https://github.com/profillsbrasil/profills-skills` e depois `codex plugin add profills@profills-skills` |
| Atualizar | `codex plugin marketplace upgrade`, que traz a versão nova do marketplace instalado pela URL do GitHub; depois `codex plugin remove profills@profills-skills` e `codex plugin add profills@profills-skills`, que reinstalam o plugin com ela. Marketplace adicionado de uma pasta local (o repo-fonte): só o `remove` e o `add` |
| Trocar a instalação antiga | `codex plugin remove profills-skills@profills-skills`, depois `codex plugin marketplace upgrade` e por fim `codex plugin add profills@profills-skills`. O marketplace continua com o nome `profills-skills`; só o plugin mudou de nome |
| Skill nova não aparece | Fechar e abrir o app Codex Desktop |

Evidência das linhas acima:

- Medido pelo dono no Codex Desktop: `codex plugin remove` e `codex plugin add` atualizam um plugin de marketplace local, e `codex plugin marketplace upgrade` só vale para marketplace Git (o `upgrade` se descreve como "Refresh configured Git marketplace snapshots" no `--help` do CLI 0.172).
- Inferido, sem rodar com o plugin renomeado: o `remove` e o `add` depois do `upgrade` num marketplace Git, e a sequência inteira da troca da instalação antiga.

Sem o CLI no terminal, o caminho é o próprio app: **Plugins**, e o "+" no plugin (documentação learn.chatgpt.com/docs/plugins; adicionar um marketplace pelo app não foi conferido). Dentro de uma conversa do app, a skill que está rodando a partir de `~/.codex/plugins/cache/` já prova que o plugin está instalado.

## Codex ausente

A extensão ChatGPT só trabalha pelo app ChatGPT desktop (aba Codex). Sem o app, conduza pela página oficial do ChatGPT desktop para o sistema do usuário, com login na conta do ChatGPT. A configuração da extensão fica dentro do app, em **Settings** e depois **Computer Use** (documentação learn.chatgpt.com/docs/chrome-extension).

## Shell

O app roda os comandos no shell do sistema. Linux e Mac usam Bash. No Windows, o shell do app não foi conferido: descubra qual é pelo primeiro comando que rodar (erro de sintaxe em `command -v` quer dizer PowerShell) e use a coluna certa de `skills/preparar/references/shell.md`.
