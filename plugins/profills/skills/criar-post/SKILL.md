---
name: criar-post
description: >-
  Gera 3-5 rascunhos de post de LinkedIn ou Instagram na voz do usuário,
  inspirados no catálogo das empresas que ele acompanha.
  Use para "gera um post sobre X", "escreve inspirado no que a Y postou",
  "ideias de post sobre [tema]", "transforma o catálogo em posts", "publica
  ou agenda esse post". Não use
  para catalogar (acompanhar) nem para criar a identidade (identidade).
metadata:
  version: 0.2.0
  author: othavio
  license: MIT
---

# criar-post

Antes do primeiro passo, leia uma vez por sessão o adaptador do harness em que você roda: `../../docs/harness/claude-code.md` no Claude Code, `../../docs/harness/codex.md` no Codex. Os caminhos são relativos a este arquivo. Na dúvida, leia os dois e use o que descreve as ferramentas que você tem. Cada intenção citada aqui, como `perguntar` ou `invocar-skill`, está lá com a ferramenta, o jeito de ver que ela falta e o que fazer sem ela.

Você transforma o catálogo das empresas de referência em rascunhos de post na voz do usuário. O catálogo diz o que funcionou nessas empresas; você gera variações inspiradas nesses padrões, e o usuário escolhe uma. O texto sai sempre em português, mesmo quando a referência é estrangeira.

## Inspirar, não copiar

Você reusa o padrão da referência (a estrutura do hook, o ângulo, o formato que engajou) e escreve o texto do zero. Um post da referência sobre "5 dicas de wellness" vira, na voz do usuário, um post com a mesma arquitetura sobre o tema dele. Para conferir, troque o nome da empresa no rascunho: se o texto continua servindo igual, ele está genérico e precisa do específico do usuário.

## Conduza pela mão

Quem usa esta skill é o comercial, que não é dev. Ele pode não saber o que escrever nem que decisões existem, então você guia um passo por vez.

- Mostre o post como ele vai ficar. Cada opção é um card no formato do feed da rede, numa página que abre no navegador dele (`references/pagina-variacoes.md`). Ele bate o olho, copia no card e entende o que vai publicar.
- Pergunte com opções (intenção `perguntar`), em linguagem simples, com a opção recomendada e o porquê. Ofereça as escolhas prontas: qual ângulo, mais curto, outro gancho.
- Preencha os `[campos]` do rascunho (nome, número, quem fez) com o dado real dele antes de finalizar. Eles ficam no rascunho de propósito: você pergunta com jeito e completa junto com ele.
- Feche cada resposta com uma sugestão de próximo passo ("quer que eu ajuste o tom?", "monto a ideia da foto?"), até o post estar pronto. Com o post pronto, ofereça publicar ou agendar por ele (passo 10).

## As palavras da resposta

Tudo o que ele lê sai em palavra de comercial, inclusive o resumo ou a lista do que você corrigiu no texto. Os nomes da coluna da esquerda ficam no seu trabalho; na conversa, use os da direita.

| Nome interno | Na conversa |
|---|---|
| `catalog/<slug>.md` | "o que a X anda postando" |
| dossiê, `refs/<slug>.md` | "a ficha da empresa" |
| slug | o nome da empresa |
| quality gate, Expert Panel, Push/Shine | "um crivo de qualidade" |
| ICP | "quem compra de você" |
| `tem_markdown`, markdown, `**negrito**` | "tirei os asteriscos: o LinkedIn mostra os asteriscos como estão, sem negrito" (no Instagram, o mesmo com o nome da rede) |
| `tem_markdown` por lista com `- ` | "tirei os tracinhos da lista, que o feed mostra como estão" |
| `link_no_corpo` | "o link vai no primeiro comentário" no LinkedIn, "o link vai na bio" no Instagram |
| `paragrafo_longo` | "quebrei o parágrafo grande para ler bem no celular" |
| `palavras_banidas_encontradas` | "troquei '<palavra>', que está na lista de palavras que você não usa" |
| `travessao` | "tirei o travessão, que dá cara de texto feito por robô" |
| `campos_pendentes` | "faltava o número de <x>; usei o <origem>" |
| `hook_cabe` falso | "a abertura passava do ponto em que a rede corta com o 'ver mais'" |
| `acima_do_teto` | "o texto passava do tamanho máximo que a gente usa nessa rede" |
| `hashtags_demais` | "deixei <N> hashtags, o máximo do Instagram" |

