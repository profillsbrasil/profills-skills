# O navegador das skills profills: Browse

As skills abrem e leem página pelo Browse, do opencode (repositório `anomalyco/browse`, licença MIT), no Claude Code e no Codex Desktop. Este arquivo vale para os dois. Leia uma vez por sessão, antes da primeira página. O que muda entre os harnesses (o nome das ferramentas e onde o servidor fica registrado) está na linha `navegador-pronto` do `claude-code.md` e do `codex.md`.

O Browse tem três partes, todas no computador do comercial:

- o programa `browse`, que o harness chama como servidor MCP de nome `browse`;
- a extensão **opencode browse** no navegador dele, `https://chromewebstore.google.com/detail/opencode-browse/mfnicocicmmlkpjnaffgihfjhdgjkdjg`;
- o pareamento entre os dois, feito uma vez por navegador.

O programa fala só com o navegador deste computador (`127.0.0.1`). Não há conta para entrar nem escolha entre computadores: a página abre no navegador de quem está sentado ali. Funciona no Chrome, Edge, Brave, Arc, Vivaldi, Opera e Chromium. Firefox e Safari ficam fora.

Verificado quer dizer rodado na máquina do dono, lido no README do Browse ou no código. Inferido quer dizer deduzido de evidência indireta. As medições são do Browse 0.1.5 no Brave para Linux, pelo Claude Code, em 2026-12-01.

## As ferramentas

O servidor entrega três ferramentas: `status`, `tabs` e `execute`.

| Ferramenta | Para quê |
|---|---|
| `status` | Diz se o programa roda, quais navegadores estão conectados (`extension.browsers`, cada um com `id` e `name`), o estado do pareamento (`pairingState`) e, quando falta algo, o próximo passo em `nextStep` |
| `tabs` | `action: "new"` abre uma aba em segundo plano e devolve o `tab`; `action: "list"` lista as abas da sessão; `action: "close"` fecha as que você passar em `tab`, `tabs` ou `group` |
| `execute` | Roda JavaScript que dirige a aba passada em `tab`, com um objeto `page` no estilo do Playwright. O resultado começa com `tab: <id>`, que você passa na chamada seguinte |

O harness pede a aprovação do comercial para usar essas ferramentas, cada um do seu jeito: veja a seção "Navegador" do adaptador. Avise antes da primeira página, para o pedido não chegar de surpresa.

O `execute` roda num motor pequeno, fora da página: sem `require`, sem arquivo, sem `fetch`. O que é da página passa por `page.evaluate`. Código síncrono para depois de uns 2 segundos sem um `await`, e a chamada inteira tem 60 segundos por padrão (`timeoutMs` muda).

## Navegador pronto

1. **Estado**: chame `status`.

   | O que voltou | Estado | O que fazer |
   |---|---|---|
   | As ferramentas `status`, `tabs` e `execute` não existem na sessão | Browse ausente, ou instalado depois que a conversa começou | Roteiro de `skills/navegador/references/instalacao.md`. Se o programa já está instalado (`browse --version` responde no terminal), falta só reabrir o harness |
   | `connected: true` e ao menos um item em `extension.browsers` | Pronto | Siga para o item 2 |
   | `pairingState` igual a `paired-offline`, ou `nextStep` falando em reconectar | O navegador pareado está fechado ou acabou de abrir | Peça para ele abrir o navegador e chame `status` de novo depois de uns 30 segundos. A reconexão sozinha leva até meio minuto |
   | Qualquer outro `connected: false` | Extensão ausente, desligada ou sem pareamento | Diga ao comercial o que o `nextStep` pede, em palavra de comercial, e siga o roteiro de instalação a partir do passo que falta |

   *Concluído quando* `status` voltou `connected: true` com um navegador na lista, ou o roteiro de instalação começou com o comercial.

