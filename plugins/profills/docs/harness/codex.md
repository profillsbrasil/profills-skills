# As skills profills no Codex

As skills deste plugin falam por intenção: escrevem "pergunte com opções (intenção `perguntar`)", e não o nome de uma ferramenta. Este arquivo diz o que cada intenção é no Codex. Leia uma vez por sessão, antes do primeiro passo da primeira skill. O equivalente do Claude Code é o `claude-code.md` ao lado.

O alvo é o app Codex Desktop (o app do ChatGPT com a aba Codex), com o Browse no navegador do usuário. O Codex CLI num terminal não é alvo: as skills foram conferidas só no app.

Cada linha da tabela traz a ferramenta, como saber que ela falta, o que fazer sem ela e a evidência. Verificado quer dizer rodado na máquina do dono, lido na documentação oficial ou no código. Inferido quer dizer deduzido de evidência indireta. Quando a ferramenta falta, siga a coluna "Sem a ferramenta" em vez de pular o passo em silêncio.

Os "verificado" da pergunta e do shell vêm do Codex Desktop 26.1120 para Linux, em 2026-11-26, na máquina do dono. O navegador é o Browse desde a versão 3.0 do plugin: o que foi medido dele está no `browse.md`, pelo Claude Code. No Codex, rodou no CLI 0.172 (registro, `status` e uma página de teste); no app Codex Desktop ainda não rodou.

## Intenções