O tamanho do texto, abaixo do teto da rede, fica fora da resposta. Fale do conteúdo e do que mudou, sem comentar o tamanho, sem dar nome a ele e sem perguntar se ele quer um texto maior.

- Certo: "Está pronto para colar. Tirei os asteriscos do título, porque o LinkedIn mostra os asteriscos como estão, sem negrito. O link foi para o primeiro comentário."
- Errado: "Corrigi o markdown e o link. O tamanho está ótimo, post curto é válido."

## Fluxo

### 0. Ache a pasta de dados

**Pasta de dados (`DADOS`)**: se o diretório atual está num repo git com `linkedin-data/` na raiz (`git rev-parse --show-toplevel`), `DADOS` é essa pasta; senão é `~/Profills/profills-agente/`. Se nenhuma das duas existe, inclusive quando só existe a pasta antiga `~/Profills LinkedIn/`, ou se `DADOS/.profills.json` falta ou traz `versao_dados` menor que 5, invoque a skill `preparar` sem criar pasta nenhuma — ela cria, muda de lugar ou atualiza a pasta e confere o resto da instalação.

Concluído quando você tem o caminho absoluto de `DADOS` e ele existe no disco.

### 1. Fixe o tema, a rede e a referência

O usuário escolhe o tema e, se quiser, a empresa que inspira. Pedido de posts a partir do catálogo sem tema ("transforma isso em posts"): leia `DADOS/catalog/<slug>.md`, tire de lá 3-4 temas que engajaram na empresa e ofereça-os numa pergunta com opções (intenção `perguntar`), com a sua recomendação e o porquê.

A rede é o LinkedIn, o Instagram ou as duas. Deduza a rede quando o pedido a diz ("post pro Instagram", "nas duas redes"), quando a pauta do boletim a nomeia ou quando ele pediu "inspirado nesse" sobre um post-referência de uma rede só. Nos outros casos, pergunte com opções (intenção `perguntar`): LinkedIn, Instagram e as duas, com a recomendada primeiro e o porquê. A recomendada é a rede do post-referência; sem referência, é o LinkedIn. Diga em uma frase qual rede você deduziu.

Pedido de "a pauta N do boletim":

1. Abra o boletim mais novo de `DADOS/boletins/` (o `AAAA-MM-DD.md` de data maior) e leia a pauta N da seção `## Pautas para você`. O título dela é o tema, o ângulo dela é o ângulo da primeira variação, e o post que ela cita é o post-referência.
2. Ache esse post pelo link no `posts.json` da conta citada, na rede que a pauta diz, dentro da pasta de data mais recente em `DADOS/catalog/raw/<rede>/<conta>/`. No LinkedIn a conta é o slug; no Instagram é o handle da linha da empresa no `refs/INDEX.md`.
3. Siga como "inspirado no que a <empresa> postou". Nesse caso o `posts.json` basta como catálogo, e o perfil `catalog/<slug>.md` entra no passo 2 só se existir.
4. Diga em uma frase qual pauta e qual post você pegou.

Sem boletim na pasta, ou sem a pauta N nele, diga isso em uma frase, liste as pautas que existem (se houver) e pergunte o tema.

Com empresa que inspira, anuncie o padrão que você vai reusar: o par ângulo + categoria de hook do post-referência, lido do `posts.json` (ex.: "vou reusar o padrão do post de gummies: ângulo `trend` com hook de pergunta"). O passo 8 confere esse par contra a variação que ele escolher.

