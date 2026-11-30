---
name: acompanhar
description: >-
  Lista de empresas de referência e coleta dos posts delas no LinkedIn e no
  Instagram, no navegador logado. Use para "adiciona a empresa X", "importa
  minha planilha de concorrentes", "quais empresas eu acompanho", "o que as
  empresas andam postando", "analisa os posts da X", "monitorar
  concorrentes", "leitura de tendência" ou re-catalogar.
metadata:
  version: 0.1.0
  author: othavio
  license: MIT
---

# acompanhar

**Harness.** Antes do primeiro passo, leia uma vez por sessão o adaptador do harness em que você roda: `../../docs/harness/claude-code.md` no Claude Code, `../../docs/harness/codex.md` no Codex (os caminhos são relativos a este arquivo; na dúvida, leia os dois e use o que descreve as ferramentas que você tem). Cada intenção citada aqui, como `perguntar` ou `invocar-skill`, está lá com a ferramenta, o jeito de ver que ela falta e o que fazer sem ela.

Esta skill cuida das empresas que o comercial acompanha no LinkedIn e no Instagram. Ela tem dois passos, cada um com o seu arquivo nesta pasta:

| Passo | Arquivo | O que faz |
|---|---|---|
| **lista** | `lista.md` | Mantém a lista de empresas (`DADOS/refs/`) e escreve a seleção da rodada, `DADOS/selection.md` |
| **coleta** | `coleta.md` | Lê no navegador os posts das empresas da seleção e grava a coleta, o perfil, o comparativo e o dashboard |

"Pasta desta skill", nos dois arquivos, é esta pasta: os `scripts/`, as `references/` e os `assets/` dos dois passos ficam aqui.

## 0. Resolva os dados

**Pasta de dados (`DADOS`)**: se o diretório atual está num repo git com `linkedin-data/` na raiz (`git rev-parse --show-toplevel`), `DADOS` é essa pasta; senão é `~/Profills LinkedIn/`. Se nenhuma das duas existe, ou se `DADOS/.profills.json` falta ou traz `versao_dados` menor que 5, invoque a skill `preparar` — ela cria ou atualiza a pasta e confere o resto da instalação.

Concluído quando você tem o caminho de `DADOS` e ele existe em disco.

## 1. Escolha o passo

Decida pelo pedido, nesta ordem, e leia inteiro o arquivo do passo antes de agir:

1. **Pedido sobre a lista**: "adiciona a empresa X", "remove", "atualiza os dados da Y", "quais empresas eu acompanho", "importa minha planilha de concorrentes" → `lista.md`.
2. **Pedido de ver o que as empresas postam**: catalogar, "analisa os posts da X", monitorar concorrentes, leitura de tendência, re-catalogar → `coleta.md`. A seleção da rodada vem antes da coleta: sem `DADOS/selection.md`, com ele vazio ou com linha sem rede, o passo 1 da `coleta.md` manda à `lista.md`, que escreve a seleção e devolve à coleta.
3. **A `pautas` invocou você**: montar a rodada (seleção ausente, sem data ou com data depois de hoje, lista ausente ou com problemas, ou o comercial escolheu uma rodada nova) é a `lista.md`; contas em `faltam_coletar` são a `coleta.md`, que retoma pela data do cabeçalho sem mudar o `selection.md`. Ao terminar, devolva o controle à `pautas`, sem sugestão sua.
4. **Pedido que não diz qual dos dois** ("vê as empresas", "e os concorrentes?"): pergunte com opções (intenção `perguntar`) entre ver o que elas postaram, a recomendada quando a lista já tem empresas, e mexer na lista, a recomendada quando ela está vazia.

Concluído quando você leu o arquivo do passo e está seguindo o fluxo dele. O fecho é o do arquivo: chamada pelo usuário, a skill termina com uma sugestão só; invocada por outra skill, devolve o controle sem sugestão.
