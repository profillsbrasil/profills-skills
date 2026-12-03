---
name: pautas
description: >-
  Boletim do que os concorrentes publicaram no LinkedIn e no Instagram
  desde a última coleta, com cobertura e 3 pautas. Use para "o que os concorrentes
  fizeram", "o que mudou nas empresas que eu acompanho", "me dá pautas
  novas". Não use para catalogar ou gerir a lista de empresas
  (acompanhar) nem para escrever o post (criar-post).
metadata:
  version: 0.1.0
  author: othavio
  license: MIT
---

# pautas

**Harness.** Antes do primeiro passo, leia uma vez por sessão o adaptador do harness em que você roda: `../../docs/harness/claude-code.md` no Claude Code, `../../docs/harness/codex.md` no Codex. Os caminhos são relativos a este arquivo. Na dúvida, leia os dois e use o que descreve as ferramentas que você tem. Cada intenção citada aqui, como `perguntar` ou `invocar-skill`, está lá com a ferramenta, o jeito de ver que ela falta e o que fazer sem ela.

Você responde "o que os concorrentes fizeram". O entregável é o arquivo `DADOS/boletins/AAAA-MM-DD.md`, com o que cada empresa da rodada publicou de novo em cada rede (LinkedIn e Instagram), quem ficou sem cobertura e por quê, e 3 pautas em pt-BR que a `criar-post` transforma em post.

Quem usa é o comercial, não dev. Fale das empresas pelo nome e guarde para você o vocabulário de dentro: slug, `posts.json`, balde. Antes de cada passo longo, como a pesquisa ou a coleta, diga em uma frase o que vai acontecer.

## Medido vs inferido

Data, link, formato, gancho, idioma, engajamento e cadência são medidos: saem do JSON do `boletim.js`, que os lê das coletas, e você os copia sem recalcular. O que cada post indica para o comercial e as pautas são leitura sua e levam o rótulo "(inferido)" no arquivo.

Cada número é de uma conta, a empresa numa rede: a página no LinkedIn ou o perfil no Instagram. Diga sempre de que rede ele é. Curtidas, comentários e cadência de uma rede ficam separados dos da outra, na frase e na pauta, sem soma nem comparação entre o LinkedIn e o Instagram. O único número que o script soma entre redes é a contagem de posts novos.

## O script

```bash
node "<pasta desta skill>/scripts/boletim.js" "<DADOS>"
```

"Pasta desta skill" é o diretório deste `SKILL.md`. O script lê o índice e a seleção dos arquivos, e as coletas do banco `DADOS/indice.db`. Antes de ler, ele cria o banco ou o atualiza das pastas `catalog/raw/`. O banco é derivado e fica fora do git, e apagá-lo não perde nada. A saída é JSON em stdout. Exit 0 é ok. Exit 1 quer dizer que o Node, o índice, a seleção ou uma coleta com data depois de hoje impedem o boletim: leia `problemas` e siga a tabela do passo 1. Exit 2 é pasta errada.