2. **Qual navegador**: com um só na lista, use-o e anuncie em uma frase, no texto que o comercial lê: "vou abrir as páginas no seu <nome do navegador>, numa aba em segundo plano". Com mais de um (por exemplo Chrome e Edge, os dois com a extensão), pergunte pela intenção `perguntar` em qual deles o LinkedIn e o Instagram estão logados, uma opção por navegador, e passe o `id` do escolhido em `browser` toda vez que abrir aba. Se o comercial disser que a página abriu no navegador errado, a correção dele vence: pergunte de novo.

   Não há cache em disco. O arquivo `~/.config/profills-navegador/browser`, que guardava a escolha entre computadores do Claude in Chrome até a versão 2.5 do plugin, não é mais lido nem gravado.

3. **Prontidão**: abra uma aba própria com `tabs` (`action: "new"`, `group: "profills"`, e a `url` quando o pedido tem uma; sem `url` ela abre em `about:blank`). Confirme que carregou por dado estruturado, com `execute` na aba: `return { titulo: await page.title(), url: page.url() }`. Nunca por captura de tela.

4. **Handoff**: declare o navegador (`name` e `id`) e o `tab` da aba pronta.

## As abas

- As abas da sessão abrem em segundo plano, num grupo recolhido, e não tiram o foco do comercial. Ele não vê a página aparecer: se quiser olhar, o grupo `profills` está na barra de abas.
- Mexa só nas abas que a sessão abriu, pelo `tab` exato. Feche-as com `tabs` (`action: "close"`) quando o trabalho acabar. Fechar a última não derruba nada.
- Aba parada por 10 minutos fecha sozinha. Se o `tab` sumiu no meio do trabalho, abra outra e siga.
- O navegador mostra no alto uma barra avisando que o browse começou a depurar o navegador, enquanto o Browse trabalha. Avise o comercial uma vez: a barra é esperada, e **Cancelar** nela desconecta o Browse de todas as abas. Se ele clicou, peça para clicar no botão da extensão ou chame `status` de novo.

## Cada intenção no Browse

Todas dentro do `execute`, com o `tab` da aba, salvo as duas que usam `tabs`.

| Intenção | Como | Evidência |
|---|---|---|
| `abrir-pagina` | Aba nova: `tabs` com `action: "new"`, `url` e `group: "profills"`. Na aba que já existe: `await page.goto(url)` | Verificado |
| `ler-pagina` | `await page.title()` e `page.url()` para o título e o endereço; `await snapshot()` para o esqueleto da página, com uma referência por elemento (`e12`); `await snapshot({ find: "texto" })` para achar um elemento. O `snapshot` mostra só a área principal quando a página tem uma; `within: "body"` traz o resto | Verificado no LinkedIn |
| `rodar-js` | `return await page.evaluate(<o bloco, como texto>)`. O bloco roda no escopo da própria página: `window` aceita gravação, o que um bloco grava em `window` continua lá na chamada seguinte, e os elementos têm `click`. Por isso a extração da `navegacao.md` devolve `escopo: "gravavel"` e a ordenação clica sozinha. Bloco que começa com `await` roda do mesmo jeito | Verificado em páginas reais: a ordenação por Recentes e a extração da `navegacao.md` numa aba Publicações, e os blocos Perfil e Post da `navegacao-instagram.md` |
| `clicar` | `await page.getByRole(<papel>, { name: <texto> }).click()`, ou `await ref("e12").click()` com a referência de um `snapshot`. O clique sai com movimento de mouse de pessoa | Verificado na ferramenta; na ordenação o bloco clica sozinho e não pede esta intenção |
| `preencher` | `await page.getByLabel(<nome do campo>).fill(<texto>)`, ou `await ref("e12").fill(<texto>)` com a referência de um `snapshot`. Em caixa de texto editável (a do post, a do comentário, a da mensagem): `await ref("e12").click()` e depois `await page.keyboard.type(<linha>)`, com `await page.keyboard.press("Enter")` entre as linhas. Confira com `inputValue()` ou `innerText()` | Verificado numa página de teste em 2026-12-04: o campo e a caixa editável receberam o texto, com a quebra de linha. Nas redes: não medido |
| `anexar-arquivo` | `await page.locator('input[type=file]').setInputFiles([<caminho>, ...])`, na ordem pedida. O Browse só lê arquivo das pastas de `files.roots` (no Linux, `/tmp`): copie antes os arquivos pelo shell para a pasta que `files.dir` devolve | Verificado numa página de teste em 2026-12-04, no Linux: dois arquivos entraram no campo, na ordem. Nas redes, no Windows e no Mac: não medido |
| `rolar` | `await page.keyboard.press("End")`, ou `await page.mouse.wheel(0, 3000)`. Espere com `await page.waitForTimeout(2500)` antes de ler de novo | Verificado: o End levou a aba Publicações de 0 a 5.432 px, a roda a 10.966 px, e mais posts carregaram |
| `capturar-tela` | `const p = files.path("post-<id>.png"); await page.screenshot({ path: p }); return p`. O arquivo nasce numa pasta temporária do Browse, a única em que ele grava. Copie-o pelo shell para o destino que a skill pede | Verificado no Linux: a captura gravou um PNG na pasta temporária. No Windows e no Mac: inferido |
| `fechar-aba` | `tabs` com `action: "close"` e o `tab` (ou `tabs: [...]`, ou `group: "profills"` para todas) | Verificado |