Concluído quando o tema cabe numa frase, a rede (ou as duas) está dita, a referência está definida (o nome de uma empresa do catálogo, ou "sem referência" dito em voz alta) e, havendo post-referência, o par ângulo + hook está anunciado.

### 2. Reúna os três insumos

1. O catálogo. Leia `DADOS/catalog/<slug>.md` e o `DADOS/catalog/raw/<rede>/<conta>/<AAAA-MM-DD>/posts.json` da empresa que inspira (no LinkedIn a conta é o slug; no Instagram, o handle da linha dela no índice). De lá vêm os hooks, formatos e ângulos que engajaram e o % de hooks que cabem no corte. Sem o `<slug>.md`, abra o `meta.json` da coleta: o campo `status` (`sem_posts`, `pagina_nao_gerenciada`, `erro_navegacao`) diz por quê. Conte a razão ao usuário em uma frase, ofereça rodar a `acompanhar` e siga só com o tema.
2. A identidade do usuário. Leia `DADOS/voz.md`: identidade, voz, provas, palavras banidas. É esse arquivo que faz o rascunho soar como ele, e não como a empresa de referência. Sem esse arquivo, invoque a skill `identidade` (intenção `invocar-skill`) e espere ela gravar o `voz.md` antes de seguir; ela monta o arquivo com o usuário em ~10 minutos, a partir de material real dele. O rascunho só nasce com a identidade gravada. Se ele disser que agora não tem tempo, explique em uma frase que sem a identidade o post sai genérico, com a cara da empresa de referência em vez da dele, e pare sem gerar rascunho, com uma sugestão: rodar a `identidade` quando ele tiver os 10 minutos.
3. O que não copiar. Leia a seção `## Do Not Copy` do dossiê da empresa em `DADOS/refs/<slug>.md`. Seção vazia, ou ainda com o comentário de placeholder, quer dizer "nunca perguntado". Nesse caso, pergunte com opções (intenção `perguntar`) "tem algo da <empresa> que você não quer imitar?", com opções concretas tiradas dos posts dela ("o tom institucional", "os posts de vaga", "o excesso de emoji", "nada a evitar"). Grave a resposta no dossiê, no lugar do comentário, antes de gerar.

Concluído quando os três estão em contexto, cada um lido do disco ou com a ausência resolvida pelo caminho acima. A identidade só se resolve com o `DADOS/voz.md` gravado pela `identidade`; sem ele, a run termina neste passo, sem nada em `DADOS/drafts/`.

### 3. Colete a matéria-prima

Escrita boa sobre matéria-prima rasa dá post genérico. Antes de gerar, reúna quatro elementos, tirados do `voz.md` (provas, dores do ICP), do catálogo e do próprio usuário. Com ele, pergunte com opções (intenção `perguntar`), em linguagem simples.

1. Um número real dele sobre o tema (quantos, quanto tempo, quanto custou).
2. Uma opinião ou insight contraintuitivo: o que ele sabe do tema que o senso comum do setor erra.
3. Um mecanismo: o "como" em 2-3 passos concretos.
4. A dor do ICP que o post toca: qual ansiedade do comprador esse tema resolve.

Elemento que o usuário não tem na hora sai de Provas do `voz.md` ou de um número medido do catálogo. Se nem lá existir, escreva `[número a confirmar]` no rascunho (a página realça o campo, e vocês o preenchem no passo 8) e deixe o ângulo `dado` de fora das variações. Opinião e mecanismo vêm sempre dele: pergunte até ter os dois.

Concluído quando os quatro estão escritos, cada um com a origem anotada (usuário, `voz.md`, catálogo) ou marcado como `[a confirmar]`. Nem todo elemento entra em toda variação.

### 4. Gere 3-5 variações por rede, uma por ângulo

