# Passo lista da `acompanhar`: a lista de empresas

Você mantém a lista de empresas que o usuário observa no LinkedIn e no Instagram para tirar ideias de conteúdo. O entregável é a seleção da rodada em `DADOS/selection.md`: as empresas e as redes de cada uma, até o limite de páginas da rodada. A coleta (`coleta.md`, nesta mesma pasta) lê esse arquivo em seguida. Quem entra em cada rodada sai das camadas de prioridade, que o script conta.

## O índice e as fichas

A lista vive em `DADOS/refs/`:

- `INDEX.md`: uma linha por empresa, no formato fixo abaixo. A linha resume e aponta para a ficha.
- `<slug>.md`: a ficha da empresa, com tudo que a pesquisa levantou. Cada fato fica num lugar só, na ficha.

Quando o `INDEX.md` não existe, crie-o com este cabeçalho:

```markdown
# Índice de referências — empresas do LinkedIn

## Empresas
```

Embaixo vem uma linha por empresa. Cada campo vem depois de ` · ` e começa pela chave dele, nesta ordem:

```markdown
- [Nome](<slug>.md) — `<slug>` · id <número|—> · setor <texto> · país <texto> · prioridade <Alta|Média|Adjacente|Validação|a definir> · linkedin <sim|não> · instagram <handle|—> · pesquisa AAAA-MM-DD [· grupo <texto>] [· ⚠ <frase>]
```

| Campo | Obrigatório | O que vai |
|---|---|---|
| `id` | sim | o id numérico da página, ou `—` quando ela não mostrou |
| `setor`, `país` | sim | rótulo curto, em texto livre sem o caractere `·` |
| `prioridade` | sim | `Alta`, `Média`, `Adjacente`, `Validação` ou `a definir`. Vai a que o usuário disse, e `a definir` enquanto ele não disse |
| `linkedin` | sim | `sim` quando a empresa tem página. `não` quando não tem, e então a coleta não lê o LinkedIn dela |
| `instagram` | sim | o perfil da empresa no Instagram, sem o @ (`alfa.cartonagem`): letras, números, ponto e `_`. `—` quando ela não tem ou ninguém achou ainda. Com o handle, a coleta lê também o Instagram dela |
| `pesquisa` | sim | data da última pesquisa |
| `grupo` | não | o recorte em que o usuário agrupa a empresa, quando ele der um, ou o grupo que a importação achou pela regra do ID citado |
| `⚠` | não | vem sempre por último e leva o resto da linha. Use quando a pesquisa mostrar presença digital fraca (audiência de dezenas de seguidores, meses sem publicar): é essa empresa que depois rende catálogo vazio |

A linha não guarda a data do último catálogo. O script a calcula das coletas de cada conta e a devolve em `empresas[].contas[].catalogo`: é a pasta mais recente de `<DADOS>/catalog/raw/<rede>/<conta>/` com `status: ok` que não parou no meio (`"concluida": false`). A conta é o slug no LinkedIn e o handle no Instagram. A coleta de 2026-07, sem `meta.json`, também conta.

O slug tem só letras sem acento, números, `-` e `_`, porque é o nome da ficha e o endereço da página. Empresa sem página no LinkedIn ganha um slug feito do nome (`gama-embalagens`) e `linkedin não`. Se ela tem Instagram, entra na coleta só por ele.

## O script

`scripts/indice.js` faz as contas do índice: valida, monta a rodada, reconstrói o índice e procura ficha parecida. Dias, baldes da rodada e contagens que você diz ao usuário saem do JSON dele, com o número que ele deu.

```bash
node "<pasta desta skill>/scripts/indice.js" "<DADOS>/refs"                        # valida
node "<pasta desta skill>/scripts/indice.js" "<DADOS>/refs" --reconstruir          # refaz o índice a partir das fichas
node "<pasta desta skill>/scripts/indice.js" "<DADOS>/refs" --procurar "Maquimox"  # acha ficha parecida
```

O JSON sai em stdout. Exit 0 é ok, 1 é alguma checagem falhando (leia `problemas`) e 2 é erro de uso. A validação devolve estes campos, que você usa direto:

| Campo | Para que serve |
|---|---|
| `indice_existe`, `n_empresas` | escolher o ramo no passo 0 |
| `fichas_orfas` | fichas fora da lista, tratadas no passo 0 |
| `empresas[]` (`nome`, `slug`, `id`, `setor`, `pais`, `prioridade`, `linkedin` true/false, `instagram` (o handle, ou null), `pesquisa`, `contas` (uma por rede, com `rede`, `conta` e `catalogo`, a data calculada das coletas ou null), `grupo`, `alerta`) | montar as opções da Seleção e a lista da Gestão sem reabrir o arquivo |
| `dias_desde_pesquisa` e `pesquisa_vencida` (mais de 60 dias) | oferecer a re-pesquisa. A conta dos 60 dias é do script |
| `rodada` (`devidas`, `fora_do_limite`, `em_dia`, `sem_rede`, `a_definir`, `limite_paginas`, `paginas`) | montar a [Seleção](#seleção). Cada empresa cai em um balde só, já na ordem de prioridade e da conta com o catálogo mais antigo. Cada item traz `contas` (em `devidas` e `fora_do_limite`, só as contas vencidas, com `dias_desde_catalogo`) e `paginas`, o que essas contas custam no navegador |
| `problemas[]` (`tipo`, `linha`, `detalhe`) | o que corrigir no `INDEX.md` antes de seguir. Cobre só formato e consistência do índice |
| `avisos[]` com `catalogo_no_futuro` | o último catálogo de uma conta (`rede`, `conta`) está numa pasta de coleta com data depois de hoje. Diga ao usuário o nome da empresa, a rede e a data, e que essa conta entra na rodada como vencida até a pasta ser corrigida. O aviso não derruba o `ok` |

`--procurar` devolve `ha_parecido` e `candidatos[]` com `semelhanca` e `por` (`nome`, `slug`, `grupo` ou `nomes relacionados`). É assim que "Beta Envase" acha a ficha da Alfa Cartonagem quando a ficha da Alfa cita a Beta Envase como divisão dela.

`scripts/importar.js` traz uma planilha de concorrentes para a lista. O uso e a saída dele estão em `references/importar-planilha.md`.

## Buscar e ler páginas

Para achar o site da empresa, a página dela no LinkedIn, o perfil no Instagram ou uma notícia, use a intenção `buscar-web`. Ela devolve o título, o trecho e o endereço de cada resultado, e muitas vezes isso já basta.

Para abrir e ler uma página (o site da empresa, uma notícia, a página da empresa no LinkedIn), use sempre o navegador do comercial, nunca fetch:

1. Antes da primeira página da sessão, invoque a skill `navegador` (intenção `invocar-skill`) e espere o handoff dela, com o navegador e a aba prontos.
2. Abra e leia cada página pelas intenções `abrir-pagina` e `ler-pagina`.
3. Quando a pesquisa acabar, feche as abas que você abriu (intenção `fechar-aba`).

No LinkedIn e no Instagram, a lista só lê: seguir, curtir ou comentar não fazem parte dela. Abra só a página da empresa, e só quando a busca não trouxe o que falta.

Se o navegador não ficar pronto (ele não está instalado e o comercial não quer instalar agora), siga só com o que a busca mostrou e diga em uma frase o que ficou sem ler. O id fica `—`, e o que dependia da página fica `[a confirmar]` na ficha.

## Fluxo

### 0. Resolva os dados e escolha o ramo

`DADOS` é a pasta de dados que o `SKILL.md` da `acompanhar` resolveu no passo 0 dele, pela regra que está lá.

Rode `node "<pasta desta skill>/scripts/indice.js" "<DADOS>/refs"` e escolha o ramo pela saída:

| Saída do script e pedido | Ramo |
|---|---|
| `indice_existe: false` e `fichas_orfas` vazio, ou `pasta_existe: false`, ou índice sem nenhuma linha de empresa | [Primeira run](#primeira-run). Crie a pasta `refs/` se ela faltar e o `INDEX.md` com o cabeçalho acima antes de escrever a primeira linha |
| `indice_existe: false` e `fichas_orfas` com arquivos | [Índice perdido](#índice-perdido) |
| Índice com empresas, e o pedido é catalogar (do usuário, da coleta sem seleção ou da `pautas`) | [Seleção](#seleção) |
| Pedido sobre a lista: "adiciona", "remove", "atualiza", "quais eu acompanho", "importa minha planilha" | [Gestão](#gestão) |

Antes de seguir no ramo, trate o que a saída trouxe:

- `problemas` de formato (`id_invalido`, `campo_ausente`, `campo_desconhecido`, `prioridade_invalida`, `slug_invalido`, `data_pesquisa_invalida`, `linha_fora_do_formato`, `ficha_ausente`…): conserte as linhas apontadas e rode o script de novo até `ok: true`. Cada `detalhe` diz o que era esperado. `problemas` cobre só o índice: linha torta, campo faltando, ficha que a linha promete e não existe.
- `formato_antigo`: a pasta de dados é de uma versão anterior das skills (a linha sem chave no setor e no país, sem o campo `instagram` ou ainda com o campo `catálogo`). Em vez de consertar à mão, invoque a `preparar`, que atualiza a pasta inteira com cópia de segurança, e volte quando ela devolver o controle.
- `fichas_orfas`: são fichas fora da lista, removidas de propósito ou nunca indexadas, e o script não derruba o `ok` por causa delas. Diga ao usuário os nomes: "tenho estas fichas fora da lista (removidas ou nunca indexadas). Quer que eu volte alguma para o índice?". Reindexe só as que ele aprovar, com uma linha nova a partir da ficha. As outras ficam no disco como histórico.

Concluído quando você nomeou o ramo que vai seguir e a saída do script o sustenta:

- Seleção e Gestão: `ok: true`. Se veio `formato_antigo`, vale o `ok: true` da nova rodada do script depois que a `preparar` devolveu o controle.
- Primeira run: `DADOS/refs/INDEX.md` existe só com o cabeçalho, e o único problema é `indice_vazio`. O `ok: false` é o esperado até a primeira linha de empresa entrar.
- Índice perdido: o único problema é `indice_ausente` e `fichas_orfas` tem arquivos. O `ok: true` vem depois do `--reconstruir` desse ramo.

### Índice perdido

O `INDEX.md` sumiu, mas as fichas continuam em `refs/`: a lista existe e só o índice se perdeu. Este ramo não é primeira run. Reaproveitar ficha velha sem avisar é pior que refazê-la, então conte ao usuário tudo que voltou.

`--reconstruir` reescreve o `INDEX.md` a partir das fichas de `refs/`, sempre na ordem de campos acima. `prioridade`, `grupo` e `instagram` saem dos campos da ficha, ou da linha anterior do índice quando a ficha não os tem. Sem nenhum dos dois, a linha leva `prioridade a definir` e `instagram —`. `linkedin` sai do endereço: `—` no endereço é `linkedin não`. A data do último catálogo nunca esteve na linha, e a validação seguinte a calcula das coletas.

O ⚠ não se recupera, porque é frase sua e nenhum arquivo do disco a guarda. Por isso a saída traz `avisos[]` com `alertas_perdidos`. Com um índice anterior legível, ele lista as empresas cujo texto sumiu. Sem índice anterior, ele diz que os alertas ⚠ que existiam precisam ser refeitos.

1. Rode `node "<pasta desta skill>/scripts/indice.js" "<DADOS>/refs" --reconstruir`.
2. Diga ao usuário quantas e quais empresas você recuperou, quais já têm catálogo (o `empresas[].contas[].catalogo` da validação seguinte) e o que veio com `[a confirmar]` (`escritas[].campos_a_confirmar`).
3. Leia o aviso `alertas_perdidos` ao usuário e refaça os ⚠ com ele, empresa por empresa.
4. Siga para a [Seleção](#seleção). Empresa com `pesquisa_vencida` entra na oferta de re-pesquisa dela.

Concluído quando o `INDEX.md` saiu do script, a validação volta `ok: true` com `fichas_orfas: []` e o usuário ouviu os nomes recuperados e o aviso dos ⚠.

### Primeira run

A lista está vazia. O usuário não sabe que precisa povoá-la, e um comercial que nunca pensou nisso trava se você pedir "3 a 5 empresas" do nada. Comece pelo que ele sabe responder.

Se ele disser que já tem uma planilha de concorrentes, a lista começa por ela: siga [Importar planilha](#importar-planilha) e depois a [Seleção](#seleção).

1. Descubra o nicho dele. Diga que a lista estava vazia e que esta é a primeira rodada, e repita isso na resposta final. Se `DADOS/voz.md` existir, leia: o que ele vende e para quem já está lá. Senão, pergunte em prosa, em uma frase, o que a empresa dele vende e para quem. Concluído quando você consegue nomear o setor e o público.

2. Pesquise 4 a 6 candidatas reais desse setor na web (intenção `buscar-web`). A página que precisar abrir vai pelo navegador, como diz [Buscar e ler páginas](#buscar-e-ler-páginas). Procure concorrentes, líderes do nicho e quem publica com regularidade no LinkedIn em pt-BR. Concluído quando cada candidata tem nome, o que faz e uma razão de uma frase para acompanhá-la.

3. Ofereça as candidatas numa pergunta com opções e escolha de várias (intenção `perguntar`). Cada opção é uma empresa com o nome, o que ela faz e a razão de uma frase, por exemplo `Alfa Cartonagem: fabrica caixas de papelão para alimentos. Publica toda semana sobre a fábrica.` Uma opção só com a razão ("maior audiência do grupo") deixa o comercial sem saber o que a empresa faz. Acrescente a opção "tenho outras em mente", que aceita nome ou URL (`linkedin.com/company/<slug>`). Diga que 3 a 5 empresas bastam para começar. Se ele hesitar ou disser que não sabe, proponha as três candidatas mais fortes com o porquê em vez de repetir a pergunta. Concluído quando existe uma lista aprovada por ele, com pelo menos uma empresa.

4. Faça cada empresa aprovada entrar por [Como entra uma empresa nova](#como-entra-uma-empresa-nova), inteiro.

5. Ofereça as similares que as pesquisas do passo 4 descobriram, numa pergunta com escolha de várias (`perguntar`): "achei estas empresas parecidas. Quer adicionar alguma?". As aprovadas entram pelo mesmo caminho do passo 4.

6. Escreva a [seleção](#a-seleção) com as empresas que ele quer catalogar agora.

### Como entra uma empresa nova

Vale para a primeira run, para as similares aprovadas e para o "adiciona a empresa X" da Gestão. Faça sempre os quatro passos, não só a pesquisa.

1. Procure parecida antes de criar: `node "<pasta desta skill>/scripts/indice.js" "<DADOS>/refs" --procurar "<nome que o usuário disse>"`. Com `ha_parecido: true`, pergunte ao usuário se é a mesma empresa, mostrando o nome do candidato ("já tenho a Maqinox indústria de Máquinas na sua lista. É essa mesma, escrita de outro jeito?").
   - Se é a mesma, não crie ficha nova. Se a ficha dela está velha (`pesquisa_vencida`, ou o usuário quer dados novos), siga por [Atualizar uma ficha](#atualizar-uma-ficha). Senão, diga desde quando ela já está na lista.
   - Se são diferentes, siga para o passo 2 e registre na ficha nova, em uma linha, que a semelhança foi verificada com o usuário.

   Concluído quando o script rodou e, havendo candidato, o usuário disse se é a mesma.

2. Pesquise a empresa na web (`buscar-web` para achar, o navegador para ler a página). Seu conhecimento tem corte temporal, e setor muda. Cubra três eixos:
   - Contexto: setor, porte, o que faz, posicionamento e notícias recentes. É a moldura para interpretar os posts depois. Saber que a empresa lançou produto semana passada explica uma leva de posts.
   - Similares: 2 a 4 empresas parecidas ou concorrentes que valem a pena acompanhar.
   - Tendências do setor: temas, formatos e pautas em alta no nicho agora.

   Concluído quando os três eixos têm resposta vinda de uma busca ou de uma página lida nesta sessão.

3. Resolva o endereço no LinkedIn: o slug (`linkedin.com/company/<slug>`, que o endereço do resultado da busca já traz) e, quando a página da empresa aberta pelo navegador mostrar, o id numérico. O slug muda em rebranding, o id não.
   - Com duas ou mais páginas plausíveis (homônimos, matriz e filial), mostre 2 a 3 candidatas com nome, seguidores e cidade e peça ao usuário para confirmar qual é. Espere a resposta dele. Enquanto ela não vier, a ficha fica com `[a confirmar]` no campo de confirmação, e você não segue como se ele tivesse escolhido.
   - Sem nenhuma candidata, diga que não achou a página dessa empresa no LinkedIn. Escreva a ficha com `—` no endereço, dê a ela um slug feito do nome para o arquivo e a linha, marque `linkedin não` e ofereça seguir sem ela na seleção, porque a coleta só lê quem tem página no LinkedIn ou perfil no Instagram.

   Concluído quando a ficha tem o slug ou o motivo pelo qual não tem.

4. Escreva a ficha em `DADOS/refs/<slug>.md` seguindo `assets/dossie-template.md` e acrescente a linha da empresa no `INDEX.md`, no formato acima, com:
   - o id resolvido no passo 3, ou `—`;
   - a `prioridade` que o usuário disse, ou `a definir` se ele não disse;
   - `linkedin sim` ou `não`, conforme o passo 3;
   - `instagram <handle>` quando a pesquisa achou o perfil da empresa no Instagram, ou `instagram —`;
   - `pesquisa <data de hoje>`.

   A ficha repete `Prioridade`, `Grupo` e `Instagram` nos campos do topo, porque é de lá que o `--reconstruir` os recupera. Depois rode a validação do script. Ela tem de voltar `ok: true`, ou só com problemas de outras linhas, já conhecidos.

   O campo `Confirmação do usuário` é uma citação: a frase do usuário entre aspas e a data em que ele disse. Sem resposta real nesta sessão, o campo fica `[a confirmar]`. Nunca escreva "o usuário confirmou" por conta própria.

   Concluído quando toda seção do template está preenchida ou carrega o motivo de estar vazia. Há duas exceções: `## Do Not Copy` fica com o comentário do template até a coleta perguntar ao usuário, e `## Histórico` só ganha conteúdo na primeira re-pesquisa.

### Seleção

Com empresas na lista, mostre o que você já conhece em vez de pedir links de novo. Havendo `fichas_orfas`, ofereça-as antes do passo 1, como no passo 0.

1. Pergunte a prioridade que falta. Empresa em `rodada.a_definir` não tem camada. Pergunte com opções (`perguntar`), uma pergunta por empresa e até 4 por chamada, com as opções `Alta`, `Média`, `Adjacente` e `Validação`, cada uma com o que ela muda: Alta entra em toda rodada, Média a cada 2 semanas, Adjacente e Validação a cada 4. Grave a resposta no campo `prioridade` da linha do `INDEX.md` e no campo `Prioridade` da ficha (acrescente a linha abaixo do endereço quando a ficha não a tiver), e rode o script de novo. Se ele não quiser decidir agora ("deixa a definir"), a empresa fica `a definir` e entra no passo 2 como opção fora da rodada. Concluído quando `a_definir` está vazio ou ele disse que deixa para depois.

2. Ofereça a rodada calculada.
   - Mostre em texto as empresas de `rodada.devidas`, pelo nome e já marcadas, cada uma com a prioridade, as redes que entram (as `contas` do item), o último catálogo de cada conta ("LinkedIn catalogado em 12/08, Instagram nunca") e o `alerta` de quem tem.
   - Pergunte com opções (`perguntar`) se ele segue com essa rodada (a opção recomendada), quer tirar ou trocar alguma, ou quer só as de prioridade Alta. Quem pediu ajuste diz os nomes. As opções de troca são as de `fora_do_limite`, `em_dia` e as `a definir` que ficaram.
   - Com `rodada.devidas` vazio (por exemplo, todas ficaram `a definir`), não há rodada para aprovar: ofereça as empresas numa pergunta com escolha de várias, uma opção por empresa.
   - Toda opção de empresa leva o nome, o setor e o último catálogo de cada conta, tirados do script: `Cetro Máquinas: máquinas de embalagem. LinkedIn catalogado em 14/07`.
   - Diga quantas ficaram em `fora_do_limite` e cite pelo nome só as 3 primeiras, que entram primeiro na próxima rodada ("ficaram 15 para a próxima rodada, começando por A, B e C"). Com 3 ou menos, cite todas.
   - As de `sem_rede` não entram, porque não têm página no LinkedIn nem perfil no Instagram para coletar. Diga isso uma vez, sem listá-las a cada rodada.
   - Tirar uma rede de uma empresa da rodada é ajuste válido ("só o LinkedIn da Cetro desta vez").

   Concluído quando ele aprovou a lista da rodada.

   O teto da rodada é de páginas, `rodada.limite_paginas`. A coleta lê no navegador logado dele, e cada conta custa páginas: no LinkedIn, a lista de posts com a troca de ordem e a rolagem; no Instagram, o perfil e um post por página. O script soma o custo das duas redes (`paginas` de cada item) e para no limite, que dá 12 empresas só com LinkedIn e menos quando elas têm Instagram. Passar disso vira rajada, que o LinkedIn ou o Instagram podem ler como robô e travar a conta dele. Diga essa razão em texto que o usuário lê: na própria pergunta quando a rodada chega ao limite, ou na resposta seguinte se ele pedir mais. Se ele pedir mais, peça para escolher o que cabe desta vez e diga que o resto entra na próxima. Se ele mantiver o pedido depois de ouvir a razão, escreva as primeiras na ordem da rodada até o limite e diga, pelo nome, quais ficaram de fora. Concluído quando a soma das `paginas` das contas do `selection.md` não passa de `rodada.limite_paginas` e o usuário leu por que esse é o teto.

3. Ofereça o que está atrasado, quando houver: empresa similar já descoberta que ainda não virou ficha, ou empresa que o script marcou com `pesquisa_vencida: true`. Para esta, cite os `dias_desde_pesquisa` dela e mande para [Atualizar uma ficha](#atualizar-uma-ficha). Sem `pesquisa_vencida` e sem similar pendente, diga que a lista está em dia e siga.

4. Escreva a [seleção](#a-seleção).

### Gestão

Pedidos sobre a lista, sem catalogar:

| Pedido | O que fazer |
|---|---|
| Adicionar | [Como entra uma empresa nova](#como-entra-uma-empresa-nova), os quatro passos, começando pelo `--procurar` |
| Importar planilha | [Importar planilha](#importar-planilha) |
| Remover | Tire a linha do índice e mantenha a ficha no disco como histórico. Apague o arquivo só se ele pedir. A ficha vira órfã de propósito: diga ao usuário que ela fica guardada, que volta como "ficha fora da lista" na próxima validação e que ele pode pedir para recolocá-la na lista depois |
| Atualizar ou re-pesquisar | [Atualizar uma ficha](#atualizar-uma-ficha) |
| Listar | [Listar](#listar) |

#### Atualizar uma ficha

1. Refaça os três eixos de pesquisa do passo 2 de [Como entra uma empresa nova](#como-entra-uma-empresa-nova).
2. Mova o texto anterior de `## Contexto`, `## Similares` e `## Tendências do setor` para `## Histórico`, palavra por palavra, sob um título `### <data em que ele valia>`. Rebaixe os títulos do texto movido para `####`, para que fiquem dentro do histórico.
3. Escreva o texto novo nessas três seções e troque a `Última pesquisa` da ficha e o campo `pesquisa` da linha do índice pela data de hoje.
4. Deixe `## Por que é referência` e `## Do Not Copy` como estão.

Ficha pesquisada em 2026-07-14 e re-pesquisada em 2026-08-24. Antes:

```markdown
## Contexto

Fabrica seladoras para pequenas fábricas de alimentos.

## Histórico
```

Depois:

```markdown
## Contexto

Lançou uma linha de envase automático em agosto.

## Histórico

### 2026-07-14

#### Contexto

Fabrica seladoras para pequenas fábricas de alimentos.
```

Colar `## Contexto` logo abaixo de `### 2026-07-14` está errado. Um título `##` fecha o `## Histórico`, e a ficha fica com duas seções `## Contexto`.

Concluído quando a ficha carrega duas datas, a de hoje no topo e a anterior no histórico, o texto anterior está sob `### <data>` com os títulos em `####`, e o script volta `ok: true`.

#### Listar

Responda só com a saída do script, sem busca e sem navegador. Mostre as empresas do `empresas[]`, pelo nome, cada uma com setor, `pesquisa`, as redes e o `catalogo` de cada conta, e o `alerta` de quem tem. Se ele perguntar algo que a linha não carrega (seguidores, quantos posts), abra a ficha ou diga que ainda não sabe, sem estimar.

### Importar planilha

Quando o usuário traz uma planilha de concorrentes (`.xlsx`), leia `references/importar-planilha.md` e siga os 4 passos dele. Para catalogar em seguida, vá à [Seleção](#seleção).

### A seleção

O handoff para a coleta é `DADOS/selection.md`. Sobrescreva-o a cada rodada: ele é efêmero, e o que precisa durar já está nas fichas.

```markdown
# Seleção ativa — 2026-08-24

- [Nubank](refs/nubank.md) — `nubank` · id 15216 · fintech · BR · linkedin `nubank` · instagram `nubank`
- [Anthropic](refs/anthropic.md) — `anthropic` · id — · IA · global · linkedin `anthropic`
- [Gama Embalagens](refs/gama-embalagens.md) — `gama-embalagens` · id — · embalagens · BR · instagram `gama.embalagens`
```

1. Valide o índice: rode `node "<pasta desta skill>/scripts/indice.js" "<DADOS>/refs"` e escreva o `selection.md` só com `ok: true`. Corrija primeiro o índice inválido, porque a coleta navega pelo que estiver aqui, e linha torta vira coleta na página errada.
2. Copie cada campo da linha da saída do script, sem reescrever nem encurtar: `nome`, `slug`, `id`, `setor` e `pais` do `empresas[]`, e um campo por conta a coletar nesta rodada, `linkedin \`<conta>\`` e `instagram \`<conta>\``, tirado das `contas` do item da rodada aprovada. Rede que não entra nesta rodada (em dia, ou que o usuário tirou) fica fora da linha, e toda linha tem ao menos uma rede. O `id` é obrigatório, com `—` quando o índice também não tem: é por ele que a coleta reencontra a página do LinkedIn quando o slug mudou.

Concluído quando:

- o script voltou `ok: true`;
- cada empresa escolhida tem `refs/<slug>.md`, uma linha no `INDEX.md` e uma linha no `selection.md` com as redes que entram;
- a soma das `paginas` não passa de `rodada.limite_paginas`;
- o usuário ouviu, pelo nome, quais empresas e redes entraram.

### Feche

Antes de fechar, rode `node "<pasta desta skill>/../preparar/scripts/mapa.js" "<DADOS>"`, que atualiza o resumo da pasta em `<DADOS>/AGENTS.md`. Se ele não voltar `ok: true`, avise em uma frase que o resumo não foi atualizado e siga.

| Quem chamou | Como fechar |
|---|---|
| A coleta, porque a `coleta.md` não achou a seleção | Assim que o `selection.md` estiver escrito, volte à `coleta.md`. A coleta continua de onde parou, sem sugestão sua |
| A `pautas`, que invocou a `acompanhar` para montar a rodada | Assim que o `selection.md` estiver escrito, devolva o controle a ela, sem sugestão sua |
| O usuário | Termine com uma sugestão só: coletar agora os posts das empresas escolhidas, que é a coleta (`coleta.md`) desta mesma skill |

A sugestão é uma frase com uma ação, e a resposta termina nela. Uma oferta a mais conta como segunda sugestão: "se precisar, eu abro a ficha" ou "defina a prioridade e depois colete" põem duas ações no fecho.

## Guarda-corpos

- Empresa entra na lista só com o aval do usuário. Uma similar que você achou é proposta até ele aprovar, e a ficha guarda só o que a pesquisa sustentou, cada afirmação com a fonte que a produziu.
- Na conversa, chame a empresa pelo nome. O slug e o id ficam nos arquivos de handoff (`INDEX.md`, `selection.md`). Na fala com o usuário, eles viram "o endereço dela no LinkedIn" ou "o perfil dela no Instagram", e `<slug>.md` vira "a ficha da empresa".