Sem a ferramenta, toda linha acima vai para o item 1 de [Navegador pronto](#navegador-pronto). A exceção é a `capturar-tela`: captura que falhou vira `screenshot: null`, como manda a tabela de erros da `navegacao.md`.

Os contornos dos blocos JS da `navegacao.md` e da `navegacao-instagram.md` (o `_` a cada 4 dígitos no id, o espaço a cada 4 caracteres no código do post do Instagram, o texto em pedaços de 850) nasceram dos limites do Claude in Chrome. No Browse esses limites não existem: um id de 19 dígitos, um código de post e um texto de 6.000 caracteres voltaram inteiros. Os blocos continuam devolvendo do mesmo jeito. Tire os `_` e os espaços e junte os pedaços.

## Ler, agir, e a vez do comercial

O navegador é do comercial, com as contas dele. Ler é o trabalho de toda skill. Agir na conta (digitar em campo, enviar formulário, publicar, agendar, curtir, seguir, conectar, comentar, mandar mensagem) só acontece quando o comercial pede na conversa, pelas regras de `skills/navegador/references/agir.md`. Numa coleta ou numa leitura, os cliques são só os que as references pedem: a ordenação, "Exibir mais resultados", "carregar mais comentários".

No meio de uma coleta, de uma leitura ou de uma ação, diante de login pedido, captcha, verificação em duas etapas ou aviso de "atividade incomum", não tente resolver e não repita a página. Chame `await handoff("<o que ele precisa fazer, em uma frase>")`: aparece um cartão na página com o botão **Continuar**, e a chamada espera o clique dele. Diga no chat que a aba está esperando por ele. O resultado do `execute` avisa quando a página caiu numa verificação de robô.

O "teste real" da `instalacao.md` é a exceção: nele, o LinkedIn que cai na página de login é o resultado "LinkedIn deslogado". Leia a URL, feche a aba e devolva o resultado, sem `handoff`.

## Instalar

O roteiro para o comercial está em `skills/navegador/references/instalacao.md`. Os comandos são estes.

| Passo | Comando |
|---|---|
| Conferir | `browse --version` no terminal imprime a versão; `browse status` mostra o programa, os agentes registrados, a extensão e as abas |
| Instalar e registrar no harness | `npx -y @opencode/browse install -a <agente> --wait-seconds 540`, com `claude` no Claude Code e `codex` no Codex, rodado com tempo limite de 10 minutos na ferramenta de shell. Copia o programa para `~/.local/bin/browse` (no Windows, `%USERPROFILE%\.local\bin\browse.exe`), registra o servidor `browse` no harness, abre a página da extensão (ou a do pareamento, se ela já existe) no navegador padrão e espera a extensão conectar. Sem o `--wait-seconds` a espera é de 90 segundos, pouco para quem nunca instalou uma extensão. Enquanto o comando espera, você não consegue falar com o comercial: diga antes de rodar tudo o que ele vai fazer na página |
| O comando terminou sem conectar (`Not connected yet`) | Rode o mesmo comando de novo depois que o comercial disser que adicionou a extensão. Com a extensão no navegador, ele abre a página de pareamento e conecta sozinho |
| Sem o `npx` | No PowerShell do Windows: `irm https://opencode.ai/browse/install.ps1 \| iex`. No Linux e no Mac: `curl -fsSL https://opencode.ai/browse/install \| bash`. Depois, `browse install -a <agente>` |
| Registrar em mais um harness | `browse install -a codex`, ou `-a claude`, com o programa já instalado. Com a extensão já pareada ele termina na hora |
| Parear à mão | `browse pair` imprime um código de uso único (`XXXX-XXXX`, vale 10 minutos) e fica esperando: rode com tempo limite de 10 minutos. O comercial abre **Extensões**, **browse**, **Opções**, **Pair with a code**, digita o código em **Pairing code** e clica **Connect** |
| Ver os navegadores pareados | `browse pair --list` |
| Tirar | `browse uninstall`, e depois remover a extensão do navegador |

O `npx` vem com o Node, que o plugin já exige. O Browse se atualiza sozinho, e a extensão se atualiza pela Chrome Web Store.

Depois de instalar, o harness precisa reabrir para enxergar as ferramentas: fechar e abrir o Claude Code, ou fechar e abrir o app Codex Desktop. Avise antes que a conversa fecha, e diga a frase que ele repete na volta.

Evidência: os comandos, as pastas e o pareamento são do README do Browse, e a espera de 90 segundos e o `--wait-seconds` (de 1 a 3600) são do código dele (`install.rs`). Na máquina do dono, em 2026-12-01: `browse status`, `browse execute` e `browse tabs`; `browse install -a codex`, que registrou o servidor no Codex e achou o navegador já pareado; e o `npx -y @opencode/browse install -a claude` numa pasta pessoal vazia, que copiou o programa, gravou o servidor no `.claude.json` dela e imprimiu o link da extensão. Não foram rodados a espera até a extensão nova conectar, o `browse pair` e a instalação no Windows e no Mac.

### Se travar

| Sintoma | O que fazer |
|---|---|
| O harness diz que as ferramentas do Browse não existem, logo depois de instalar | Reabra o harness. As ferramentas entram quando a conversa começa |
| `status` com `paired-offline` | O navegador pareado está fechado. Peça para abrir e espere meio minuto |
| A extensão diz que não está pareada, ou que o programa a recusou | `browse install -a <agente>` de novo, ou `browse pair` e o código nas opções da extensão |
| O LinkedIn abre deslogado | A extensão está num navegador e o login em outro. Instale e pareie a extensão no navegador em que ele usa o LinkedIn |
| Windows mostra "Uma política de Controle de Aplicativos bloqueou este arquivo", ou o `npx` falha com `spawn UNKNOWN` | O Controle Inteligente de Aplicativos do Windows bloqueia o `browse.exe`, que ainda não é assinado (issue 317 do Browse). Nesse computador o Browse não roda. Não desligue a proteção por conta própria: avise quem cuida do computador |
| "The browser isn't answering" com o computador muito ocupado | Espere e repita. Se persistir, feche abas pesadas do navegador |
| O comercial clicou **Cancelar** na barra de depuração | As abas da sessão se soltaram. Chame `status` e abra uma aba nova |
| Um erro que este arquivo não cobre | `browse status` no terminal diz o que falta; o registro fica em `~/.local/state/browse/logs/relay.log` |
