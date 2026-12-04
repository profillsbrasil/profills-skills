# Coleta de posts, o passo coleta da `acompanhar`

Este passo lê no navegador do comercial os posts das contas da seleção e grava a coleta de cada conta, o perfil de cada empresa, o comparativo da rodada e o dashboard.

## Regras de todos os passos

- Separe o medido do inferido. Data, texto, formato e engajamento (likes, comentários) são fatos lidos da página. Tema, tom, ângulo e "hook forte" são leitura sua. Rotule os dois, para o comercial e a `criar-post` saberem o que é dado e o que é palpite: um pico de engajamento é fato, e o motivo dele é hipótese.
- A coleta só lê. Você dirige as contas reais do comercial em sites cujos termos proíbem automação. Curtir, comentar, seguir, conectar, salvar e publicar não fazem parte da coleta: são outro pedido dele, pelas regras de `../navegador/references/agir.md`. No Instagram, stories, mensagens diretas e notificações nem se abrem. Ritmo, volume, parada na detecção e linhagem de cada post estão em `references/compliance.md`, que faz parte do fluxo.
- Na conversa, chame as empresas pelo nome. Slug, dossiê e taxonomia são vocabulário seu, não dele.

## Fluxo

### 0. Localize a pasta de dados

`DADOS` é a pasta de dados que o `SKILL.md` da `acompanhar` resolveu no passo 0 dele, pela regra que está lá.

Concluído quando você tem o caminho de `DADOS` e ele existe em disco.

### 1. Resolva a seleção

Leia `DADOS/selection.md`. Cada linha traz o nome, o slug entre crases, o id numérico da empresa e as contas a coletar nesta rodada, uma por rede:

```markdown
- [Nome da Empresa](refs/<slug>.md) — `<slug>` · id <id numérico ou —> · <setor> · <país> · linkedin `<slug>` · instagram `<handle>`
```

Só as redes da linha entram nesta rodada: a empresa pode vir só com `linkedin`, só com `instagram` ou com as duas. O slug é a chave da empresa (`catalog/<slug>.md`, `refs/<slug>.md`), e a conta é a chave da coleta (`catalog/raw/<rede>/<conta>/…`). No LinkedIn a conta é o slug; no Instagram, o handle. O id é o plano B quando o slug falha na navegação do LinkedIn (`references/navegacao.md`).

Com o arquivo ausente ou vazio, ou com uma linha sem nenhuma rede (seleção do formato anterior), siga antes a lista (`lista.md`, nesta mesma pasta). Ela decide as empresas e as redes, monta a rodada até o limite de páginas e escreve a seleção. Com a seleção escrita, volte a este passo.

A rodada pode ocupar mais de uma sessão. A data do cabeçalho (`# Seleção ativa — AAAA-MM-DD`) marca a rodada. Uma conta que já tem `catalog/raw/<rede>/<conta>/<data>/meta.json` com `"concluida": true` e data entre a do cabeçalho e hoje, as duas inclusive, já foi coletada nesta rodada: tire-a da lista desta sessão e diga ao comercial, pelo nome da empresa e da rede, quais já estavam feitas. Colete de novo só se ele pedir. Assim as de prioridade Alta saem numa sessão e o resto na seguinte, sem repetir página. Pasta com data depois de hoje não conta: ela vem de relógio ou fuso adiantado, e a `pautas` para e avisa o comercial antes de chamar esta skill.

Concluído quando você tem nome, slug e id de cada empresa e a conta de cada rede que falta coletar nesta rodada.

### 2. Carregue o contexto do comercial

Se `DADOS/voz.md` existir, leia-o antes: o produto e o público dele definem o que é relevante nos posts das empresas. Sem o arquivo, catalogue de forma neutra e siga; esta skill não para para montar a identidade.

Concluído quando você sabe o que o comercial vende, ou registrou que está catalogando neutro.

### 3. Fixe a janela

O pedido do comercial escolhe a janela. A contagem de posts que aparecer depois não muda a escolha.

