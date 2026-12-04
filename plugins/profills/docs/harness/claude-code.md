# As skills profills no Claude Code

As skills deste plugin falam por intenção: escrevem "pergunte com opções (intenção `perguntar`)", e não o nome de uma ferramenta. Este arquivo diz o que cada intenção é no Claude Code. Leia uma vez por sessão, antes do primeiro passo da primeira skill. O equivalente do Codex é o `codex.md` ao lado.

Cada linha da tabela traz a ferramenta, como saber que ela falta, o que fazer sem ela e a evidência. Verificado quer dizer rodado nesta máquina, lido na documentação oficial ou no código. Inferido quer dizer deduzido de evidência indireta. Quando a ferramenta falta, siga a coluna "Sem a ferramenta" em vez de pular o passo em silêncio.

## Intenções

| Intenção | No Claude Code | Sem a ferramenta | Evidência |
|---|---|---|---|
| `perguntar` | `AskUserQuestion`: até 4 perguntas por chamada, a opção recomendada primeiro, com o porquê; `multiSelect: true` quando a skill pede escolha de várias | No modo `-p` a ferramenta não existe: escreva as opções numeradas em texto, marque a recomendada, diga "pode escolher mais de uma" quando for o caso, e termine a resposta na pergunta | Verificado: ferramenta desta sessão; ausência em `-p` na documentação do Claude Code |
| `invocar-skill` | Ferramenta `Skill` com o nome da skill (`preparar`, `humanize-pt-br`; com o plugin instalado, o nome vem com o prefixo do plugin, `profills:preparar`) | Leia o `SKILL.md` da skill (as do plugin ficam em `../<nome>/SKILL.md` a partir da pasta da skill atual) e siga-o | Verificado |
| `chamar-skill-pelo-nome` | O que o comercial digita para chamar uma skill: `/profills` para começar sem saber qual, `/identidade`, `/criar-post` e assim por diante. Com o plugin instalado, o nome completo leva o prefixo do plugin, `/profills:criar-post` | — | Verificado: a lista de skills da sessão mostra as skills de plugin como `<plugin>:<skill>`. Que o nome curto (`/criar-post`) chama a skill do plugin: inferido |
| `buscar-web` | `WebSearch`, só a lista de resultados (título, trecho e endereço): é com ela que a lista acha o site da empresa, a página no LinkedIn e o perfil no Instagram. Abrir um resultado é a intenção `abrir-pagina`, pelo Browse, no navegador do usuário; `WebFetch` não se usa, nem para página pública | Sem `WebSearch`: a intenção `abrir-pagina` numa busca do Google no navegador do usuário, e leia os resultados com `ler-pagina` | Verificado: ferramenta desta sessão |
| `navegador-pronto` | O Browse, pelo servidor MCP `browse`: as ferramentas `mcp__browse__status`, `mcp__browse__tabs` e `mcp__browse__execute`. Se vierem adiadas, carregue as três numa chamada só de `ToolSearch`: `select:mcp__browse__status,mcp__browse__tabs,mcp__browse__execute`. Detecção, escolha do navegador e handoff em [`browse.md`](browse.md), seção "Navegador pronto" | As três ferramentas não aparecem por nome: roteiro de `skills/navegador/references/instalacao.md`, com `claude` no lugar de `<agente>` nos comandos do `browse.md` | Verificado nesta máquina em 2026-12-01: o servidor está em `~/.claude.json`, e `claude mcp get browse` o mostra conectado |
| `abrir-pagina` | Linha `abrir-pagina` do [`browse.md`](browse.md) | Vai para `navegador-pronto` | Verificado |
| `ler-pagina` | Linha `ler-pagina` do [`browse.md`](browse.md) | Vai para `navegador-pronto` | Verificado |
| `rodar-js` | Linha `rodar-js` do [`browse.md`](browse.md): `page.evaluate` dentro do `mcp__browse__execute`, no escopo da própria página | Sem ela, leia com `ler-pagina` e registre na nota que a leitura foi à mão | Verificado em páginas reais do LinkedIn e do Instagram em 2026-12-01 |
| `clicar` | Linha `clicar` do [`browse.md`](browse.md) | Vai para `navegador-pronto` | Verificado na ferramenta |
| `preencher` | Linha `preencher` do [`browse.md`](browse.md) | Vai para `navegador-pronto` | Verificado numa página de teste; nas redes, não medido |
| `anexar-arquivo` | Linha `anexar-arquivo` do [`browse.md`](browse.md). Copie antes os arquivos para a pasta do Browse com a ferramenta `Bash` | Não anexou: entregue ao comercial o caminho dos arquivos, na ordem, e ele anexa na tela aberta | Verificado numa página de teste no Linux; nas redes, não medido |
| `rolar` | Linha `rolar` do [`browse.md`](browse.md) | Clique em "Exibir mais resultados" (intenção `clicar`); sem isso, pare a coleta com o que carregou | Verificado |
| `capturar-tela` | Linha `capturar-tela` do [`browse.md`](browse.md). Copie o arquivo da pasta temporária para o destino com a ferramenta `Bash` | Falhou ou não gravou: `screenshot: null`, como manda a tabela de erros da `navegacao.md` | Verificado no Linux |
| `fechar-aba` | Linha `fechar-aba` do [`browse.md`](browse.md), só nas abas que a sessão abriu | — | Verificado |
| `mostrar-pagina` | O dashboard da coleta: carregue as skills `artifact-design` e `dataviz` e publique com a ferramenta `Artifact` (página privada em claude.ai), link na conversa. A página de variações da `criar-post` não passa por aqui: é arquivo local, aberto com `abrir-arquivo` | Sem `Artifact` (sessão sem a ferramenta): grave o HTML autocontido em `DADOS/catalog/_dashboard.html` e abra com `abrir-arquivo` | Verificado: ferramenta desta sessão |
| `abrir-arquivo` | Abrir um HTML local no navegador padrão do computador, pela ferramenta `Bash`: `xdg-open "<arquivo>"` no Linux, `open "<arquivo>"` no Mac, `start "" "<arquivo>"` no Git Bash do Windows (`Start-Process "<arquivo>"` no PowerShell). Diga também o caminho, no formato do sistema dele Quando a skill pede uma seção da página (`#nome`), passe o endereço `file://` do arquivo com a seção no fim, em vez do caminho | O comando falhou ou não há tela (SSH, sessão remota): dê o caminho e peça para ele abrir o arquivo com dois cliques | Inferido: os comandos do sistema são os mesmos que o Codex roda; no Claude Code não foram rodados com a página |
| `instrucoes-da-pasta` | O Claude Code lê `DADOS/CLAUDE.md`, que só traz a linha `@AGENTS.md` e importa `DADOS/AGENTS.md`. O comercial abre o Claude dentro da pasta: `cd "<caminho da pasta>"` e depois `claude` | Sem `CLAUDE.md` na pasta, o Claude Code lê o `AGENTS.md` sozinho a partir da 2.1.277 | Verificado na documentação ("Share one file with other coding tools", em code.claude.com/docs/en/memory) e ao vivo em 2026-11-26 no Claude Code 2.1.332: `claude -p` numa pasta de dados com só o import no `CLAUDE.md` respondeu o marcador que estava no `AGENTS.md` |
| `instalar-plugin` | Seção [Plugin](#plugin) | — | Verificado (`claude plugin --help`, doc discover-plugins) |
| `instalar-skill-externa` | `npx skills add othavi0/skills --skill humanize-pt-br -g -y -a claude-code`; instalada quando `~/.claude/skills/humanize-pt-br/SKILL.md` existe | — | Verificado em uso |

## Navegador

O navegador é o Browse, igual nos dois harnesses: leia o [`browse.md`](browse.md) antes da primeira página. Aqui só muda o registro. O servidor `browse` fica em `~/.claude.json`, `claude mcp get browse` diz se está conectado, e o agente dos comandos de instalação é `claude`. Depois de instalar, o Claude Code precisa fechar e abrir para as ferramentas `mcp__browse__*` aparecerem.

Na primeira chamada de cada ferramenta o Claude Code pede permissão. Avise o comercial antes da primeira página: "o Claude vai perguntar se eu posso usar o browse; escolha a opção de permitir e não perguntar de novo". Quem escolhe é ele. Não mude a configuração de permissões por ele.

A extensão Claude in Chrome, que o plugin usava até a versão 2.5, não é mais usada. Se ela está instalada, pode ficar: as skills não a chamam.

## Plugin

| Passo | Comando |
|---|---|
| Conferir | `claude plugin list` mostra `profills@profills-skills`. Se mostra `profills-skills@profills-skills`, é a instalação de antes de 2026-11-30, com os nomes antigos das skills: vá à linha "Trocar a instalação antiga" |
| Instalar | `claude plugin marketplace add https://github.com/profillsbrasil/profills-skills` e depois `claude plugin install profills@profills-skills` |
| Atualizar | `claude plugin marketplace update profills-skills` e depois `claude plugin update profills@profills-skills` |
| Trocar a instalação antiga | `claude plugin uninstall profills-skills@profills-skills`, depois `claude plugin marketplace update profills-skills` e por fim `claude plugin install profills@profills-skills`. O marketplace continua com o nome `profills-skills`; só o plugin mudou de nome |
| Skill nova não aparece | Reabrir o Claude Code; se persistir, `claude plugin uninstall profills@profills-skills` e instalar de novo |

Os subcomandos (`install`, `uninstall`, `update`, `marketplace update`) estão no `claude plugin --help`; a troca da instalação antiga, com o plugin renomeado no mesmo marketplace, é inferida: não foi rodada.

Depois de instalar, avise: "pode ser preciso reabrir o Claude Code para as skills novas aparecerem".

## Claude Code ausente

Se `claude` não existe no terminal (`claude: command not found`, ou `'claude' não é reconhecido`), o Claude Code em si não está instalado. Conduza pela página oficial (code.claude.com/docs/en/setup), com o comando do sistema do usuário:

- No Windows, no PowerShell: `irm https://claude.ai/install.ps1 | iex`. Se aparecer `'irm' não é reconhecido`, o usuário está no Prompt de Comando (cmd), e não no PowerShell. Peça para ele abrir o PowerShell (o prompt começa com `PS C:\`).
- No Linux e no Mac: `curl -fsSL https://claude.ai/install.sh | bash`.

Depois, ele abre um terminal novo, roda `claude` e faz login pelo navegador. Funciona quando `claude --version` imprime um número de versão. O plano gratuito do claude.ai não inclui Claude Code: a conta precisa ser Pro, Max, Team ou Enterprise.

## Shell

A ferramenta de shell do Claude Code depende do sistema. Linux e Mac usam Bash. Windows usa Git Bash quando o Git for Windows está instalado, e PowerShell quando ele não está (code.claude.com/docs/en/setup, "Set up on Windows"). As duas formas de cada checagem estão em `skills/preparar/references/shell.md`.