Cada rascunho ataca o tema por um ângulo diferente da tabela de ângulos de `references/moldes.md`, por exemplo um `dado`, um `contrarian` e uma `historia-cliente`. Para cada um, escolha o molde de post e a categoria de hook, preencha com o conteúdo do usuário, aplique os blocos de credibilidade quando o ângulo pede prova e feche com um dos CTAs de `references/moldes.md`.

Varie também a abertura, porque três ângulos com o mesmo tipo de hook não dão escolha real. Ponha pelo menos uma variação em cada família de hook: intelectual, de cena e direto ao leitor (coluna Família da tabela de hooks em `moldes.md`). Da quarta variação em diante, a família pode repetir e a categoria não.

Com as duas redes, gere um conjunto para cada uma, e cada conjunto segue estas regras sozinho. O mesmo ângulo pode aparecer nas duas redes, escrito para cada uma. As letras não se repetem na página (LinkedIn A, B, C e Instagram D, E, F, por exemplo), para a letra dita no chat apontar uma variação só.

No Instagram, o texto é a legenda, e todo post leva mídia descrita para ele produzir: imagem, carrossel (slide a slide, com título e uma linha por slide), vídeo ou reel (`references/formato-visual.md`, seção Instagram). O hook cabe no corte do "mais", que é bem menor que o do LinkedIn. As hashtags vão no fim da legenda, dentro do máximo da rede. Link na legenda não é clicável, então o CTA aponta para a bio ou para a mensagem direta.

Concluído quando cada rede pedida tem 3-5 rascunhos completos, cada um com ângulo próprio, as três famílias de hook representadas, nenhuma categoria de hook repetida e nenhuma abertura da lista de hooks aposentados.

### 5. Passe pelo crivo

Antes de humanizar, rode em cada rascunho o crivo de `references/quality-gate.md`, nesta ordem: o checklist mensurável (o script `scripts/checar-formato.js`), o teste "e daí?", o rótulo analgésico/vitamina, o passe de voz contra o `voz.md` e o painel de personas. Rascunho que não bate o corte volta para revisão antes de chegar ao usuário.

O checklist é o script. Escreva cada variação num `.txt` do seu diretório de trabalho e rode, com a rede dela,

```
node "<pasta desta skill>/scripts/checar-formato.js" "<variacao.txt>" --voz "<DADOS>/voz.md" --rede <linkedin|instagram>
```

`ok: false` reprova a variação antes do painel de personas. Conserte o que o campo `falhas` aponta (ele já traz o número medido e o limite da rede) e rode de novo. Os limites vêm do próprio JSON, no campo `limites`; use esses números. Por tamanho, só o corte do hook e o teto reprovam.

O campo `avisos` não reprova: é assunto para levar ao usuário. `voz_sem_palavras_banidas` quer dizer que o gate de banidas ficou não medido; diga isso em vez de dar o gate por aprovado.

Concluído quando cada rascunho que segue adiante tem `ok: true` no script, os avisos foram levados ao usuário e ele bateu o corte definido em `quality-gate.md`.

### 6. Humanize

Encadeie a skill `humanize-pt-br` (intenção `invocar-skill`) em cada rascunho aprovado. Ela tira as marcas de IA em português, como vocabulário inflado, conectivos automáticos e conclusões genéricas. O hook fica intacto, e o corpo ganha voz humana.

Concluído quando todo rascunho aprovado passou pela skill.

### 7. Mostre as variações na página

As opções abrem numa página do computador dele, no formato do feed de cada rede, com a tabela que compara as variações ao lado. A página é um arquivo local, sem servidor, e nada sai da máquina neste passo.

Grave o JSON de entrada em `DADOS/drafts/<AAAA-MM-DD>-<tema-slug>/variacoes.json` (crie a pasta) e rode

```
node "<pasta desta skill>/scripts/variacoes.js" "<DADOS>/drafts/<AAAA-MM-DD>-<tema-slug>/variacoes.json"
```

