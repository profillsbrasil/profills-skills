# Formato visual: carrossel, documento, imagem e o Instagram

Leia quando o formato vencedor da referência (ou o pedido do usuário) envolve mídia, e sempre que o post vai para o Instagram, onde toda publicação tem mídia. Rascunho de LinkedIn só de texto não precisa disto.

## Limites por rede

Os números valem no `scripts/checar-formato.js` (tabela `REDES`), que reprova por eles, e na página de variações, que os mostra. Esta tabela guarda só a evidência de cada um; mudar um limite é mudar o script e a linha daqui juntos. Medido quer dizer lido numa fonte oficial ou contado na tela. Inferido quer dizer tirado de fonte de terceiros ou da prática, sem confirmação oficial.

| Rede | Limite | Valor | Evidência |
|---|---|---|---|
| LinkedIn | corte do "ver mais" (`hook_max`, `corte_linhas`) | 210 caracteres ou 3 linhas | Inferido: regra da criar-post desde a primeira versão, sem documento oficial; o feed varia com a largura da tela |
| LinkedIn | teto do texto (`corpo_teto`) | 2.000 caracteres | Inferido: regra da primeira versão da skill, "acima de ~2.000 o engajamento cai", sem fonte medida. O limite duro da rede é maior; o crivo reprova antes dele de propósito |
| Instagram | corte do "mais" (`hook_max`, `corte_linhas`) | 125 caracteres ou 2 linhas | Inferido: número que guias de terceiros repetem (Sendible, Bitly); o Instagram não documenta o corte, e o @ ocupa o começo da primeira linha |
| Instagram | teto da legenda (`corpo_teto`) | 2.200 caracteres | Medido na documentação da Meta (referência `IG User Media` da Instagram Graph API, parâmetro `caption`: "Maximum 2200 characters"), lida em 2026-11-30 |
| Instagram | hashtags (`hashtags_max`) | 5 | Inferido: anúncio do chefe do Instagram (Adam Mosseri) em dezembro de 2025, "limiting hashtags to a maximum of five per post", visto só em reportagens. A mesma referência da Graph API ainda diz 30 hashtags; o crivo fica com o menor |
| Instagram | itens do carrossel (`slides_max`) | 20 | Medido na mesma referência da Graph API: "Carousels can have up to 20 total images, videos, or a mix of the two", lida em 2026-11-30; o aumento de 10 para 20 é de agosto de 2024 |
| Instagram | proporção da imagem | de 4:5 a 1,91:1 | Medido na mesma referência ("Aspect ratio: Must be within a 4:5 to 1.91:1 range"; largura de 320 a 1.440 px). A página de variações desenha em 4:5 |

Nenhuma das duas redes tem tamanho mínimo aqui: abaixo do teto, o tamanho é escolha do usuário.

## Frameworks de carrossel (5)

Os cinco valores, `Value-Stack`, `Problem-Proof`, `Hack-List`, `Rant-Callout` e `Demo-Walkthrough`, são a taxonomia fechada da `acompanhar` (`../../acompanhar/references/taxonomias.md`, Framework de carrossel). A tabela de lá traz a estrutura de slides de cada um: leia-a antes de gerar. Escolha o framework pelo que engajou no catálogo da empresa e gere o rascunho já estruturado slide a slide.

Todo carrossel segue a mesma anatomia:

- slide 1: o hook, com as mesmas regras do hook de texto (80/20, sem clichê);
- slides do meio: uma ideia por slide, com título curto e no máximo 2-3 linhas;
- último slide: síntese e CTA (`salvamento` costuma ser o natural).

A faixa que performa vai de 8 a 12 slides.

A falha típica de cada framework na hora de gerar:

| Framework | Falha típica |
|---|---|
| `Value-Stack` | itens desiguais: um slide forte e três de enchimento |
| `Problem-Proof` | agitar demais e provar de menos (a prova é o post) |
| `Hack-List` | tática genérica que serve para qualquer setor |
| `Rant-Callout` | virar desabafo sem "então faça X" no fim |
| `Demo-Walkthrough` | passo que só faz sentido para quem já conhece |

O LinkedIn tem dois jeitos de subir slides, e a taxonomia os separa:

- Documento (PDF): o "carrossel" clássico B2B. O feed mostra o badge de páginas, e o texto do post acima do documento é um segundo hook. Escreva-o como post próprio (o que os slides prometem, por que abrir), nunca "segue material 👇". Os limites ficam na casa de ~100 MB e ~300 páginas; confira no upload, porque mudam sem aviso. Quadrado 1080×1080 é o padrão.
- Galeria de imagens: post de várias imagens nativas (até ~20), sem badge de páginas. Na taxonomia é `imagem`, e não `carrossel`. Funciona mais como álbum, bom para bastidor e evento; para conteúdo didático slide a slide, o documento performa melhor.

## Imagem

Quando a variação pede imagem (`foto` no preview), o rascunho descreve o que ela mostra e o usuário produz. Oriente-o por estas especificações:

- Imagem única: 1200×627 (horizontal) ou 1200×1200 (quadrada). A vertical 4:5 rende mais área na tela do celular, que é onde a maior parte da audiência lê.
- Uma ideia visual por imagem, com alto contraste e legível em tela de celular. Texto na imagem só grande e curto, porque o LinkedIn comprime e texto pequeno vira ruído.
- No nicho industrial, foto real da operação rende mais que arte genérica: gente e fábrica de verdade, sem banco de imagem. Confirme isso no catálogo da empresa de referência antes de prometer ao usuário.

## Instagram

No Instagram o post é a mídia com a legenda embaixo, e todo post tem mídia. A variação descreve a mídia (`midia` no JSON da página de variações) e o usuário a produz.

- Legenda: o hook cabe no corte do "mais", que é bem menor que o do LinkedIn, então a primeira frase faz o trabalho sozinha. O corpo segue a mesma regra de ritmo de celular, e as hashtags vão no fim, dentro do máximo da tabela acima. Link na legenda não é clicável: o CTA aponta para a bio, a mensagem direta ou o comentário.
- Carrossel: os mesmos cinco frameworks e a mesma anatomia do carrossel do LinkedIn (slide 1 é o hook, um slide por ideia, o último com síntese e CTA). Aqui são imagens nativas, e não documento, até o máximo de itens da tabela. Vertical 4:5 (1080×1350) ocupa mais tela no celular. A legenda não repete os slides: diz por que passar para o lado e fecha com o CTA.
- Imagem única: uma ideia visual, texto grande e curto na imagem, foto real da operação no nicho industrial. 4:5 vertical ou 1:1 quadrada.
- Vídeo e reel: a variação descreve o roteiro em poucas linhas (abertura nos primeiros segundos, o que aparece, o fecho), e a legenda segue as regras acima.
