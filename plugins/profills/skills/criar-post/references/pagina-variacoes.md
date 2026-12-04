# Página de variações

As variações aparecem numa página local: um HTML autocontido que abre no navegador padrão, sem servidor e sem internet. Cada rede tem a sua seção, com os cards no formato do feed dela e, ao lado, a tabela que compara as variações. A página não edita texto. Cada card tem Copiar, e a escolha é a letra que ele diz no chat.

## Grave o JSON, não desenhe HTML

Quem desenha é o `scripts/variacoes.js`. HTML escrito à mão põe o corte do "…mais" no lugar errado e muda o visual a cada rodada. O seu trabalho é preencher o JSON:

1. Grave `DADOS/drafts/<AAAA-MM-DD>-<tema-slug>/variacoes.json` com o objeto abaixo.
2. Rode `node "<pasta desta skill>/scripts/variacoes.js" "<o variacoes.json>"`. Ele grava, na mesma pasta, o `variacoes.html` e o `variacoes.md`, e devolve um JSON com `html`, `md` e as contagens de cada variação contra os limites da rede. Exit 2 é JSON inválido, com a lista dos erros no stderr.
3. Abra o `variacoes.html` (intenção `abrir-arquivo`).
4. A escolha é a letra no chat. Para mudar um texto, mude o JSON e rode o script de novo; a página e o `variacoes.md` saem sempre do JSON.

### Campos do JSON

```json
{
  "tema": "Troca de formato que para a linha de embalagem",
  "autor": { "nome": "Fábrica Modelo Máquinas", "iniciais": "FM", "descricao": "Máquinas de embalagem para alimentos" },
  "redes": [
    {
      "rede": "linkedin",
      "variacoes": [
        { "letra": "A", "angulo": "dado", "hook_tipo": "proof-first", "cta": "pergunta",
          "porque": "o número assusta e é fácil de conferir na fábrica dele",
          "texto": "Uma troca de formato de 40 minutos...\n\nQuanto tempo leva a troca aí?" }
      ]
    },
    {
      "rede": "instagram",
      "autor": { "nome": "fabricamodelo.maquinas", "iniciais": "FM" },
      "escolhida": "D",
      "variacoes": [
        { "letra": "D", "angulo": "insider", "hook_tipo": "curiosity-gap", "cta": "salvamento",
          "porque": "carrossel de lista é o que mais se salva",
          "texto": "5 sinais de que a sua embaladora está te custando dinheiro.\n\nSalva para a reunião.\n\n#embalagem #industria",
          "midia": { "tipo": "carrossel", "descricao": "Carrossel 4:5, um número grande por slide",
                     "slides": [ { "titulo": "5 sinais", "texto": "Nenhum aparece no relatório." },
                                 { "titulo": "1. A troca passa de 30 minutos", "texto": "Três por dia são 1h30 parada." } ] } }
      ]
    }
  ]
}
```

- `tema` é o título da página. `autor` é o cabeçalho do card (nome, iniciais do avatar, descrição); o bloco de uma rede pode trazer o próprio `autor`, como o @ do Instagram.
- `redes[]` tem um bloco por rede pedida, um ou dois, na ordem em que aparecem na página.
- `letra` é uma letra maiúscula, única na página inteira: com as duas redes, o LinkedIn fica com A, B, C e o Instagram continua em D, E, F.
- `angulo`, `hook_tipo` e `cta` são os valores de `moldes.md`. O script recusa valor fora da lista e tira dela a família do hook que vai para o `variacoes.md`.
- `texto` é exatamente o que ele cola, com as hashtags no fim quando houver. É esse texto que o Copiar copia e que vai para o `DADOS/drafts/` no passo 8.
- `midia` é obrigatória no Instagram e opcional no LinkedIn, onde o post sem ela é só texto. `tipo` é `imagem`, `carrossel` ou `video` nas duas redes, e também `reel` no Instagram. `descricao` diz o que ele vai produzir. `slides` (título e uma linha cada) entra só no carrossel, dentro do máximo da rede.
- `escolhida` entra no passo 8, com a letra que ele escolheu naquela rede. A página marca o card e a linha da tabela, e o `variacoes.md` marca a seção.

## O que a página mostra

A página faz tudo isto sozinha, sem ajuste seu:

1. Um card no formato do feed de cada rede. No LinkedIn: avatar, nome, descrição, o texto, o espaço da mídia e a barra de reações. No Instagram: o @, a mídia em proporção 4:5 (carrossel com setas e contador de slides), os ícones e a legenda depois do @.
2. O corte do "…mais" no lugar da rede. O texto corta no corte de caracteres ou na última linha que o feed mostra, o que vier antes, em fronteira de palavra e sem partir `[campo]` ao meio. Os números vêm do `checar-formato.js` (`hook_max` e `corte_linhas`). Texto que cabe aparece inteiro, sem "…mais". Clicar no "…mais" abre o resto com a linha "↑ até aqui aparece antes do mais". O crivo mede o primeiro parágrafo contra o mesmo `hook_max`, e a página corta o texto corrido; por isso um hook que passa no crivo ainda pode aparecer cortado quando ocupa mais linhas do que o feed mostra.
3. As contagens contra os limites da rede, embaixo de cada card e na tabela: abertura contra o corte, caracteres contra o teto, hashtags contra o máximo (no Instagram) e quantos `[campos]` faltam. Não há mínimo nem faixa ideal, e a página não põe rótulo no tamanho.
4. A tabela ao lado: letra, ângulo e categoria de hook (com a peça, no Instagram), abertura, tamanho e fecho. A letra leva ao card. Em tela estreita a tabela sobe para antes dos cards.
5. Copiar em cada card. O botão copia o texto inteiro e diz para colar na rede e dizer a letra no chat. Quando o navegador nega a área de transferência, o texto aparece selecionado numa caixa para Ctrl+C.
6. Tema claro e escuro pelo sistema, e uma coluna no celular.

## Regras

- O texto do card é o post final: o que ele vê é o que ele publica, fora os `[campos]`.
- A página mostra e copia. Publicar é com ele, ou com a sessão quando ele pede (passo 10 do `SKILL.md`).