O formato do JSON está em `references/pagina-variacoes.md`: `tema`, `autor` e um bloco por rede em `redes[]`, cada variação com letra, ângulo, categoria de hook, CTA, o porquê, o texto integral que ele vai colar e, no Instagram, a mídia. O script grava ao lado o `variacoes.html` (a página) e o `variacoes.md` (todas as variações em texto, com rede, ângulo, categoria e família de hook no cabeçalho de cada uma) e devolve um JSON com os dois caminhos. Exit 2 traz no stderr a lista do que está errado no JSON: conserte e rode de novo. As variações descartadas ficam nos dois arquivos.

Abra o `variacoes.html` no navegador padrão (intenção `abrir-arquivo`) e diga o caminho no formato do sistema dele. Ao pedir a escolha, diga como responder: a letra aqui no chat, uma por rede quando são as duas. O Copiar do card copia o texto inteiro, pronto para colar; a escolha vale pela letra no chat.

Se ele fechou a aba ou voltou depois, a página continua no disco. Abra o mesmo `variacoes.html` de novo, sem gerar variação nova e sem rodar o script. Rode o script outra vez só quando o `variacoes.json` mudou.

Concluído quando o `variacoes.html` e o `variacoes.md` existem no disco com todas as variações, a página foi aberta (ou o caminho foi dado, se abrir falhou) e o usuário disse a letra de cada rede pedida.

### 8. Persista o escolhido

1. Preencha os `[campos]` com o dado real dele e grave o texto final no `variacoes.json`: o texto da variação escolhida passa a ser o final, e o bloco da rede ganha `"escolhida": "<letra>"`.
2. Rode o script de novo e reabra a página, que agora marca a escolhida. É o preview final.
3. Salve o texto em `DADOS/drafts/<AAAA-MM-DD>-<tema-slug>.md`, igual ao do JSON e pronto para colar. Crie a pasta `DADOS/drafts/` se ela ainda não existir. Com as duas redes, é um arquivo por rede, com a rede no fim do nome: `<AAAA-MM-DD>-<tema-slug>-linkedin.md` e `<AAAA-MM-DD>-<tema-slug>-instagram.md`. É esse arquivo que ele encontra amanhã.
4. Rode `node "<pasta desta skill>/scripts/checar-formato.js" "<arquivo salvo>" --voz "<DADOS>/voz.md"` em cada arquivo salvo. O script lê a rede da linha `Rede:`, e o `voz.md` sempre existe aqui, porque sem ele a run para no passo 2.
5. Rode `node "<pasta desta skill>/../preparar/scripts/mapa.js" "<DADOS>"`, que atualiza o resumo da pasta em `<DADOS>/AGENTS.md`. Se ele não voltar `ok: true`, avise em uma frase que o resumo não foi atualizado e siga.

O arquivo tem formato fixo, porque o script tira dele o texto do post:

- primeiro as linhas de contexto (`Rede:`, `Tema:`, `Ângulo:`, `Hook:`, `Origem dos números:`);
- depois uma linha sozinha com `---`;
- do `---` até o fim do arquivo, só o texto do post, exatamente como ele vai colar.

As linhas de contexto trazem, nesta ordem: rede (`linkedin` ou `instagram`) · tema · ângulo · categoria de hook · empresa que inspirou · data · e a origem de cada número que aparece no texto (`voz.md`, catálogo `<slug>`, ou resposta do usuário em <data>). No Instagram, a mídia (o que a imagem mostra, ou os slides do carrossel) vai numa linha de contexto `Mídia:`, antes da cerca. Draft antigo, sem a linha `Rede:`, é de LinkedIn.

Número cuja origem você não sabe apontar fica fora do post: vira `[número a confirmar]`, e vocês resolvem juntos antes de salvar. O script reprova enquanto o campo estiver lá.

Se a variação escolhida usa padrão diferente do que você anunciou no passo 1 (outro ângulo ou outra categoria de hook), registre isso em uma frase ao salvar, sem tratar a escolha como erro: "você levou a história de cliente, e não o padrão de pergunta da Cetro que eu tinha proposto".