| Intenção | No Codex Desktop | Sem a ferramenta | Evidência |
|---|---|---|---|
| `perguntar` | `request_user_input_async`, com opções em toda pergunta (a recomendada primeiro, com "(Recomendado)" e o porquê) | Ferramenta ausente, ou a skill pede escolha de várias: escreva as opções numeradas em texto, marque a recomendada, diga "pode responder mais de um número" quando for o caso, e termine a resposta na pergunta, esperando o comercial | A ferramenta existe na conversa do app: verificado, não disparada. Exigir opções em toda pergunta: verificado no código do CLI 0.172 (`request_user_input`). Escolha de várias numa chamada: não verificado |
| `invocar-skill` | Leia o `SKILL.md` da skill e siga-o: as do plugin ficam em `../<nome>/SKILL.md` a partir da pasta da skill atual; a `humanize-pt-br` fica em `~/.agents/skills/humanize-pt-br/SKILL.md` | Skill externa ausente: siga sem ela e diga em uma frase o que ficou de fora | Verificado: o prompt do Codex manda resolver caminho relativo à pasta do `SKILL.md`; o Codex lê `~/.agents/skills` |
| `chamar-skill-pelo-nome` | O que o comercial digita para chamar uma skill: `$profills` para começar sem saber qual, `$identidade`, `$criar-post` e assim por diante (o nome completo leva o prefixo do plugin, `$profills:criar-post`), ou o pedido em palavras | — | O `$` antes do nome: verificado na documentação (learn.chatgpt.com/docs/build-skills). O Codex lista as skills do plugin como `profills:<skill>`, as sete com o nome novo: verificado em 2026-11-30 com `codex debug prompt-input` (CLI 0.172), com o plugin instalado da pasta do repo num `CODEX_HOME` à parte. Que `$criar-post` sem o prefixo chama a skill do plugin no app: inferido |
| `buscar-web` | A busca web da sessão, quando o Codex a oferece, só para a lista de resultados (título, trecho e endereço): o site da empresa, a página no LinkedIn, o perfil no Instagram. Abrir um resultado é a intenção `abrir-pagina`, pelo Browse, nunca pela busca | Sem busca web: a intenção `abrir-pagina` numa busca do Google no navegador do usuário, e leia os resultados com `ler-pagina` | Inferido: o Codex tem busca web, com outro nome e configuração não conferidos |
| `navegador-pronto` | O Browse, pelo servidor MCP `browse`: as ferramentas `mcp__browse__status`, `mcp__browse__tabs` e `mcp__browse__execute`. Detecção, escolha do navegador e handoff em [`browse.md`](browse.md), seção "Navegador pronto". O Codex pede aprovação a cada chamada de ferramenta MCP: veja a seção [Navegador](#navegador) | As três ferramentas não aparecem: roteiro de `skills/navegador/references/instalacao.md`, com `codex` no lugar de `<agente>` nos comandos do `browse.md` | Verificado no Codex CLI 0.172 em 2026-12-01: `browse install -a codex` gravou `[mcp_servers.browse]` no `~/.codex/config.toml` (o mesmo arquivo em que o app registra as ferramentas dele), e uma sessão chamou `mcp__browse__status` (`connected: true`) e `mcp__browse__execute` (abriu uma página, leu o título e fechou). No app Codex Desktop: não rodado |
| `abrir-pagina` | Linha `abrir-pagina` do [`browse.md`](browse.md) | Vai para `navegador-pronto` | Verificado no Claude Code; no Codex, inferido |
| `ler-pagina` | Linha `ler-pagina` do [`browse.md`](browse.md) | Vai para `navegador-pronto` | Verificado no Claude Code; no Codex, inferido |
| `rodar-js` | Linha `rodar-js` do [`browse.md`](browse.md): `page.evaluate` dentro do `execute`, no escopo da própria página. O `page.playwright.evaluate` da extensão ChatGPT, de escopo só de leitura, não é mais usado | Sem JS na aba: leia com `ler-pagina` e registre na nota que a leitura foi à mão | Verificado no Claude Code em páginas reais; no Codex, inferido |
| `clicar` | Linha `clicar` do [`browse.md`](browse.md) | O passo que pedia o clique não acontece: na ordenação, `erro_navegacao` com o motivo (passo 5 da `navegacao.md`); em "Exibir mais resultados", pare com o que carregou | Verificado no Claude Code; no Codex, inferido |
| `preencher` | Linha `preencher` do [`browse.md`](browse.md) | Vai para `navegador-pronto` | Verificado no Claude Code numa página de teste; no Codex e nas redes, inferido |
| `anexar-arquivo` | Linha `anexar-arquivo` do [`browse.md`](browse.md). Copie antes os arquivos para a pasta do Browse pelo shell da sessão | Não anexou: entregue ao comercial o caminho dos arquivos, na ordem, e ele anexa na tela aberta | Verificado no Claude Code numa página de teste no Linux; no Codex e nas redes, inferido |
| `rolar` | Linha `rolar` do [`browse.md`](browse.md) | Clique em "Exibir mais resultados"; sem isso, pare a coleta com o que carregou | Verificado no Claude Code; no Codex, inferido |
| `capturar-tela` | Linha `capturar-tela` do [`browse.md`](browse.md). Copie o arquivo da pasta temporária para o destino pelo shell da sessão | Falhou ou não gravou: `screenshot: null`, como manda a tabela de erros da `navegacao.md` | Verificado no Claude Code; no Codex, inferido |
| `fechar-aba` | Linha `fechar-aba` do [`browse.md`](browse.md), só nas abas que a sessão abriu | — | Verificado no Claude Code; no Codex, inferido |
| `mostrar-pagina` | Não há Artifact. Grave o HTML autocontido (tudo inline) em `DADOS/catalog/_dashboard.html` e abra com `abrir-arquivo` | O comando não abriu: dê o caminho e peça para ele abrir o arquivo com dois cliques | Verificado no Codex Desktop 26.1120 que o `xdg-open` abre HTML local. O plugin `visualize` do app desenha na conversa, mas não é usado aqui |
| `abrir-arquivo` | Abrir um HTML local no navegador padrão do computador, pelo shell da sessão: `xdg-open "<arquivo>"` no Linux, `open "<arquivo>"` no Mac, `start "" "<arquivo>"` no Windows. Diga também o caminho, no formato do sistema dele Quando a skill pede uma seção da página (`#nome`), passe o endereço `file://` do arquivo com a seção no fim, em vez do caminho | O comando não abriu: dê o caminho e peça para ele abrir o arquivo com dois cliques | Verificado no Codex Desktop 26.1120 para Linux: o `xdg-open` abriu HTML local. Mac e Windows: inferido |
| `instrucoes-da-pasta` | O Codex lê `DADOS/AGENTS.md` quando a pasta é aberta como projeto no app | O Codex não lê `CLAUDE.md` (só com `project_doc_fallback_filenames`) | Verificado com `codex debug prompt-input` (CLI 0.172). Abrir a pasta como projeto no app: inferido, rótulo do botão não conferido |
| `instalar-plugin` | Seção [Plugin](#plugin) | — | Verificado no CLI 0.172 (`codex plugin --help`) |
| `instalar-skill-externa` | `npx skills add othavi0/skills --skill humanize-pt-br -g -y -a codex`; instalada quando `~/.agents/skills/humanize-pt-br/SKILL.md` existe | — | Inferido: o `npx skills` aceita `-a <agente>`; o Codex lê `~/.agents/skills` (verificado) |

## Navegador

O navegador é o Browse, igual nos dois harnesses: leia o [`browse.md`](browse.md) antes da primeira página. Aqui só muda o registro. O servidor `browse` fica em `~/.codex/config.toml`, na tabela `mcp_servers.browse`, `codex mcp list` o mostra, e o agente dos comandos de instalação é `codex`. Depois de instalar, o app Codex Desktop precisa fechar e abrir para as ferramentas aparecerem.

O Codex pede aprovação para chamada de ferramenta MCP. Avise o comercial antes da primeira página: "o app vai perguntar se eu posso usar o browse; pode permitir". Se o pedido de aprovação oferecer uma opção de permitir sempre para este servidor, é ela que evita uma pergunta por página. Numa sessão sem ninguém para aprovar, a chamada falha com "MCP tool call requires approval": pare e diga isso, sem tentar outro caminho. Existe a chave `default_tools_approval_mode = "approve"` na tabela `mcp_servers.browse`, que tira a pergunta de vez. Ela libera o navegador logado sem confirmação, então só entra se o dono do plugin ou o comercial pedir. Verificado no CLI 0.172: sem a chave a chamada foi recusada numa sessão sem aprovação, e com ela passou. O texto do pedido de aprovação no app: não conferido.

A extensão ChatGPT e a ferramenta de navegação do app, que o plugin usava até a versão 2.5, não são mais usadas. O navegador de dentro do app continua fora: ele não tem os logins do comercial.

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

As skills rodam no app ChatGPT desktop, na aba Codex. Sem o app, conduza pela página oficial do ChatGPT desktop para o sistema do usuário, com login na conta do ChatGPT.

## Shell

O app roda os comandos no shell do sistema. Linux e Mac usam Bash. No Windows, o shell do app não foi conferido: descubra qual é pelo primeiro comando que rodar (erro de sintaxe em `command -v` quer dizer PowerShell) e use a coluna certa de `skills/preparar/references/shell.md`.
