# Quality gate: o crivo antes de humanizar

Um rascunho gerado por template tende a sair competente e sem alma. Este crivo separa o "montado" do "publicável" antes de o `humanize-pt-br` dar o polimento final. Adaptado (traduzido) do repositório MIT [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills).

Os nomes daqui (quality gate, Push/Shine, Expert Panel, ICP) são vocabulário seu. Na conversa, use as palavras da seção "As palavras da resposta" do `SKILL.md`.

## Checklist mensurável (roda primeiro)

O resto deste arquivo é julgamento. Esta seção é contagem, e quem conta é o script:

```
node "<pasta desta skill>/scripts/checar-formato.js" "<arquivo>" --voz "<DADOS>/voz.md" [--rede linkedin|instagram]
```

Ele aceita dois tipos de arquivo. O `.md` salvo em `drafts/` tem o texto do post depois da primeira linha `---` e a rede na linha de contexto `Rede:`. O `.txt` com o texto da variação leva a rede no `--rede`. Sem rede nenhuma, o script mede como LinkedIn, que é o caso do draft antigo. A saída é JSON, com a rede no campo `rede`. Os limites de cada checagem mudam com a rede e vêm no campo `limites` da própria saída; use esses números.

| Campo da saída | O que reprova |
|---|---|
| `hook_cabe` | hook estourou o corte "ver mais" da rede |
| `acima_do_teto` | texto acima do teto da rede (`limites.corpo_teto`). É a única régua de tamanho: não há mínimo |
| `tem_markdown` | `**`, `#`, `- `, `[texto](url)`: o feed mostra os caracteres como estão |
| `link_no_corpo` | link no texto: no LinkedIn vai no comentário; no Instagram não é clicável e vai na bio |
| `hashtags_demais` | mais hashtags que o máximo da rede (`limites.hashtags_max`; no LinkedIn não há máximo) |
| `paragrafo_longo` | bloco sem quebra, ilegível no celular. As linhas do hook não entram aqui: quem as mede é o `hook_cabe` |
| `palavras_banidas_encontradas` | ocorrência, como palavra inteira ou no plural, de um termo da seção Palavras banidas do `voz.md`. Se a palavra acusada faz parte de um nome de produto ("top" em "gable top"), ofereça gravar o nome em Termos permitidos do `voz.md` e rode o script de novo |
| `travessao` | travessão no corpo (marca de IA que o `humanize-pt-br` tira) |
| `campos_pendentes` | `[campo]` não preenchido |

`ok: false` é ❌, e a variação volta para revisão antes do painel de personas. O campo `falhas` diz, em uma linha cada, o número medido e o limite: corrija por ali e rode de novo. Exit code: 0 = passou, 1 = reprovou, 2 = erro de uso ou de arquivo.

O campo `avisos` não reprova nada. É assunto para levar ao usuário.

| Aviso | O que fazer |
|---|---|
| `voz_sem_palavras_banidas` | o `voz.md` passado não tem a seção Palavras banidas, então nenhum termo foi lido e o gate de banidas fica não medido, e não aprovado. Diga isso e ofereça a `identidade` para preencher a seção. |

O script não mede duas coisas, e você as faz na mão: o passe de Isso não sou eu do `voz.md`, que é construção e tom e não palavra, e todo o julgamento das seções abaixo.

## Teste "e daí?" (So what?)

Para cada afirmação do rascunho, pergunte "Ok, e daí?". Se a linha não responde com um benefício mais fundo para o leitor, ela não está pronta. Encadeie até chegar no que o leitor de fato liga.

- Antes: "Nossa máquina tem selagem automática."
- Depois do "e daí?": "A selagem automática tira o operador da linha. A mesma equipe embala 40% a mais por turno."

Aplique com dureza especial no hook e no CTA.

## Analgésico ou vitamina

Depois do "e daí?", rotule o rascunho inteiro. Analgésico toca uma dor nomeada do ICP: medo, custo, risco, cobrança do chefe. Vitamina é informação boa de saber, sem dor por trás. A dor vem do campo Dores do ICP (em Identidade) do `voz.md` e da matéria-prima coletada. Vitamina sozinha não reprova, mas um conjunto de variações só de vitaminas volta para revisão: pelo menos uma opção precisa doer.

## Ângulo pessoal: o teste da vulnerabilidade

Quando o rascunho expõe erro, fracasso ou situação pessoal (comum no molde História), faça quatro perguntas antes de seguir:

1. Ele compartilha para ensinar ou para desabafar? Ferida ainda aberta não vai.
2. O usuário ficaria confortável se o post viralizasse?
3. Tem lição além da dor?
4. As outras pessoas da história estão protegidas, sem nome ou cargo identificável sem aval?

Qualquer "não" leva a reformular com o usuário antes do painel.

## Push e Shine: o passe de reescrita

- Push: reescreva mirando uma pessoa, a persona do público, e não "o mercado". É aqui que a voz entra.
- Shine: o passe de robô, de gramática, estrutura e legibilidade (frase que um leitor apressado segue no celular, sem período de três orações). As contagens e as palavras banidas já vieram do checklist mensurável. Falta o passe de voz, que é seu: Isso não sou eu, do `voz.md`, onde uma ocorrência reprova. Depois vem o passe humano, que é a skill `humanize-pt-br`.

Escreva uma carta, e não um comunicado: para uma pessoa, na voz honesta do usuário, sem "Prezado cliente".

## Expert Panel: pontuação

Monte 3-5 personas relevantes ao contexto e faça cada uma pontuar o rascunho de 1 a 10, com crítica específica além da nota. O corte é: todas ≥7 e a média ≥8. Reprocesse até bater os dois.

Personas sugeridas (no Instagram, o leitor-alvo rola o feed no celular e decide pela mídia antes da legenda):

- O leitor-alvo (ICP): isto para o meu scroll? eu comentaria?
- Ghostwriter B2B: o hook prende? a estrutura sustenta?
- Checagem de marcas de IA: soa humano ou tem cara de gerado? (antecipa o `humanize-pt-br`)
- Voz da marca: bate com o `voz.md`? copia o tom da referência?

Rubrica:

| Nota | Significado |
|---|---|
| 9-10 | pronto para publicar |
| 7-8 | forte, ajustes menores |
| 5-6 | funciona, mas tem lacuna clara |
| 3-4 | problema significativo |
| 1-2 | repensar |

## Anti-padrões (nomeie a falha)

- Rascunho de nome trocável: troque a empresa no texto. Se o post continua igual, puxe o específico do usuário (`voz.md`, catálogo).
- On-ramp quebrado: a segunda linha abandona a promessa do hook e pula para o pitch.
- Contradição do catálogo: o usuário pede formato ou ângulo que o catálogo mostrou não engajar naquela empresa. Sinalize o desvio antes de obedecer.
- Hook aposentado: a abertura bate na lista de `moldes.md` (Hooks aposentados). Troque pela alternativa indicada.
- CTA sem nome: fecho genérico que falha a regra do verbo nomeado de `moldes.md` (CTAs), ou que pede mais de uma ação.
- Isca de engajamento: "comente SIM que eu mando", corrente de marcação, pedido artificial de reação. O algoritmo pune e a audiência percebe. Engajamento se ganha com a pergunta que o post tornou inevitável.
