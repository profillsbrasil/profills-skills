---
name: navegador
description: >-
  Prepara o navegador do usuário (programa e extensão Browse) antes da
  primeira aba da sessão. Use antes de abrir ou ler uma página, quando a
  página "abriu no navegador errado" ou quando a ferramenta do navegador
  falta ou não responde. A acompanhar e a prospectar invocam antes da
  primeira página; a preparar, para o teste.
metadata:
  version: 0.4.0
  author: othavio
  license: MIT
---

# navegador

Antes do primeiro passo, leia uma vez por sessão o adaptador do harness em que você roda: `../../docs/harness/claude-code.md` no Claude Code, `../../docs/harness/codex.md` no Codex. Leia também `../../docs/harness/browse.md`, que descreve o navegador e vale para os dois. Os caminhos são relativos a este arquivo. Na dúvida sobre o harness, leia os dois adaptadores e use o que descreve as ferramentas que você tem. Eles dizem, para cada intenção citada aqui (como `perguntar` ou `invocar-skill`), a ferramenta, como ver que ela falta e o que fazer sem ela.

Esta skill deixa o navegador pronto antes da primeira aba. O usuário é o comercial: conduza pela mão, sem jargão.

Toda página abre no navegador do próprio comercial, o mesmo em que o LinkedIn e o Instagram dele estão logados, para usar os logins, os cookies e o cache que já existem ali. Fetch, scraper, API e navegador sem tela ficam fora. Quem abre é o Browse, um programa no computador dele mais uma extensão no navegador, igual no Claude Code e no Codex Desktop. Ele fala só com o navegador deste computador: não há conta para entrar nem escolha entre computadores.

## Fluxo

1. **Estado do Browse** (intenção `navegador-pronto`): faça a detecção que o `browse.md` descreve. Ferramenta ausente, programa que não responde ou nenhum navegador conectado é o estado **Browse ausente nesta máquina**. Nesse estado, conduza `references/instalacao.md`. Navegador pareado e fechado não é ausência: peça para ele abrir o navegador e confira de novo.
   *Concluído quando* a detecção mostra ao menos um navegador conectado, ou o roteiro de instalação começou com o usuário.

2. **Navegador certo**: com um só navegador conectado, use-o. Com mais de um (dois navegadores deste computador com a extensão), pergunte (intenção `perguntar`) em qual deles o LinkedIn e o Instagram estão logados. Explique antes, em uma frase, por que precisa saber, e termine a resposta na pergunta, sem fato consumado decidido por você. Se o usuário acabou de dizer que a página abriu no navegador errado, a correção dele vence: pergunte de novo, mesmo com um só candidato aparente. A escolha vem anunciada no texto da resposta que o usuário lê: "vou abrir as páginas no seu Chrome, numa aba em segundo plano". Se a frase não está no que ele lê, o passo não aconteceu.
   *Concluído quando* o navegador está escolhido e anunciado, ou a pergunta está na mesa.

3. **Prontidão**: abra uma aba própria (intenção `abrir-pagina`) e confirme que ela carregou lendo dado estruturado (intenção `ler-pagina`: a URL e o título da aba), nunca por captura de tela.
   *Concluído quando* o dado estruturado mostra a aba que você abriu com a URL carregada: a URL alvo quando o pedido tem uma, `about:blank` quando outra skill vai navegar em seguida.

   Quando a `preparar` invoca esta skill para conferir a instalação, a prontidão é o "teste real" do fim de `references/instalacao.md` (abrir o LinkedIn, ler o título e a URL, fechar a aba). O teste fecha a aba que abriu, então o handoff traz o navegador e o resultado, sem id de aba: passou, LinkedIn deslogado nesse navegador, instalado e falta reabrir a conversa, ou falhou e em qual passo.

4. **Handoff**: declare, campo a campo, o navegador (nome e identificador) e o id da aba pronta.
   *Concluído quando* esses campos aparecem literalmente na sua última mensagem. Se faltou um, o handoff não aconteceu. Invocada por outra skill, devolva o controle sem sugestão própria ("navegador pronto, voltando ao que você pediu"). Chamada direto pelo usuário, feche com uma única sugestão de próximo passo.

## Disciplina de abas

Mexa só nas abas que esta sessão abriu, pelo id exato, e feche-as pela intenção `fechar-aba` quando o trabalho acabar. As abas abrem em segundo plano, num grupo recolhido: o comercial não vê a página aparecer, e isso é esperado. Diga a ele onde olhar se quiser acompanhar. Na primeira aba da sessão, avise também da barra de depuração que o navegador mostra, como manda o `browse.md`.

## Ler e agir

O navegador é do comercial, com as contas dele. Abrir página e ler é o trabalho de sempre. Publicar, agendar, curtir, comentar, seguir, conectar e mandar mensagem a sessão faz quando ele pede na conversa, pelas regras de `references/agir.md`: leia o arquivo antes da primeira ação. Diante de login pedido, captcha ou aviso de "atividade incomum", pare e devolva a aba ao comercial pelo jeito que o `browse.md` descreve, sem tentar contornar.