| Campo | Para que serve |
|---|---|
| `empresas[]` | uma por empresa do índice: `nome`, `slug`, `prioridade`, `cobertura` (o balde da empresa, um só: `com_novidade`, `sem_novidade`, `indisponivel`, `sem_rede`, `fora_desta_rodada`), `n_novos` (soma dos posts novos das contas) e `contas[]`. A empresa tem novidade se alguma conta tem. Senão, fica sem novidade se alguma conta ficou. Senão, é indisponível. `sem_rede` é a empresa sem LinkedIn nem Instagram na lista |
| `empresas[].contas[]` | as contas que esta rodada examina: as que a linha da empresa no `selection.md` lista (a lista põe só as vencidas). Cada uma traz `rede` (`linkedin` ou `instagram`), `conta` (o slug no LinkedIn, o handle no Instagram), `cobertura` (um dos três primeiros baldes), `motivo`, `nota` e os campos das linhas abaixo. Empresa `fora_desta_rodada` traz em `contas[]` só `rede`, `conta` e `ultimo_catalogo` |
| `contas[].motivo`, `nota` | por que a conta está no balde (`erro_navegacao`, `coleta_com_erro`, `nao_coletada_nesta_rodada`, `sem_posts`, `pagina_nao_gerenciada` e outros), e a frase da coleta |
| `contas[].novos[]` | os posts da coleta desta rodada que não estavam na coleta anterior da mesma conta: `data`, `url`, `formato`, `hook`, `angulo`, `idioma`, `estrangeiro`, `resumo_pt`, `engajamento` (como a coleta gravou: `likes`, `comentarios`, `reposts`, e no Instagram também `compartilhamentos`), `destaque_da_coleta`. O script compara por `post_id` e, sem ele, pela `url`. Post repetido na mesma coleta conta uma vez. Coleta interrompida (`"concluida": false` no `meta.json`, ou pasta da rodada sem `meta.json`) não serve de anterior |
| `contas[].primeira_coleta` | `true` quando a conta não tem coleta anterior: todos os posts da janela contam como novos |
| `contas[].cadencia` | `posts_por_semana` da coleta anterior e da atual da conta, e a `diferenca`. `mesma_janela: false` quer dizer que as duas não se comparam |
| `rodada` | `data` do cabeçalho, `situacao` (passo 1), `n_empresas` e `n_contas` (o tamanho da rodada), `coletadas` (`nome` e `rede` de cada conta coletada), `faltam_coletar` (por conta: `nome`, `slug`, `rede`, `conta` e a `nota`: antes da rodada, nunca coletada, ou coleta interrompida, sem `meta.json` ou sem `"concluida": true`), `boletim_da_rodada_existe` e o caminho em `boletim_da_rodada`. Coletada nesta rodada segue a regra da coleta: `meta.json` com `"concluida": true` em `catalog/raw/<rede>/<conta>/<data>/`, com data entre a do cabeçalho do `selection.md` e hoje. Pasta com data depois de hoje vira o problema `coleta_no_futuro` (com `empresa`, `rede`, `conta` e `data`), que para o boletim antes da coleta. Sem essa parada, a coleta daria a conta por coletada e o boletim a mostraria faltando de novo, em laço |
| `cobertura`, `totais` | a matriz, com cada empresa num balde só e a situação de cada conta dela (`{nome, slug, contas: [{rede, conta, cobertura, motivo, nota}]}`). `totais.empresas` conta todas as empresas do índice, não só as da rodada, e `totais.posts_novos` conta os posts novos, cada post uma vez |
| `voz_existe`, `arquivo_boletim`, `boletim_do_dia_existe` | se há `voz.md` para ler, o caminho do boletim de hoje dentro de `DADOS`, e se esse arquivo vai ser sobrescrito |
| `avisos[]` | `resumo_pt_ausente` (leia o texto no `posts.json` da pasta indicada e resuma você, com o rótulo "(inferido)"), `janelas_diferentes`, `post_sem_chave`, `post_repetido` (o mesmo post duas vezes na coleta, que o script já conta uma vez), cada um com `empresa` e `rede`. `selecao_fora_do_indice` é empresa da seleção que saiu da lista. `conta_fora_do_indice` é conta que a seleção pede e a lista não traz mais para a empresa, como um Instagram que saiu da linha: ela fica fora do boletim, e você diz isso ao comercial em uma frase |

## Fluxo

A pautas passa pela `acompanhar` em dois pontos, e só neles. Ao invocá-la (intenção `invocar-skill`), diga qual passo dela você quer:

| Quando | Passo da `acompanhar` |
|---|---|
| A rodada precisa ser montada: um problema de seleção ou de índice da tabela do passo 1, ou o comercial escolheu uma rodada nova | lista, no passo 1 |
| `rodada.faltam_coletar` tem conta | coleta, no passo 2 |

Fora desses dois pontos, o boletim sai só do `boletim.js` e a `acompanhar` fica fechada. Isso vale para a rodada de hoje já montada e coletada, para o boletim de uma rodada anterior toda coletada, e para `coleta_no_futuro`, `node_antigo` e `indice_ilegivel`. Os dois pontos são independentes:

- Terminar a rodada anterior passa só pela coleta das contas que faltam. A lista fica de fora e o `selection.md` não muda.
- Rodada nova passa pela lista. Depois dela, a coleta entra só se o `boletim.js` com a seleção nova mostrar conta em `faltam_coletar`.

### 0. Resolva os dados

**Pasta de dados (`DADOS`)**: se o diretório atual está num repo git com `linkedin-data/` na raiz (`git rev-parse --show-toplevel`), `DADOS` é essa pasta; senão é `~/Profills/profills-agente/`. Se nenhuma das duas existe, inclusive quando só existe a pasta antiga `~/Profills LinkedIn/`, ou se `DADOS/.profills.json` falta ou traz `versao_dados` menor que 5, invoque a skill `preparar` sem criar pasta nenhuma — ela cria, muda de lugar ou atualiza a pasta e confere o resto da instalação.

Concluído quando você tem o caminho absoluto de `DADOS` e ele existe no disco.

### 1. Monte a rodada