| Janela | Quando | Alcance |
|---|---|---|
| padrão (o default) | todo pedido que não é de tendência | últimos 7 dias, no máximo 5 posts por conta, os mais recentes primeiro. É o alvo para escrever um post oportuno; histórico demais dilui o que está fresco |
| ampliada | ele pede leitura de tendência ("como a X evoluiu nos últimos meses") | os dias combinados com ele (90 é um bom padrão), com teto de posts maior. Avise que a navegação fica mais longa. No Instagram cada post é uma página, então a janela ampliada no Instagram vai em poucas contas por sessão (`references/compliance.md`) |

A janela vai em `janela_dias` no `meta.json` e decide o campo computado da síntese: `destaque_semana` na padrão, `outlier` na ampliada (`references/schema-post.md`).

Concluído quando `janela_dias` e o teto de posts por conta estão escritos para esta rodada.

### 4. Avise, e só então abra o navegador

O comercial está emprestando as contas reais dele. Antes da primeira empresa, diga em texto o tamanho real da rodada:

- quantas empresas faltam coletar, e em quais redes;
- quantas delas são de prioridade Alta (o campo `prioridade` da linha de cada slug em `DADOS/refs/INDEX.md`);
- o tempo aproximado pela conta de `references/compliance.md`, dito como estimativa.

Explique em uma frase o que vai fazer, citando só as redes da rodada: "vou abrir o LinkedIn e o Instagram no seu navegador e ler as páginas das empresas devagar, como se você estivesse rolando o feed. Nada é curtido, comentado, seguido nem publicado."

Então confirme numa pergunta com opções (intenção `perguntar`), com três saídas:

- seguir com a rodada inteira, a recomendada quando a rodada cabe numa sessão pela seção "Tamanho da rodada" de `references/compliance.md`;
- coletar só as de prioridade Alta agora e o resto depois, a recomendada quando aquela seção manda dividir. Sem nenhuma Alta, ou com todas Alta, a opção não aparece;
- deixar para depois.

Se ele escolher só as Alta, colete-as e diga pelo nome quais ficaram para a próxima sessão. O `selection.md` não muda, e a retomada segue a regra do passo 1.

Com o "pode ir", invoque a skill `navegador` (intenção `invocar-skill`). Ela garante o navegador pronto (intenção `navegador-pronto`) e trata a máquina em que ele ainda não está instalado. A coleta começa no handoff dela: navegador selecionado e aba pronta, com o que o adaptador manda declarar.

Concluído quando o comercial ouviu o tamanho da rodada e o tempo estimado, confirmou quais empresas entram nesta sessão, e você tem o id da aba entregue pelo handoff.

### 5. Colete uma conta por vez

Processe uma empresa de cada vez e, dentro dela, uma conta por vez, na ordem da linha (LinkedIn, depois Instagram). Salve o bruto em disco antes de passar à próxima conta: screenshots enchem o contexto rápido, e liberar o material de cada conta mantém a sessão viável numa lista grande.

Cada rede tem o seu arquivo de navegação, com os passos pelas intenções do adaptador, os blocos de JavaScript e os erros: `references/navegacao.md` para o LinkedIn (ordenar por Recentes, rolar o feed, authwall) e `references/navegacao-instagram.md` para o Instagram (o perfil, a grade e um post por página). Para cada conta, salve:

```
DADOS/catalog/raw/<rede>/<conta>/<AAAA-MM-DD>/
├── posts.json        # array de posts (dado estruturado — o artefato primário)
├── meta.json         # seguidores, janela, nº de posts, o status e se a coleta terminou
└── screenshots/      # uma imagem (.png ou .jpg) por post com mídia
```

O `meta.json` diz se a coleta da conta terminou:

1. Antes de abrir a página da conta, crie a pasta do dia e grave o `meta.json` com `slug` (o da empresa, também no Instagram), `coletado_em`, `janela_dias` e `"concluida": false`.
2. Ao terminar a conta, regrave-o inteiro com os campos de `references/schema-post.md` e `"concluida": true`.

Uma sessão que cai no meio deixa `false`, e é por ele que a próxima sessão e a `pautas` sabem que a conta falta. Cada execução cria a pasta do dia, e as pastas de datas anteriores ficam intactas para comparar a cadência semana a semana. Uma segunda rodada no mesmo dia sobrescreve só a pasta de hoje.

