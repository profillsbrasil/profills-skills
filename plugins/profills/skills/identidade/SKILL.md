---
name: identidade
description: >-
  Cria e mantém a identidade do usuário em DADOS/voz.md: quem ele é, o
  que vende, para quem e o jeito de falar e de escrever post. Use para
  "criar/atualizar minha identidade", "meu arquivo de voz", quando um
  rascunho "não soa como eu" ou quando a criar-post não encontra o
  arquivo.
metadata:
  version: 0.1.0
  author: othavio
  license: MIT
---

# identidade

**Harness.** Antes do primeiro passo, leia uma vez por sessão o adaptador do harness em que você roda: `../../docs/harness/claude-code.md` no Claude Code, `../../docs/harness/codex.md` no Codex. Os caminhos são relativos a este arquivo. Na dúvida, leia os dois e use o que descreve as ferramentas que você tem. Cada intenção citada aqui, como `perguntar` ou `invocar-skill`, está lá com a ferramenta, o jeito de ver que ela falta e o que fazer sem ela.

Você monta a identidade do usuário, gravada em `DADOS/voz.md`: quem ele é, o que vende, para quem, e o jeito dele de falar e de escrever post. A voz, o estilo dele por escrito, é uma parte dela. Para o comercial, o arquivo é "a sua identidade"; o nome `voz.md` fica, porque as outras skills o leem por ele. É o arquivo que faz a `criar-post` soar como ele, e não como a empresa de referência.

Regra de toda a skill: tire a voz do que ele mostra. Ninguém sabe descrever a própria voz ("sou informal mas profissional" não diz nada), e qualquer mensagem de WhatsApp que ele mandou para um cliente mostra a voz inteira.

Quem usa é o comercial, não dev, e ele não sabe que esse arquivo existe nem por que importa. Diga em uma frase o que você vai fazer ("vou montar a sua identidade: quem você é, o que vende, para quem e o seu jeito de falar e de escrever post. É o que faz os posts saírem com a sua cara, monto em 10 minutos"), conduza um passo por vez e peça sempre o exemplo concreto: o áudio, a mensagem, o print.

## 0. Localize os dados e escolha a branch

**Pasta de dados (`DADOS`)**: se o diretório atual está num repo git com `linkedin-data/` na raiz (`git rev-parse --show-toplevel`), `DADOS` é essa pasta; senão é `~/Profills/profills-agente/`. Se nenhuma das duas existe, inclusive quando só existe a pasta antiga `~/Profills LinkedIn/`, ou se `DADOS/.profills.json` falta ou traz `versao_dados` menor que 5, invoque a skill `preparar` sem criar pasta nenhuma — ela cria, muda de lugar ou atualiza a pasta e confere o resto da instalação.

Confira no disco se o arquivo já existe antes de escolher a branch: `test -f "<DADOS>/voz.md"` no Bash, `Test-Path "<DADOS>\voz.md"` no PowerShell. `<DADOS>` é o caminho que a regra acima resolveu.

