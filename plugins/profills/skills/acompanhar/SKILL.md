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

Antes do primeiro passo, leia uma vez por sessão o adaptador do harness em que você roda: `../../docs/harness/claude-code.md` no Claude Code e `../../docs/harness/codex.md` no Codex. Os caminhos são relativos a este arquivo. Na dúvida, leia os dois e use o que descreve as ferramentas que você tem. Cada intenção citada nesta skill, como `perguntar` ou `invocar-skill`, está no adaptador com a ferramenta, o jeito de ver que ela falta e o que fazer sem ela.

Esta skill cuida das empresas que o comercial acompanha no LinkedIn e no Instagram. Ela tem dois passos, cada um num arquivo desta pasta:

| Passo | Arquivo | O que faz |
|---|---|---|
| lista | `lista.md` | Mantém a lista de empresas (`DADOS/refs/`) e escreve a seleção da rodada, `DADOS/selection.md` |
| coleta | `coleta.md` | Lê no navegador os posts das empresas da seleção e grava a coleta, o perfil, o comparativo e o dashboard |

Nos dois arquivos, "pasta desta skill" é esta pasta. Os `scripts/`, as `references/` e os `assets/` dos dois passos ficam aqui.

## 0. Resolva os dados

**Pasta de dados (`DADOS`)**: se o diretório atual está num repo git com `linkedin-data/` na raiz (`git rev-parse --show-toplevel`), `DADOS` é essa pasta; senão é `~/Profills/profills-agente/`. Se nenhuma das duas existe, inclusive quando só existe a pasta antiga `~/Profills LinkedIn/`, ou se `DADOS/.profills.json` falta ou traz `versao_dados` menor que 5, invoque a skill `preparar` sem criar pasta nenhuma — ela cria, muda de lugar ou atualiza a pasta e confere o resto da instalação.

Concluído quando você tem o caminho de `DADOS` e ele existe em disco.

## 1. Escolha o passo

Decida pelo pedido, na ordem da tabela, e leia inteiro o arquivo do passo antes de agir.

| Pedido | Passo |
|---|---|
| Sobre a lista: "adiciona a empresa X", "remove", "atualiza os dados da Y", "quais empresas eu acompanho", "importa minha planilha de concorrentes" | `lista.md` |
| Ver o que as empresas postam: catalogar, "analisa os posts da X", monitorar concorrentes, leitura de tendência, re-catalogar | `coleta.md`. O passo 1 da `coleta.md` manda à `lista.md` quando `DADOS/selection.md` falta, está vazio ou tem linha sem rede. A lista escreve a seleção e devolve à coleta |
| A `pautas` invocou você para montar a rodada: seleção ausente, sem data ou com data depois de hoje, lista ausente ou com problemas, ou o comercial escolheu uma rodada nova | `lista.md` |
| A `pautas` invocou você com contas em `faltam_coletar` | `coleta.md`, que retoma pela data do cabeçalho sem mudar o `selection.md` |
| Não diz qual dos dois ("vê as empresas", "e os concorrentes?") | Pergunte com opções (intenção `perguntar`): ver o que elas postaram, recomendada quando a lista já tem empresas, ou mexer na lista, recomendada quando ela está vazia |

Concluído quando você leu o arquivo do passo e está seguindo o fluxo dele. O fecho é o do arquivo do passo. Chamada pelo usuário, a skill termina com uma sugestão só. Invocada por outra skill, como a `pautas`, ela devolve o controle sem sugestão.