Grave um screenshot só quando a captura aconteceu. Se a ferramenta não devolveu o PNG (save indisponível, falha, post que não abriu), grave `screenshot: null` e descreva a imagem em `descricao_visual`, o fallback documentado. Um PNG de 1×1, um arquivo vazio ou uma imagem que você gerou é dado falso, não captura. O `metricas.js` do passo 6 acusa screenshot inexistente ou com menos de 1 KB.

**5a. Extraia o medido.** Rode o JS do arquivo de navegação da rede e preencha, com o retorno dele e o texto literal do post, os campos da tabela Medido de `references/schema-post.md` (o Instagram tem a seção própria lá). No LinkedIn, quando o JS devolve só `texto` ou `imagem`, confira a coluna "Como reconhecer" de `references/taxonomias.md` lendo o card na página (intenção `ler-pagina`, ou o screenshot do post): enquete, newsletter, evento, documento e reshare só aparecem assim. No Instagram o formato do JS vale como está. Concluído quando cada post da janela tem todo campo medido preenchido ou `null` explícito.

**5b. Classifique o inferido.** Leia o texto de cada post e preencha a tabela Inferido do mesmo arquivo, sempre com um valor das taxonomias fechadas de `references/taxonomias.md`; sem sinal claro, `null`. Grave o `idioma` de todo post e, quando ele não for `pt`, o `resumo_pt`: uma ou duas frases fiéis ao texto. `texto` e `hook` ficam no original, sem tradução. Post estrangeiro usa as mesmas taxonomias. Concluído quando todo campo inferido de todo post tem valor da taxonomia ou `null` explícito, e todo post fora do português tem `resumo_pt`.

Conta sem posts na janela é dado, não erro. Grave o `meta.json` com `"status"` diferente de `ok` e uma `"nota"` de uma frase (valores em `references/schema-post.md`) e siga para a próxima conta. A empresa só fica sem perfil quando nenhuma conta dela tem `status: ok`.

Concluído quando cada conta da seleção tem `posts.json` + `meta.json` na pasta do dia, com `status` preenchido e `"concluida": true`.

### 6. Rode as métricas e sintetize o perfil

Antes de escrever qualquer número, rode o script uma vez por conta, sobre a pasta que você acabou de gravar:

```bash
node "<pasta desta skill>/scripts/metricas.js" "<DADOS>/catalog/raw/<rede>/<conta>/<AAAA-MM-DD>"
```

"Pasta desta skill" é o diretório onde este arquivo e o `SKILL.md` da `acompanhar` estão. O script detecta a janela ampliada pelo `janela_dias` do `meta.json`; para forçar, use `--janela padrao|ampliada`.

O script lê `posts.json` + `meta.json` e devolve um JSON de uma rede só, com `rede` e `conta` e mais:

- `n_posts`, `n_posts_com_engajamento_legivel`, `periodo`, `posts_por_semana` e `engajamento_medio`;
- `taxa_normalizada`, pela fórmula de `references/benchmark-mercado.md` (`null` sem seguidores);
- `formato_dominante` + `formatos`, `hooks`, `hook_cabe_no_corte_pct` e `idiomas` (posts por código de idioma);
- conforme a janela do passo 3, `destaque_semana` ou `outliers` (com `media`, `desvio_padrao` e `limiar`; `amostra_insuficiente: true` quando a janela ampliada tem 5 posts ou menos).

O contador pode chegar como número (`12`), string numérica (`"1.200"`) ou o abreviado da UI (`"1,2 mil"`), e o script lê os três. O que ele não consegue ler vira o aviso `engajamento_nao_numerico` (com `post_id` e o valor bruto), e o post sai da média, do destaque e dos outliers em vez de virar zero. Nenhuma estatística sai como `NaN`: quando a entrada não dá conta, o campo vem `null` e o aviso diz por quê.

