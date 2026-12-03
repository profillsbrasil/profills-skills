# Mesma checagem, dois shells

Linux e Mac usam Bash. No Windows, o shell pode ser Git Bash ou PowerShell, conforme o sistema e o harness (a seção Shell do adaptador diz o que se sabe de cada um). Descubra qual você tem pelo primeiro comando que rodar: erro de sintaxe em `command -v` quer dizer PowerShell. Daí em diante, use a coluna desse shell.

`<DADOS>` é um marcador de lugar. Resolva o caminho antes de rodar qualquer linha que o contenha: `linkedin-data/` na raiz do repo-fonte, ou fora dele `$HOME/Profills/profills-agente` no Bash e `$env:USERPROFILE\Profills\profills-agente` no PowerShell. O caminho que o usuário vê está sempre no formato do sistema dele: `/home/nome/Profills/profills-agente` ou `C:\Users\NOME\Profills\profills-agente`.

A pasta antiga, de antes da versão 3.1 do plugin, é `$HOME/Profills LinkedIn` no Bash e `$env:USERPROFILE\Profills LinkedIn` no PowerShell. Quem a muda de lugar é o `scripts/mover-pasta.js`, o mesmo comando nos dois shells, com o Node.

| Checagem | Bash (Linux, Mac, Git Bash) | PowerShell (Windows sem Git) |
|---|---|---|
| Estou num repo git? | `git rev-parse --show-toplevel` | igual. Sem `git` instalado o comando não existe: você não está num repo, a linha seguinte não se aplica, e a pasta vai para `HOME` |
| É o repo-fonte? | `test -f "$(git rev-parse --show-toplevel)/plugins/profills/skills/preparar/SKILL.md"` | `Test-Path "$(git rev-parse --show-toplevel)\plugins\profills\skills\preparar\SKILL.md"` |
| npx existe? | `command -v npx` | `Get-Command npx` |
| Versão do Node (22.13 ou mais nova)? | `node -p process.versions.node` | `node -p "process.versions.node"` |
| humanize-pt-br instalada? | `ls ~/.claude/skills/humanize-pt-br/SKILL.md ~/.agents/skills/humanize-pt-br/SKILL.md 2>/dev/null` (uma linha basta) | `Test-Path "$env:USERPROFILE\.claude\skills\humanize-pt-br\SKILL.md","$env:USERPROFILE\.agents\skills\humanize-pt-br\SKILL.md"` |
| `DADOS` existe com as subpastas? | `ls -d "<DADOS>/refs" "<DADOS>/catalog/raw/linkedin" "<DADOS>/drafts" "<DADOS>/boletins"` | `Test-Path "<DADOS>\refs","<DADOS>\catalog\raw\linkedin","<DADOS>\drafts","<DADOS>\boletins"` |
| A pasta antiga existe? (só fora do repo) | `test -d "$HOME/Profills LinkedIn"` | `Test-Path "$env:USERPROFILE\Profills LinkedIn"` |
| Versão da pasta? | `cat "<DADOS>/.profills.json"` (erro = versão 1) | `Get-Content "<DADOS>\.profills.json"` (erro = versão 1) |
| `voz.md` existe? | `test -f "<DADOS>/voz.md"` | `Test-Path "<DADOS>\voz.md"` |
| Criar `DADOS` | `mkdir -p "<DADOS>/refs" "<DADOS>/catalog/raw/linkedin" "<DADOS>/drafts" "<DADOS>/boletins"` | `New-Item -ItemType Directory -Force "<DADOS>\refs","<DADOS>\catalog\raw\linkedin","<DADOS>\drafts","<DADOS>\boletins"` |
| Marcar pasta nova como versão 5 | `printf '{"versao_dados": 5, "atualizado_em": "%s"}\n' "$(date +%F)" > "<DADOS>/.profills.json"` | `Set-Content -Path "<DADOS>\.profills.json" -Value ('{"versao_dados": 5, "atualizado_em": "' + (Get-Date -Format yyyy-MM-dd) + '"}')` |

O marcador vale só para pasta criada agora, vazia. Pasta que já existia passa pelo `scripts/migrar.js` (passo 4 do `SKILL.md`), que converte o que precisa e grava o marcador por último.

## `.gitignore`, só no caso repo-fonte

Dentro do repo-fonte a pasta é `linkedin-data/` e fica sob git. A seleção da rodada é efêmera e as imagens da coleta são pesadas, então ficam fora. Se `linkedin-data/.gitignore` não existir, crie com este conteúdo:

```
# Dados brutos pesados da coleta — não versionar
catalog/raw/**/screenshots/
catalog/raw/**/*.png
catalog/raw/**/*.jpg

# Seleção ativa é efêmera por sessão
selection.md

# Cópias de segurança da migração da pasta (scripts/migrar.js)
.backup/

# Banco derivado das coletas (banco.js do plugin): refeito dos arquivos a qualquer hora
indice.db
indice.db-wal
indice.db-shm

# Prospecção (skill prospectar): dado de pessoas, só nesta máquina, nunca no git
prospeccao/
```

Ficam versionados de propósito: `refs/`, `catalog/*.md`, `catalog/raw/**/*.json`, `drafts/`, `voz.md`, `AGENTS.md`, `CLAUDE.md` e `.profills.json`. O ignore funciona quando `git check-ignore linkedin-data/selection.md linkedin-data/indice.db linkedin-data/prospeccao/x` responde os três caminhos. Fora do repo-fonte (`~/Profills/profills-agente/`) não há git, e não há nada a ignorar.

## cmd.exe

Os comandos de instalação (o do plugin e o `npx skills add …`) são idênticos no Bash, no PowerShell e também no `cmd.exe`, caso o usuário os digite por conta própria. Para caminhos, o `cmd.exe` é a exceção: ele não expande `~`. Para mandar o usuário abrir a pasta, dê o caminho completo `C:\Users\NOME\Profills\profills-agente`.