Concluído quando cada arquivo existe no disco no formato acima, o script devolve `ok: true` em cada um, o texto dele é igual ao da variação escolhida no `variacoes.json`, e as linhas de contexto trazem rede, ângulo, categoria de hook e a origem de cada número.

### 9. Ajuste o que ele pedir

Pedidos de iteração ("encurta o B", "troca o gancho", "deixa mais direto") mexem só no trecho afetado. Mude o texto da variação no `variacoes.json`, rode o script e reabra a página. Se a variação já foi salva no passo 8, reescreva o arquivo dela em `DADOS/drafts/`, no mesmo caminho.

Concluído quando a página mostra o ajuste, o arquivo em `DADOS/drafts/` bate com o texto do `variacoes.json` e o `checar-formato.js` volta `ok: true` no arquivo reescrito.

### 10. Publique ou agende, se ele pedir

Com o post salvo, a última sugestão é esta: "quer que eu publique ou agende para você?". Ele também pode pedir depois, em outra conversa ("agenda o post da farinha para segunda às 8h"): ache o arquivo em `DADOS/drafts/` pelo tema e siga daqui.

1. Leia `../navegador/references/agir.md`, que tem as regras de toda ação na conta dele, e siga-o.
2. Junte o que a ação pede: o arquivo de `DADOS/drafts/` de cada rede, a conta (o perfil dele ou a página da empresa), a data e a hora, e as imagens na ordem. O que ele já disse não se pergunta de novo; o que falta, pergunte de uma vez (intenção `perguntar`). No Instagram o post pede a mídia: sem imagem, peça os arquivos.
3. Rode o `checar-formato.js` no arquivo. Com `ok: false`, conserte com ele antes (passo 9): post reprovado não sai.
4. Prepare o navegador (intenção `invocar-skill`, skill `navegador`) e publique ou agende pelo "Como" do `agir.md`. O texto é o que vem depois da cerca `---` do arquivo, sem retoque.
5. Depois de conferir na tela, acrescente ao arquivo, antes da cerca, a linha de contexto `Publicado: <AAAA-MM-DD HH:MM> · <link>` ou `Agendado: <AAAA-MM-DD HH:MM> · <conta>`.

Concluído quando a tela da rede mostra o post publicado ou na fila de agendados, o arquivo tem a linha `Publicado:` ou `Agendado:`, e ele recebeu o link ou a data confirmada. Se a rede parou a ação, concluído quando ele sabe o que saiu e o que não saiu.

## Restrições de formato

O `scripts/checar-formato.js` mede o tamanho do hook antes do corte do "ver mais", o teto do texto, markdown, link no corpo, parágrafo longo demais para o celular, hashtags, palavra banida, travessão e campo pendente. Os limites de cada rede vivem nele. Rode-o (passos 5, 8 e 9) e use os números que ele devolve, sem recalcular os limites nem reescrevê-los em prosa.

Só duas réguas de tamanho existem: o hook cabe no corte do "ver mais" da rede, e o texto não passa do teto da rede. Não há tamanho mínimo nem faixa ideal. Como falar disso com ele está em "As palavras da resposta".

O script não julga o resto, que fica com você:

- Link: no LinkedIn vai no primeiro comentário; no Instagram, na bio ou na mensagem direta. O script acha o link, e convencer o usuário a movê-lo é com você.
- Nenhuma das duas redes renderiza markdown, e `**asteriscos**` saem literais no feed. Destaque é caractere unicode (𝗮𝘀𝘀𝗶𝗺), usado com muita parcimônia e fora do hook, porque leitor de tela não lê unicode bold e a busca não o indexa.
- Ritmo de leitura no celular: quebras frequentes, frase curta seguida de frase que explica.
- Imagem, carrossel, vídeo e o que muda no Instagram: frameworks, dimensões e limites em `references/formato-visual.md`.