| Exit | Significa | O que fazer |
|---|---|---|
| `0` | coleta utilizável | leia `avisos` sempre. `ok: false` quer dizer checagem falhando: sem `seguidores`, `seguidores: 0` (taxa impossível), engajamento ilegível, amostra insuficiente, post fora da janela, screenshot inexistente, com prosa no lugar do caminho ou suspeito de placeholder, `destaque_semana` gravado no post errado, `resumo_pt_ausente` em post fora do português. Conserte o que for erro seu e leve para o texto o que for limitação do dado ("sem seguidores: esta empresa não entra na comparação") |
| `1` | `status` diferente de `ok` | sem perfil para esta empresa |
| `2` | pasta ou arquivo errado, ou `posts.json` malformado (não é um array, ou tem item que não é objeto de post) | corrija o caminho, ou regrave o bruto conforme `references/schema-post.md` |

A conta é do script, e a leitura é sua. Todo número do perfil, do `_summary.md`, do dashboard e da sua resposta ao comercial é copiado desse JSON: média, taxa, cadência e destaque não se recalculam em prosa. O número de um post (likes, comentários, reposts) vem do `posts.json`, transcrito como está. Soma ou média que o JSON não traz, como a soma das interações de um post ou o engajamento médio por formato, fica fora:

- certo: `21/08 · 3 likes / 0 comentários / 1 repost`, transcrito do `posts.json`;
- errado: `21/08 · 4 interações`, soma feita à mão.

Número de redes diferentes não se soma nem se compara: o perfil, o `_summary.md` e o dashboard mostram a rede de cada número.

Com os JSON na mão, gere `DADOS/catalog/<slug>.md` seguindo `assets/perfil-template.md`, com um bloco de números por rede coletada. Empresa sem nenhuma conta com `status: ok` fica sem perfil. O relatório em prosa nasce do JSON, e assim a `criar-post` lê o dado estruturado direto.

Na janela padrão (5 posts ou menos), o foco é o que está fresco: por post, o tema, o hook, o formato e o engajamento, mais o `destaque_semana` que o script apontou e o assunto dele. Média, desvio-padrão e outlier estatístico pertencem à janela ampliada.

Todo tema ou padrão citado carrega o recibo: qual post, de que data. Afirmação sem post que a sustente fica de fora.

O template é andaime. Preencha só o bloco de janela desta rodada e apague o outro, apague o bloco de instruções do topo e entregue o arquivo sem nenhum comentário HTML (`<!-- ... -->`): instrução de preenchimento não é conteúdo do perfil.

Na re-catalogação, a pasta do dia é nova e o perfil não: edite o `catalog/<slug>.md` existente. Para cada rede que já tinha coleta, ache a coleta anterior que virou catálogo, a pasta mais recente antes de hoje com `status: ok` e sem `"concluida": false`, e rode o script nela também:

```bash
node "<pasta desta skill>/scripts/metricas.js" "<DADOS>/catalog/raw/<rede>/<conta>/<data da coleta anterior>"
```

Os números de antes saem dessa saída, mesmo quando o perfil antigo já os traz em prosa. Compare os dois JSON e anexe um `## Change Log` no fim de `catalog/<slug>.md`: por rede, cadência, formato dominante e taxa de engajamento, cada um com o número de antes e o de agora. Rede coletada pela primeira vez ganha o bloco dela no perfil, sem Change Log.

Concluído quando:

- cada empresa com alguma conta em `status: ok` tem `catalog/<slug>.md` com todas as seções do template preenchidas, cada afirmação com o post que a sustenta e cada número com a rede dele e igual ao do JSON do `metricas.js`;
- nenhum comentário `<!-- ... -->` sobrou no arquivo;
- na re-catalogação, o `metricas.js` rodou também na pasta da coleta anterior, e o `## Change Log` traz o par antes e agora de cada rede.

### 7. Compare e feche

Depois de todas as empresas, escreva `DADOS/catalog/_summary.md`: uma tabela comparativa com uma linha por empresa e rede (empresa, rede, data da coleta, cadência, formato dominante, taxa de engajamento), mais o eixo de mercado de `references/benchmark-mercado.md` ("esta empresa posta 1×/semana no LinkedIn vs. o padrão B2B de 3-5×").

- Cada célula numérica é `posts_por_semana`, `formato_dominante` e `taxa_normalizada` do JSON do `metricas.js` daquela conta.
- Entre empresas só a taxa normalizada compara, e só dentro da mesma rede, porque audiências diferentes não se comparam em bruto. Ordene por rede, para a comparação ficar entre linhas da mesma rede, e nunca some números das duas redes numa célula.
- Conta sem dados entra numa linha `sem dados: <nota do meta.json>`.
- Conta sem `seguidores` entra com a taxa em branco e a razão ("sem seguidores no meta.json"), nunca com likes brutos na coluna da taxa.

