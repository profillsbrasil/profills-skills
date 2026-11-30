# Dashboard visual do catálogo

O dado estruturado fica em disco para rastreabilidade. O dashboard é a camada visual, que deixa o comercial ver cadência, formatos, hooks e outliers de relance, sem ler JSON.

## Antes de desenhar

- Tenha em mãos o JSON do `scripts/metricas.js` de cada empresa da rodada (passo 6 da `coleta.md`). Todo número do painel é copiado de lá: cadência, taxa normalizada, distribuição de formato, hooks, destaque e outlier. O dashboard não faz conta nenhuma, e nenhum número do painel é digitado sem estar no JSON.
- Mostre a página pela intenção `mostrar-pagina` do adaptador do harness. Ele diz onde ela é publicada ou gravada e quais skills de design e de gráfico o harness oferece para carregar antes de desenhar.
- A página é HTML autocontido, com tudo inline e sem arquivo externo nem chamada de rede, para abrir igual publicada ou do disco.
- Os gráficos usam paleta legível em claro e escuro, e cada série tem rótulo, não só cor.

## O que o dashboard mostra

Um painel por execução, cobrindo as empresas da seleção. Cada número leva a rede dele, e cada gráfico que compara empresas fica dentro de uma rede só (um painel ou uma série por rede). As 7 seções:

| # | Seção | O que mostra |
|---|---|---|
| 1 | Cabeçalho | data da coleta, janela (padrão ou ampliada), empresas e redes incluídas e as contas que ficaram sem dados |
| 2 | Cadência | `posts_por_semana` por empresa, uma barra por rede, com a faixa de benchmark (3-5×) marcada só no LinkedIn. Um gráfico de barras ou de linha |
| 3 | Distribuição de formato | o campo `formatos` de cada empresa (barra empilhada ou small multiples), destacando formatos subusados de alto multiplicador |
| 4 | Destaques e outliers | o `destaque_semana` de cada empresa (na janela ampliada, os `outliers.posts`, com o `limiar` declarado), com hook, categoria, engajamento e link. Tabela ordenável |
| 5 | Temas recorrentes | por empresa, com frequência e um post-recibo cada |
| 6 | Leitura vs. mercado | uma linha por empresa e rede: a `taxa_normalizada` (no LinkedIn contra a âncora de ~2%, ver `benchmark-mercado.md`; no Instagram, sem âncora) e a posição contra o padrão de cadência e de formato. Empresa com `taxa_normalizada: null` aparece com a razão no lugar do número, fora dos rankings |
| 7 | Mix de conteúdo | distribuição de `angulo` por empresa, contada do `posts.json` (o único eixo que o script não agrega). Sinalize quando mais da metade da janela é pitch de produto ou institucional: um mix saudável equilibra ensinar, bastidor e opinião com a venda |

## Regras

- Deixe visível o que é medido e o que é inferido. Engajamento e cadência são dados; tema, tom e "por que engajou" são leitura. Separe os dois com um selo ou uma seção.
- Compare empresas só pela `taxa_normalizada` do `metricas.js` (fórmula em `benchmark-mercado.md`), uma rede de cada vez. Likes brutos comparam posts da mesma conta. Engajamento de redes diferentes não se soma nem divide o mesmo eixo. Quando a taxa vem `null`, diga isso no painel em vez de comparar bruto.
- Mostre seguidores, impressões ou alcance sempre com a métrica de ação ao lado (taxa, comentários): vanity metric isolada engana o olho.
- Ligue cada outlier ao post, para o comercial clicar e ver o original.
- Mostre `amostra_insuficiente: true` como aviso no painel, e a empresa com `status` diferente de `ok` como linha "sem dados: <nota>", nunca como gráfico vazio fingindo dado.
- Use nos eixos categóricos os valores fechados de `taxonomias.md`, para as empresas serem comparáveis no mesmo gráfico.