Rode o script e decida pelos `problemas` e pela `rodada.situacao`, na tabela abaixo. A lista da `acompanhar` regrava a data do cabeçalho do `selection.md`, e com a data nova a coleta reabre, na conta do comercial, as páginas já coletadas. Por isso a lista só entra quando não há rodada a aproveitar ou quando o comercial escolhe uma nova.

| Saída do script | O que fazer |
|---|---|
| `selecao_ausente`, `selecao_sem_redes`, `selecao_sem_data`, `indice_ausente` ou `indice_com_problemas` em `problemas` | Invoque a lista da `acompanhar` para montar a rodada. `selecao_sem_redes` é seleção do formato antigo, que não diz as redes a coletar, e a lista a remonta. A lista monta a rodada pelas camadas de prioridade, pergunta o que faltar (prioridade de empresa nova, troca de empresa) e grava `DADOS/selection.md` com a data de hoje no cabeçalho. Lista de empresas vazia também é com ela: a lista conduz a primeira run. |
| `node_antigo` em `problemas` | O Node da máquina é mais antigo que o 22.13, a versão que o banco das coletas pede. Diga isso ao comercial em uma frase, com a versão, e invoque a `preparar` (intenção `invocar-skill`), que conduz a atualização. Depois rode o script de novo. |
| `indice_ilegivel` em `problemas` | O script da `acompanhar` que lê a lista não respondeu: a instalação está incompleta ou quebrada. Diga isso ao comercial em uma frase e invoque a `preparar` (intenção `invocar-skill`), que confere a instalação. Rode o script de novo uma vez só. Se o problema voltar, pare e diga que a lista não pôde ser lida. |
| `selecao_no_futuro` em `problemas` | A seleção traz uma data depois de hoje, por relógio da máquina adiantado ou edição à mão. Diga isso ao comercial em uma frase, com a data, e invoque a lista da `acompanhar` para remontar a rodada com a data de hoje. |
| `coleta_no_futuro` em `problemas` | A coleta de `empresa` na `rede` está numa pasta de `data` depois de hoje: o relógio ou o fuso do computador estava adiantado quando ela foi gravada. Diga isso ao comercial com o nome e a data, e peça que ele confira a data, a hora e o fuso do computador. A pasta fica como está, sem apagar nem renomear, e a coleta dessa conta não é invocada. Pare aqui. O boletim desta rodada sai quando o script voltar sem esse problema. |
| `situacao: de_hoje` | A rodada de hoje já está montada. Diga isso e siga com ela. A seleção só reabre se o comercial pedir outra rodada. |
| `situacao: anterior_por_terminar` | A rodada de `rodada.data` ficou pela metade. Pergunte com opções (intenção `perguntar`) se ele quer terminar essa rodada, coletando só as contas de `faltam_coletar` (diga o nome e a rede de cada uma), ou montar uma nova pela lista da `acompanhar`, que abre de novo as páginas já coletadas. Recomende terminar. Terminar segue para o passo 2 sem tocar no `selection.md`. |
| `situacao: anterior_sem_boletim` | A rodada de `rodada.data` está toda coletada e ainda não virou boletim. Pergunte com opções (intenção `perguntar`) se ele quer o boletim dessa rodada, sem abrir o LinkedIn nem o Instagram, ou uma rodada nova pela lista da `acompanhar`. Recomende o boletim dessa rodada. |
| `situacao: anterior_com_boletim` | A rodada de `rodada.data` já virou o boletim em `rodada.boletim_da_rodada`. Diga isso e ofereça montar uma rodada nova pela lista da `acompanhar`. Se ele recusar, aponte o boletim que já existe e pare. |

Depois que a lista gravar a seleção, rode o script de novo.

Concluído quando o script voltou sem `problemas` e o comercial sabe qual rodada o boletim cobre: a de hoje, ou a anterior que ele escolheu terminar ou fechar.

### 2. Garanta a coleta

Rode o script e leia `rodada.faltam_coletar`, a lista das contas (empresa e rede) sem coleta desta rodada. Com a lista vazia, siga para o passo 3.

Com contas na lista, invoque a coleta da `acompanhar`. Ela oferece coletar tudo, só as de prioridade Alta ou deixar para depois, e retoma pela data do cabeçalho sem mudar o `selection.md`. Quando a `acompanhar` devolver o controle, rode o script de novo:

- Coleta terminada: a `situacao` vira `anterior_sem_boletim`. Siga para o boletim dessa rodada sem perguntar de novo, porque o comercial já escolheu no passo 1.
- O comercial deixou parte para depois: siga com o que foi coletado. As contas que faltam entram no boletim como indisponíveis, com o motivo "ainda não coletada nesta rodada". A empresa que tem outra conta coletada aparece pelo que essa conta trouxe.

Concluído quando `faltam_coletar` está vazio ou o comercial escolheu deixar as restantes para depois.

### 3. Escreva o boletim

Com `voz_existe: true`, leia `DADOS/voz.md` antes: o que o comercial vende, e para quem, decide o que cada novidade indica. Sem o arquivo, escreva a leitura pelo setor e siga. O boletim não para para montar a identidade.

Grave `DADOS/<arquivo_boletim>` seguindo `assets/boletim-template.md`. Uma segunda rodada no mesmo dia sobrescreve o arquivo do dia. Com `boletim_do_dia_existe: true`, diga isso em uma frase.

O cabeçalho leva a data de hoje, a rodada e o aviso fixo de uma linha do template sobre anúncios de campanha. A rodada é a `rodada.data` com o tamanho dela, `rodada.n_empresas` empresas em `rodada.n_contas` contas. Com `rodada.n_empresas` 3 e `totais.empresas` 5, o certo é "3 empresas": o `totais.empresas` conta o índice inteiro e fica fora do cabeçalho.

Em `## Novidades`, cada empresa de `com_novidade` ganha uma seção, e dentro dela cada conta com `com_novidade` ganha uma subseção ("No LinkedIn", "No Instagram"). Cada post leva data, link, formato, gancho literal e engajamento copiados do JSON, com os contadores da rede dele. Post com `estrangeiro: true` leva o `resumo_pt`, e o gancho fica no idioma original. Conta com `primeira_coleta: true` leva a frase do template. Conta com `cadencia` leva a linha de cadência do template. Conta da mesma empresa sem novidade vira uma linha curta na seção, com a cadência dela quando houver. Cada post ganha uma frase "(inferido)" sobre o que ele indica para o comercial.

Em `## Cobertura`, a tabela dos cinco baldes traz todas as empresas do índice, cada uma num balde só, com o motivo em palavras simples. Empresa com mais de uma conta na rodada leva a situação de cada rede entre parênteses. Conta sem novidade com `cadencia` leva a cadência.

Em `## Pautas para você`, escreva 3 pautas originais em pt-BR. Cada uma cita o post que a sustenta (empresa, rede, data, link) e o ângulo da taxonomia (`../acompanhar/references/taxonomias.md`). Reuse o tema e o ângulo do post e escreva o texto do zero, sem frase copiada nem traduzida dele. Sem nenhum post novo na rodada, apoie as pautas nos posts da coleta mais recente de cada conta (o `posts.json` da `coleta_atual.pasta`) e diga isso no cabeçalho das pautas. Sem post nenhum em disco, escreva que não há pauta nesta rodada e por quê.

Concluído quando:

- o arquivo existe, sem nenhum `<!--` e sem slug ou handle do índice, e as empresas aparecem pelo nome;
- o cabeçalho traz `rodada.n_empresas` e `rodada.n_contas` como o tamanho da rodada;
- cada número bate com o JSON do script e diz de que rede é, incluída a cadência de cada conta que tem `cadencia`, e nenhum número soma ou compara duas redes;
- a matriz cobre todas as empresas do índice;
- as pautas são 3, cada uma com um post com link, ou o arquivo traz a frase de por que não há pauta.

### 4. Atualize o resumo da pasta

Rode `node "<pasta desta skill>/../preparar/scripts/mapa.js" "<DADOS>"`, que atualiza o resumo da pasta em `<DADOS>/AGENTS.md`. Se ele não voltar `ok: true`, avise em uma frase que o resumo não foi atualizado e siga.

Concluído quando o `mapa.js` voltou `ok: true` ou o comercial foi avisado de que o resumo não foi atualizado.

### 5. Feche

Conte ao comercial, em poucas frases, quantas empresas publicaram algo novo, a novidade que mais salta (pelo nome da empresa e a rede), quem ficou sem cobertura e por quê, e o caminho do arquivo. Termine com uma sugestão só: pedir à `criar-post` "gera um post da pauta N do boletim", com a pauta que você recomenda e o porquê em uma frase.

Concluído quando a resposta traz os quatro itens, cita as empresas só pelo nome e termina com uma sugestão só.

## Compliance

Esta skill lê as coletas e grava o boletim e o resumo da pasta, sem navegar. Quem abre o LinkedIn e o Instagram é a `acompanhar`, com as regras dela (`../acompanhar/references/compliance.md`).