Numa rodada com parte das contas, o `_summary.md` que já existe se edita: atualize a data do cabeçalho e só as linhas das contas desta rodada, e deixe as outras como estão, porque elas são o retrato da coleta delas, com a data delas. Crie do zero só quando o arquivo não existe. Se a tabela antiga não tem as colunas de rede e de data por linha, acrescente-as (as linhas antigas são do LinkedIn): sem elas, linhas de rodadas ou redes diferentes viram um comparativo falso.

O `DADOS/refs/INDEX.md` não muda. A data do último catálogo de cada empresa sai das coletas, da pasta mais recente com `status: ok` e `"concluida": true` (a regra está em `scripts/coleta.js` do plugin), e é ela que a lista (`lista.md`) lê para não mandar re-catalogar quem acabou de sair. O `meta.json` do passo 5 já é o carimbo.

Com o `_summary.md` gravado, rode `node "<pasta desta skill>/../preparar/scripts/mapa.js" "<DADOS>"`, que atualiza o resumo da pasta em `<DADOS>/AGENTS.md`. Se ele não voltar `ok: true`, avise em uma frase que o resumo não foi atualizado e siga.

Concluído quando o `_summary.md` cobre todas as contas coletadas nesta sessão (as com dados e as sem), cada linha com a rede e os números do `metricas.js` dela, as linhas de contas fora desta rodada continuam como estavam, e o `INDEX.md` está como estava antes da coleta.

### 8. Monte o dashboard visual

Renderize o catálogo como uma página visual seguindo `references/dashboard.md` e mostre-a ao comercial (intenção `mostrar-pagina`). O dado estruturado fica em disco para rastreabilidade; o dashboard é a camada que deixa o comercial ver cadência, formatos, hooks e destaques de relance. Todo valor plotado vem do JSON do `metricas.js` de cada empresa.

Concluído quando as 7 seções de `dashboard.md` existem na página, cada número bate com o JSON do `metricas.js` e o link (ou, onde o adaptador manda gravar em arquivo, o caminho do HTML) está na conversa.

### 9. Feche com o comercial

Depois do dashboard, conduza pela mão, com perguntas com opções (intenção `perguntar`), opções concretas e a recomendada com o porquê.

1. Aponte o que salta: quem lidera, o formato que engaja, o espaço aberto.
2. Pergunte o que não copiar e grave a resposta antes da resposta final. Faça uma pergunta por empresa que teve posts lidos nesta sessão (até 4 por chamada), cada uma com o nome da empresa: "tem algo do jeito da <Empresa> que você não quer imitar?". As opções saem dos posts que você acabou de ler ("o tom institucional", "os posts de vaga", "o excesso de emoji", "nada a evitar"). Grave cada resposta em `DADOS/refs/<slug>.md`, na seção `## Do Not Copy`, no lugar do comentário do template, uma linha por resposta no formato `AAAA-MM-DD — <resposta do comercial>`. O critério que a seção guarda: o mesmo tema pode; a mesma estrutura, ordem de argumentos ou estilo de frase, não. A `criar-post` lê essa seção antes de escrever, e seção vazia quer dizer "ninguém perguntou ainda".
   - certo: três empresas catalogadas, três perguntas, e `refs/cetromaquinas.md` com `2026-08-24 — o tom institucional` no lugar do comentário;
   - errado: uma pergunta só para "Cetro, Skymsen e Maqinox", ou a pergunta deixada para a resposta final com o dossiê ainda no comentário.
3. Chamada pelo comercial, ofereça um próximo passo: um rascunho com a `criar-post`, a partir de um ângulo que você recomenda. Invocada pela `pautas`, devolva o controle sem sugestão.

Concluído quando cada empresa que teve posts lidos nesta sessão tem, na seção `## Do Not Copy` do dossiê, a linha datada de hoje com a resposta do comercial, e a resposta final traz no máximo uma sugestão de próximo passo.
