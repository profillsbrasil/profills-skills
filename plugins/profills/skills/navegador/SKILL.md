---
name: navegador
description: >-
  Seleciona e prepara o navegador do usuário (extensão Claude in Chrome ou
  ChatGPT) antes da primeira aba da sessão. Use antes de abrir ou ler uma
  página, quando a aba "abriu no outro PC" ou quando a ferramenta do
  navegador falta ou não responde. A acompanhar e a prospectar invocam
  antes da primeira página; a preparar, para o teste.
metadata:
  version: 0.2.0
  author: othavio
  license: MIT
---

# navegador

Antes do primeiro passo, leia uma vez por sessão o adaptador do harness em que você roda: `../../docs/harness/claude-code.md` no Claude Code, `../../docs/harness/codex.md` no Codex. Os caminhos são relativos a este arquivo. Na dúvida, leia os dois e use o que descreve as ferramentas que você tem. O adaptador diz, para cada intenção citada aqui (como `perguntar` ou `invocar-skill`), a ferramenta, como ver que ela falta e o que fazer sem ela.

Esta skill deixa o navegador certo pronto antes da primeira aba. O usuário é o comercial: conduza pela mão, sem jargão.

Toda página abre pela extensão no navegador do próprio comercial, o mesmo em que o LinkedIn e o Instagram dele estão logados, para usar os logins, os cookies e o cache que já existem ali. Fetch, scraper, API e navegador sem tela ficam fora. No Claude Code a extensão é a Claude in Chrome; no Codex Desktop, a extensão ChatGPT. A escolha entre vários computadores e o cache em `~/.config/profills-navegador/browser` são do Claude in Chrome e estão no adaptador dele.

## Fluxo

1. **Estado da extensão** (intenção `navegador-pronto`): faça a detecção que o adaptador descreve. Ferramenta ausente, ferramenta que não responde ou nenhum navegador conectado é o estado **extensão ausente nesta máquina**. Nesse estado, conduza `references/instalacao.md`, na parte do harness em que você roda.
   *Concluído quando* a extensão responde e você sabe quais navegadores estão conectados, ou o roteiro de instalação começou com o usuário.

2. **Navegador certo**: escolha o alvo pela regra do adaptador. Se o usuário acabou de dizer que a aba abriu no lugar errado, a correção dele vence qualquer escolha automática. Com mais de um candidato e nenhum sinal que desempate, pergunte (intenção `perguntar`). Explique antes, em uma frase, por que precisa saber, e termine a resposta na pergunta, sem fato consumado decidido por você ("troquei para o Browser 1"). A escolha automática vem anunciada no texto da resposta que o usuário lê: "abrindo no navegador deste computador. Se a página não aparecer aí, me avisa". Se a frase não está no que ele lê, o passo não aconteceu.
   *Concluído quando* o navegador está selecionado e anunciado, ou a pergunta está na mesa.

3. **Prontidão**: abra uma aba própria (intenção `abrir-pagina`) e confirme que ela carregou lendo dado estruturado (intenção `ler-pagina`: a URL e o título da aba), nunca por captura de tela.
   *Concluído quando* o dado estruturado mostra a aba que você abriu com a URL carregada: a URL alvo quando o pedido tem uma, `about:blank` quando outra skill vai navegar em seguida.

   Quando a `preparar` invoca esta skill para conferir a instalação, a prontidão é o "teste real" do fim de `references/instalacao.md` (abrir o LinkedIn, ler o título e a URL, fechar a aba). O handoff traz o resultado: passou, LinkedIn deslogado nesse navegador, ou falhou e em qual passo.

4. **Handoff**: declare, campo a campo, o navegador (nome e identificador), o id da aba pronta e o que mais o adaptador manda declarar.
   *Concluído quando* esses campos aparecem literalmente na sua última mensagem. Se faltou um, o handoff não aconteceu. Invocada por outra skill, devolva o controle sem sugestão própria ("navegador pronto, voltando ao que você pediu"). Chamada direto pelo usuário, feche com uma única sugestão de próximo passo.

## Disciplina de abas

Mexa só nas abas que esta sessão abriu, pelo id exato, e feche-as pela intenção `fechar-aba` quando o trabalho acabar. No Claude in Chrome, mantenha ao menos uma aba viva no grupo da sessão, porque fechar a última derruba o grupo inteiro. Deixe uma `about:blank` no lugar.

## Só leitura

O navegador é do comercial, com as contas dele. O trabalho é abrir página e ler; curtir, comentar, conectar, publicar e mandar mensagem ficam com ele. Diante de login pedido, captcha ou aviso de "atividade incomum", pare e peça ao comercial, sem tentar contornar.