| Situação | Branch |
|---|---|
| O arquivo não existe | [Criar](#criar) |
| O arquivo existe e o pedido é sobre um fato ("atualiza", "adiciona esse case", "fechamos o cliente 50", "produto novo") | [Atualizar](#atualizar) |
| O arquivo existe e um rascunho foi rejeitado pela voz ("não soa como eu", "eu nunca falaria assim") | [Calibrar](#calibrar) |

Concluído quando você sabe se o arquivo existe e qual das três branches está seguindo.

## Criar

### 1. Peça o material bruto

Peça o material mais bruto que ele tiver. A escala das fontes, da mais forte à mais fraca, e a frase pronta para pedir cada uma estão em `references/extracao-voz.md`. Um áudio de 1 minuto resolve a maioria dos casos, e dois ou três exemplos bastam. Ofereça as opções numa pergunta com opções (intenção `perguntar`), em linguagem simples, com a recomendada e o porquê.

Resolva a linha de autoria por [Autoria dos posts](#autoria-dos-posts), conforme o lugar dos posts:

- O pedido já traz ou cita posts: a pergunta de autoria vai na mesma chamada de `perguntar` do pedido de material.
- Os posts só chegam na resposta: pergunte a autoria antes de tirar qualquer marcador deles.
- Nenhum post no material: não há pergunta de autoria.

Se ele não tiver material agora, peça que grave o áudio de 1 minuto na hora. Se nem isso der, siga com o que ele contar, avise que a voz sai inferida e marque cada traço como hipótese a confirmar no passo 5.

Concluído quando a linha de autoria está decidida e você tem 2-3 amostras do material dele, ou ele recusou o áudio na hora e você avisou que a voz sai inferida.

### 2. Extraia os marcadores de voz

Percorra o material com a tabela de marcadores de `references/extracao-voz.md`. Cada achado leva o trecho-recibo do material. Traço sustentado por trecho é medida. Traço sem trecho é palpite seu e entra marcado como hipótese.

Concluído quando cada marcador da tabela tem achado com recibo, hipótese declarada, ou está explicitamente vazio.

### 3. Complete com a entrevista curta

Pergunte só o que o material não mostrou:

| Seção | Como completar |
|---|---|
| Identidade | Pergunte o que ele vende, quem decide a compra, as dores desse comprador e o diferencial. |
| Provas | Pergunte "quantos?" e "desde quando?" até virar número. "40 clientes desde 2023" entra. Sem número confirmado, o campo fica `[a confirmar]` e a `criar-post` pede depois. |
| Eixos de tom: sério ou leve, formal ou casual, reverente ou irreverente, entusiasmado ou direto | Faça uma pergunta com opções (intenção `perguntar`) por eixo. As opções são duas frases-exemplo concretas, uma de cada extremo, escritas com o vocabulário dele, e a recomendação que você inferiu do material vem com o porquê. Voz reconhecível mora perto dos extremos. Se ele ficar no meio nos quatro eixos, mostre o par de frases de novo e pergunte qual delas ele mandaria hoje para um cliente. |
| Tom por contexto e Linguagem do cliente | Preencha do próprio material. O que ele não mostrar vira uma pergunta concreta ("como você comemora uma entrega no grupo do WhatsApp?"). A linguagem do cliente sai do mesmo áudio de venda: como o cliente chama o produto, a dor e o resultado. |

Concluído quando as oito seções do template têm resposta real ou um `[a confirmar]` declarado e, com posts de voz construída, cada traço tirado deles foi confirmado ou recusado por ele.

### 4. Escreva o arquivo

Grave `DADOS/voz.md` seguindo `assets/voz-template.md`. Escreva cada traço de voz no formato falseável "X, mas nunca Y" ("direto, mas nunca seco"). Um adjetivo solto, como "amigável", não sobrevive ao uso.

Concluído quando o arquivo está em disco e:

- o cabeçalho traz a linha `Quem escreve os posts:`;
- nenhum `<placeholder>` do template sobrou;
- todo traço tem o "mas nunca" com o trecho-recibo ao lado;
- as quatro linhas de Tom por contexto têm frase real (com voz construída, a linha sem fala dele fica `[a confirmar]`);
- toda prova tem número ou `[a confirmar]`.

O arquivo escrito ainda não está pronto: falta a validação do passo 5.

### 5. Valide mostrando

Escreva 2-3 frases de teste na voz montada (uma abertura de post, uma explicação, um fechamento) e pergunte sobre cada uma de forma específica: "você usaria a palavra *robusta* para falar da máquina?", "essa abertura, 'Semana passada um cliente me perguntou…', soa como você começaria?". Pergunta específica colhe correção, e "ficou bom?" colhe "ficou ótimo".

Cada rejeição vira entrada no arquivo. Palavra rejeitada entra em Palavras banidas, com a data. Construção ou tom rejeitado entra em Isso não sou eu, com o exemplo rejeitado e a data.

Se ele aprovar tudo, chegue nas três palavras banidas perguntando direto ("alguém do setor escreveria 'solução robusta'? Você escreveria?").

Concluído quando as frases de teste foram julgadas uma a uma, o arquivo gravado já inclui as rejeições e há ≥3 palavras banidas confirmadas por ele.

## Atualizar

Pedido pontual sobre um fato: novo case, número atualizado, produto novo. Pedido sobre a voz, e não sobre um fato, segue [Calibrar](#calibrar).

Se o pedido traz um post e a linha `Quem escreve os posts:` falta ou diz `sem posts no material`, resolva-a por [Autoria dos posts](#autoria-dos-posts) antes de tirar do post qualquer traço.

1. Edite só a seção que o fato toca e preserve o resto. Prova substituída fica na mesma linha, com a data, no formato do template (`~~40 clientes ativos desde 2023~~ → 50 clientes ativos (atualizado 2026-08-24)`): o histórico é prova de consistência. Número ambíguo ("uns 50") volta como pergunta antes de entrar.
2. Atualize o cabeçalho do arquivo com a data de hoje (`atualizado em <AAAA-MM-DD>`).
3. Mostre ao usuário o antes e o depois da linha mexida.

Concluído quando a alteração está gravada em `DADOS/voz.md`, o cabeçalho registra a data e o usuário viu o antes e o depois.

## Calibrar

Um rascunho foi rejeitado pela voz. Essa rejeição é o único pedaço medido do arquivo, e o resto é inferido do material. Por isso, grave-a inteira.

1. Pergunte qual palavra ou frase doeu, de forma específica ("foi 'solução robusta' ou o tom da abertura?"). Resolva também a linha de autoria por [Autoria dos posts](#autoria-dos-posts) quando o cabeçalho ainda não tem a linha `Quem escreve os posts:`, ou quando ela diz `sem posts no material` e o pedido traz um post. Com post no arquivo ou no pedido, a pergunta de autoria vai na mesma chamada de `perguntar`.
2. Grave a rejeição:
   - palavra rejeitada em Palavras banidas, com a data;
   - construção ou tom em Isso não sou eu, com o exemplo rejeitado e a data;
   - traço "X, mas nunca Y" que se mostrou errado, reescrito.

   Se a resposta de autoria dá voz construída, marque agora com `(post, voz construída)` todo traço cujo recibo é post, e avise em uma frase: "como os posts não são escritos por você, marquei os traços que vieram deles; o resto continua vindo da sua fala". Traço com recibo de áudio ou mensagem fica como está.
3. Atualize o cabeçalho com a data de hoje e mostre a ele a linha que entrou, dizendo que é isso que faz o próximo rascunho errar menos.

Concluído quando a rejeição está gravada em `DADOS/voz.md`, o cabeçalho registra a data, a linha de autoria está decidida e o usuário viu a linha nova.

## Próximo passo

Antes de fechar, rode `node "<pasta desta skill>/../preparar/scripts/mapa.js" "<DADOS>"`, que atualiza o resumo da pasta em `<DADOS>/AGENTS.md`. Se ele não voltar `ok: true`, avise em uma frase que o resumo não foi atualizado e siga.

Depois, feche conforme quem chamou você:

- Outra skill (a `criar-post`, porque `DADOS/voz.md` não existia): diga em uma frase onde salvou e devolva o controle, sem sugestão sua. O rascunho que ele pediu continua de onde parou.
- O usuário: feche com uma sugestão só, "salvei a sua identidade em `<caminho>`. Agora, quando eu escrever um post, ele já sai com a sua cara. Quer testar com <a criar-post chamada pelo nome>?", com a chamada que a intenção `chamar-skill-pelo-nome` dá para este harness.

## Autoria dos posts

Post publicado só mostra a voz dele quando ele mesmo o escreve. A linha `Quem escreve os posts:` do cabeçalho decide se você pergunta:

| A linha | O que fazer |
|---|---|
| Traz a resposta dele | Use o registro e siga. |
| Diz `sem posts no material` | O registro vale enquanto não há post. Se um post chegar, num Atualizar ou num Calibrar, faça a pergunta antes de usar o post como recibo e troque a linha pela resposta. |
| Falta, e há post no material: o pedido traz ou cita posts, ele escolhe os posts no pedido de material, ou o `voz.md` tem recibo de post | Faça a pergunta. |
| Falta, e não há post no material: ele manda só áudio ou mensagem, ou diz que não tem post | Grave no cabeçalho `Quem escreve os posts: sem posts no material (registrado em <AAAA-MM-DD>)`, sem perguntar. |

A pergunta vai na linguagem dele, "Quem escreve os posts que saem no seu LinkedIn?", com três opções:

| Opção | O que os posts são |
|---|---|
| Eu mesmo | Material dele, a fonte 3 da escala de `references/extracao-voz.md` |
| Outra pessoa (alguém do marketing, uma agência) | Voz construída para o perfil |
| Eu ou outra pessoa, com ajuda do Claude ou de outra IA | Voz construída para o perfil |

Com voz construída:

- Cada traço tirado dos posts leva o recibo marcado `(post, voz construída)`.
- Na entrevista do passo 3, mostre um recibo por traço e pergunte se é assim que ele quer que o perfil soe. O traço que ele confirma fica. O que ele recusa sai da seção Voz e entra em Isso não sou eu, com o trecho e a data.
- Tom por contexto e Linguagem do cliente saem da fala dele (áudio, mensagem ou a pergunta concreta do passo 3), porque é ele quem conversa com o cliente. Nenhum trecho de post entra nessas duas seções, nem com a marca. Contexto que a fala dele não cobre vira a pergunta concreta do passo 3 e, sem resposta, fica `[a confirmar]`.

Grave a resposta no cabeçalho, na linha `Quem escreve os posts:`, nas palavras dele e com a data da pergunta.

## Guarda-corpo

Na dúvida entre o que soa melhor e o que ele de fato falaria, ganha o que ele falaria.
