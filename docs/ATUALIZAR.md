# Atualizar as skills da Profills para a versão 3

Este guia leva uma máquina que tem o plugin antigo (`profills-skills`, de antes de 30/11/2026) até o plugin novo (`profills`), atualiza a pasta de dados e confere o que sobrou do formato antigo. Ele serve também para uma máquina que nunca teve o plugin: nesse caso a Parte A instala tudo do zero.

Para usar, cole este pedido no assistente, no Claude Code ou no Codex Desktop:

```
Atualize as skills da Profills seguindo https://raw.githubusercontent.com/profillsbrasil/profills-skills/main/docs/ATUALIZAR.md
```

Numa máquina nova, o pedido é o mesmo com "Instale" no lugar de "Atualize".

O assistente faz o trabalho. Você responde às perguntas dele e, uma vez no meio, fecha e abre o programa.

## Para o assistente que está lendo

Você vai conduzir uma pessoa do comercial, que não é programadora. Siga estas regras até o fim do guia:

- Fale em português simples, um passo por vez, e diga o que vai fazer antes de fazer.
- Rode você os comandos. Só peça à pessoa o que só ela faz: fechar e abrir o programa, entrar numa conta, clicar em Permitir numa extensão.
- A pasta de dados é o trabalho dela. Nada dessa pasta se apaga neste guia, com uma exceção nomeada no passo B4, e mesmo essa você pergunta antes.
- Não troque de método. Se um comando falhar, veja [Se algo travar](#se-algo-travar). Não proponha scraper, API nem outro jeito de ler o LinkedIn ou o Instagram.
- O guia tem duas partes porque as skills novas só carregam depois que o programa reabre. Termine a Parte A, peça para reabrir e continue pela Parte B na conversa nova.
- No fim de cada parte, diga em uma frase o que foi feito e o que vem a seguir.

Dois fatos que evitam erro:

- O marketplace continua se chamando `profills-skills`. Só o plugin mudou de nome, para `profills`. O nome completo novo é `profills@profills-skills`.
- A skill antiga `profills-setup` não sabe fazer esta troca. Não a invoque para atualizar: siga os comandos da Parte A.

## O que mudou

O plugin mudou de nome e as skills passaram a se chamar pelo que fazem. A partir da versão 3.1, a pasta de dados fica em `Profills/profills-agente`, na pasta pessoal, e não mais em `Profills LinkedIn`: a `preparar` a muda de lugar com tudo dentro.

| Antes | Agora | O que faz |
|---|---|---|
| plugin `profills-skills` | plugin `profills` | O pacote com as skills |
| `profills-setup` | `preparar` | Instala, confere e atualiza tudo |
| `profills-voz` | `identidade` | Grava a sua identidade: quem você é, o que vende, para quem e o seu jeito de falar e de escrever post |
| `profills-radar` e `profills-garimpo` | `acompanhar` | A lista de empresas e a leitura dos posts delas, numa skill só |
| `profills-boletim` | `pautas` | O que os concorrentes fizeram e 3 pautas de post |
| `profills-post` | `criar-post` | Escreve as versões do post |
| `profills-navegador` | `navegador` | Deixa o navegador pronto |
| não existia | `profills` | Porta de entrada: você diz o que quer e ela chama as outras na ordem |
| não existia | `prospectar` | Mostra quem comentou nos seus posts e nos dos concorrentes |

```mermaid
flowchart LR
  subgraph Antes["Antes: plugin profills-skills"]
    setup["profills-setup"]
    vozA["profills-voz"]
    radar["profills-radar"]
    garimpo["profills-garimpo"]
    boletim["profills-boletim"]
    post["profills-post"]
    navA["profills-navegador"]
  end
  subgraph Agora["Agora: plugin profills"]
    porta["profills (porta de entrada)"]
    preparar["preparar"]
    identidade["identidade"]
    acompanhar["acompanhar"]
    pautas["pautas"]
    criar["criar-post"]
    nav["navegador"]
    prospectar["prospectar"]
  end
  setup --> preparar
  vozA --> identidade
  radar --> acompanhar
  garimpo --> acompanhar
  boletim --> pautas
  post --> criar
  navA --> nav
  novo1(["novo"]) -.-> porta
  novo2(["novo"]) -.-> prospectar
```

Além dos nomes:

- **Instagram.** A lista de empresas guarda o Instagram de cada uma, a coleta lê as duas redes e o post sai para o LinkedIn, para o Instagram ou para os dois. Os números de cada rede nunca se somam.
- **Página de variações.** As versões do post abrem numa página no navegador, do jeito que aparecem no feed, com um botão Copiar em cada uma. Você diz a letra no chat. O "picker" antigo, que abria um programinha local, saiu.
- **Post sem tamanho mínimo.** Só contam o limite da rede e o trecho que aparece antes do "ver mais".
- **Prospecção.** A `prospectar` lê quem comentou e abre um relatório local com o link do perfil, o interesse de cada pessoa e uma sugestão de abertura. A mensagem você manda, ou pede e o assistente manda a que você aprovar.
- **Publicar e agendar.** A partir da versão 3.2, o assistente publica ou agenda o post pronto quando você pede, e também curte, comenta, segue, conecta e manda mensagem a pedido seu. Antes ele só lia as duas redes.
- **Claude Code e Codex Desktop.** O mesmo plugin funciona nos dois.
- **Navegador pelo Browse.** A partir da versão 3.0, quem abre e lê as páginas é o [Browse](https://opencode.ai/product/browse), do opencode, nos dois assistentes: um programa pequeno no computador e a extensão [opencode browse](https://chromewebstore.google.com/detail/opencode-browse/mfnicocicmmlkpjnaffgihfjhdgjkdjg) no navegador. Ele substitui a extensão Claude (Claude in Chrome) e a extensão ChatGPT, não pede conta e só fala com o navegador deste computador, então a página não abre mais "no outro PC".
- **Pasta de dados na versão 5.** A `preparar` converte a pasta antiga e guarda uma cópia antes.
- **Pasta de dados num lugar novo.** A partir da versão 3.1, ela fica em `Profills/profills-agente`, na pasta pessoal (`C:\Users\NOME\Profills\profills-agente` no Windows). A pasta `Profills` é a mesma em todo computador da Profills e guarda, ao lado, a pasta de outros produtos, como a `profills-secretaria`. A `preparar` leva a `Profills LinkedIn` para lá inteira, sem copiar nem juntar nada.
- **Node 22.13 ou mais novo.** As contas das skills passaram a usar um banco local, que precisa dessa versão.

## Como funciona agora

Você pede em palavras. Quando o pedido já diz o que quer ("gera um post sobre troca de bico"), a skill dona responde direto. Quando é vago ou passa por várias ("o que eu faço hoje?"), a porta `profills` escolhe um roteiro e chama as skills na ordem.

```mermaid
flowchart TD
  pedido(["Você pede em palavras"]) --> claro{"O pedido já diz<br/>qual é o trabalho?"}
  claro -- "sim" --> dona["A skill dona responde direto"]
  claro -- "não, ou passa por várias" --> porta["profills<br/>escolhe um roteiro"]

  porta --> r1["Rotina da semana"]
  porta --> r2["Criar post"]
  porta --> r3["Pautas"]
  porta --> r4["Acompanhar"]
  porta --> r5["Prospectar"]
  porta --> r6["Preparar"]

  r1 --> pautas
  subgraph semana["A rotina da semana, na ordem"]
    acompanhar["acompanhar<br/>lista de empresas e coleta<br/>LinkedIn e Instagram"] --> pautas["pautas<br/>boletim com 3 pautas"]
    pautas --> criar["criar-post<br/>3 a 5 versões na sua voz"]
  end
  pautas -. "pede a coleta quando falta" .-> acompanhar
  identidade["identidade<br/>quem você é, o que vende e como fala"] --> criar
  acompanhar --> prospectar["prospectar<br/>quem comentou"]

  nav["navegador<br/>Browse no seu navegador logado"] --> acompanhar
  nav --> prospectar

  criar --> pagina[["Página de variações<br/>você copia, ou pede e ele publica ou agenda"]]
  prospectar --> relatorio[["Relatório local<br/>você aborda pela própria rede"]]
```

Tudo o que as skills produzem fica na pasta de dados, e cada skill lê o que a anterior gravou:

```mermaid
flowchart LR
  acompanhar["acompanhar"] --> refs["refs/<br/>lista e fichas das empresas"]
  acompanhar --> raw["catalog/raw/rede/conta/data/<br/>posts coletados"]
  acompanhar --> perfil["catalog/<br/>perfil de cada empresa"]
  raw --> banco[("indice.db<br/>banco local, refeito das coletas")]
  banco --> pautas["pautas"]
  pautas --> boletins["boletins/<br/>novidades e pautas"]
  identidade["identidade"] --> vozmd["voz.md"]
  boletins --> criar["criar-post"]
  vozmd --> criar
  perfil --> criar
  criar --> drafts["drafts/<br/>rascunhos e página de variações"]
  banco --> prospectar["prospectar"]
  prospectar --> prosp["prospeccao/<br/>relatórios, só nesta máquina"]
```

Para ver cada passo com a tela que ele abre, peça ao assistente, com o plugin novo instalado: "me mostra como as skills funcionam". Ele abre no navegador um tutorial em cartões, com a frase pronta para cada pedido e um exemplo da tela.

### Um exemplo de semana

| Você diz | O que acontece |
|---|---|
| "minha rotina de conteúdo da semana" | A `profills` avisa o que vem, a `pautas` pede a coleta à `acompanhar`, o navegador abre as páginas das empresas e o boletim sai com 3 pautas. |
| "a 2" | A `criar-post` escreve de 3 a 5 versões da pauta 2 e abre a página de variações. |
| "gostei da B, mas encurta o final" | Ela ajusta só esse trecho e mostra de novo. |
| "quem comentou no post da Alfa?" | A `prospectar` confirma os posts, lê os comentários e abre o relatório. |

No Claude Code você também chama uma skill com `/` (`/pautas`); no Codex, com `$` (`$pautas`).

## Passo a passo

```mermaid
flowchart TD
  inicio(["Colar o pedido no assistente"]) --> a1["A1. Descobrir o assistente<br/>e o que está instalado"]
  a1 --> a2{"O que a lista<br/>de plugins mostra?"}
  a2 -- "profills-skills@profills-skills" --> a3["A3. Trocar:<br/>tirar o antigo, instalar o novo"]
  a2 -- "nada da Profills" --> a3b["A3. Instalar o novo"]
  a2 -- "profills@profills-skills" --> a3c["A3. Só atualizar"]
  a3 --> a4["A4. Conferir o Node 22.13"]
  a3b --> a4
  a3c --> a4
  a4 --> a5["A5. Instalar o Browse<br/>programa, extensão e pareamento"]
  a5 --> reabrir(["Fechar e abrir o programa<br/>e colar o pedido da Parte B"])
  reabrir --> b1["B1. preparar: a tabela<br/>do que tem e do que falta"]
  b1 --> b2["B2. Atualizar a pasta de dados<br/>com cópia de segurança"]
  b2 --> b3["B3. Testar o navegador"]
  b3 --> b4["B4. Revisar a pasta<br/>contra o padrão novo"]
  b4 --> b5["B5. Teste final"]
  b5 --> fim(["Pronto"])
```

### Parte A: trocar o plugin

#### A1. Descubra o assistente e o que está instalado

Você está no Claude Code se tem a ferramenta de shell do Claude Code; no Codex Desktop, se roda na aba Codex do app ChatGPT. Rode o comando do seu:

| Assistente | Comando |
|---|---|
| Claude Code | `claude plugin list` |
| Codex Desktop | `codex plugin list` |

Procure as linhas com `profills`. Ignore a linha `crm-profills`: é outro plugin e não muda aqui.

Se a pessoa usa os dois assistentes, faça a Parte A nos dois.

#### A2. Decida o caso

| A lista mostra | Caso | Vá para |
|---|---|---|
| `profills-skills@profills-skills` | Instalação antiga | A3, "Trocar" |
| Nenhuma linha da Profills além do CRM | Nunca instalou | A3, "Instalar" |
| `profills@profills-skills` | Já está no nome novo | A3, "Atualizar" |

Diga à pessoa, em uma frase, qual é o caso dela e o que você vai fazer.

#### A3. Rode os comandos do caso

No Windows os comandos rodam no PowerShell e precisam do [Git for Windows](https://git-scm.com/downloads/win). Use sempre a URL completa do repositório, como está abaixo.

**Trocar a instalação antiga, no Claude Code:**

```
claude plugin uninstall profills-skills@profills-skills
claude plugin marketplace update profills-skills
claude plugin install profills@profills-skills
```

**Trocar a instalação antiga, no Codex Desktop:**

```
codex plugin remove profills-skills@profills-skills
codex plugin marketplace upgrade
codex plugin add profills@profills-skills
```

**Instalar numa máquina que nunca teve, no Claude Code:**

```
claude plugin marketplace add https://github.com/profillsbrasil/profills-skills
claude plugin install profills@profills-skills
```

**Instalar numa máquina que nunca teve, no Codex Desktop:**

```
codex plugin marketplace add https://github.com/profillsbrasil/profills-skills
codex plugin add profills@profills-skills
```

**Atualizar quem já está no nome novo, no Claude Code:**

```
claude plugin marketplace update profills-skills
claude plugin update profills@profills-skills
```

**Atualizar quem já está no nome novo, no Codex Desktop:**

```
codex plugin marketplace upgrade
codex plugin remove profills@profills-skills
codex plugin add profills@profills-skills
```

Rode de novo o comando do A1. A troca terminou quando a lista mostra `profills@profills-skills` e não mostra mais `profills-skills@profills-skills`.

Se o `uninstall` ou o `remove` responder que o plugin não existe, ele já saiu: siga para o comando seguinte. Se o `install` ou o `add` responder que não acha `profills`, o marketplace ainda está na versão antiga: veja [Se algo travar](#se-algo-travar).

#### A4. Confira o Node

```
node --version
```

As skills precisam da 22.13 ou mais nova. Com versão menor, ou sem Node, instale você a versão LTS. No Windows: `winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements`, avisando antes que o Windows vai pedir permissão numa janela e que a pessoa clica **Sim**. No Mac com Homebrew: `brew install node`. Se o comando não existir ou falhar, a pessoa baixa a LTS de [nodejs.org](https://nodejs.org) e instala com as opções padrão. Depois de instalar, a sua sessão de shell continua sem enxergar o Node até o programa reabrir: nos passos seguintes chame o `npx` pelo caminho inteiro (no Windows, `& "C:\Program Files\nodejs\npx.cmd"` no PowerShell). Se a pessoa preferir deixar para depois, avise que a Parte B instala isso antes de qualquer outra coisa.

#### A5. Instale o Browse

O Browse é o que deixa as skills abrirem e lerem páginas no navegador da pessoa. Instale agora, antes de reabrir, para o programa reabrir já com ele. Precisa do Node do passo A4.

1. Confira se já existe: `browse --version`. Se imprime uma versão, rode `browse status` e pule para o item 4 quando a linha da extensão diz conectada.
2. Instale e registre no assistente em uso:

   ```
   npx -y @opencode/browse install -a claude --wait-seconds 540
   ```

   No Codex, troque `claude` por `codex`. Rode com tempo limite de 10 minutos na ferramenta de shell. O comando copia o programa para a pasta pessoal, registra o servidor `browse` no assistente, abre no navegador padrão a página da extensão e espera até 9 minutos ela conectar. Enquanto ele espera você não consegue falar com a pessoa, então diga antes de rodar, numa mensagem só, o que ela vai fazer: "vai abrir uma página da Chrome Web Store; clique no botão azul **Usar no Chrome** e depois em **Adicionar extensão**. Não precisa me avisar".
3. A pessoa adiciona a extensão [opencode browse](https://chromewebstore.google.com/detail/opencode-browse/mfnicocicmmlkpjnaffgihfjhdgjkdjg) no navegador em que o LinkedIn e o Instagram dela estão logados (Chrome, Edge, Brave, Arc, Opera ou Vivaldi). Se a página abriu em outro navegador, ela copia o link e abre no certo. Com a extensão adicionada, o comando conecta sozinho e termina. Se ele terminou antes (`Not connected yet`), rode o mesmo comando de novo. Se ainda assim não conectar, rode `browse pair`, que imprime um código de uso único e espera até 10 minutos: a pessoa abre as opções da extensão, clica em **Pair with a code**, digita o código e clica **Connect**.
4. Confira com `browse status`: a extensão aparece conectada.

Avise a pessoa de duas coisas: as páginas abrem em segundo plano, num grupo de abas recolhido, e o navegador mostra no alto uma barra dizendo que o "browse" começou a depurar o navegador. A barra é esperada, e **Cancelar** nela desliga a leitura.

Se o Windows bloquear o programa ("Uma política de Controle de Aplicativos bloqueou este arquivo"), o Browse não roda nesse computador. Não desligue a proteção: siga a atualização sem o navegador e avise quem cuida do computador. A identidade e os posts funcionam sem ele; a coleta e a prospecção, não.

A extensão Claude (Claude in Chrome) e a extensão ChatGPT não são mais usadas pelas skills. Podem ficar instaladas.

#### A6. Peça para reabrir

As skills novas só aparecem numa conversa nova. Diga à pessoa:

> Troquei o pacote das skills da Profills pelo novo e instalei o Browse. Agora feche o programa, abra de novo na sua pasta pessoal, e não dentro da pasta `Profills LinkedIn`, e cole este pedido:
>
> `Continue a atualização da Profills pela Parte B de https://raw.githubusercontent.com/profillsbrasil/profills-skills/main/docs/ATUALIZAR.md`

A Parte A termina aqui. Não tente invocar as skills novas nesta conversa.

### Parte B: atualizar e revisar a pasta de dados

#### B1. Confirme que as skills novas carregaram

Você tem de enxergar as skills `preparar`, `acompanhar`, `pautas`, `criar-post`, `identidade`, `navegador`, `prospectar` e `profills`. Se enxerga `profills-setup` ou `profills-post`, a troca não aconteceu: volte à Parte A. Se não enxerga nenhuma das duas listas, o programa não foi reaberto.

Invoque a skill `preparar` com o pedido "atualizar". Ela mostra uma tabela de nove linhas com o que a máquina tem e o que falta.

#### B2. Atualize a pasta de dados

A pasta de dados fica em `profills-agente`, dentro da pasta `Profills` da pasta pessoal da pessoa (`~/Profills/profills-agente/`, ou `C:\Users\NOME\Profills\profills-agente` no Windows). Até a versão 3.0 ela ficava em `Profills LinkedIn`, direto na pasta pessoal (`~/Profills LinkedIn/`, ou `C:\Users\NOME\Profills LinkedIn`). A `preparar` acha as duas.

Siga a `preparar` até o fim. Na pasta antiga ela faz, nesta ordem:

1. Muda a pasta de lugar, de `Profills LinkedIn` para `Profills/profills-agente`, inteira e de uma vez, e diz à pessoa onde ela ficou. Se as duas já existem, ela não junta nada: segue com a nova e avisa que a antiga continua lá. Se o assistente está aberto dentro da pasta antiga, ela pede para fechar e abrir de novo na pasta pessoal. No Windows, se um programa está com um arquivo da pasta aberto, ela pede para fechá-lo e tenta de novo. Enquanto não muda, a pasta continua inteira no lugar antigo.
2. Simula a atualização e lista o que vai mudar, sem mudar nada.
3. Explica à pessoa o que vai mudar, antes de aplicar.
4. Guarda uma cópia do que vai reescrever em `profills-agente/.backup/<data de hoje>/`.
5. Aplica. O que muda numa pasta antiga:

   | Mudança | O que é |
   |---|---|
   | As coletas vão para uma pasta por rede | `catalog/raw/<empresa>/` vira `catalog/raw/linkedin/<empresa>/`. Nenhum arquivo muda por dentro. |
   | A lista de empresas ganha o campo do Instagram | Vazio por enquanto. A linha também deixa de guardar a data do último catálogo, que agora sai das coletas. |
   | Cada coleta antiga ganha a marca de terminada | Para o boletim não confundi-la com uma coleta que parou no meio. |
   | As instruções da pasta passam para o `AGENTS.md` | O Claude e o Codex leem o mesmo arquivo. As notas da equipe vão junto, sem mudar uma letra. O `CLAUDE.md` fica só com a linha `@AGENTS.md`. |
   | A pasta fica marcada como versão 5 | No arquivo `.profills.json`. |

6. Confere a lista de empresas e refaz o resumo da pasta.

Se a `preparar` parar com um problema numa linha da lista (uma empresa com o setor e o país grudados, um colchete a mais no nome), ela não grava nada e pergunta à pessoa o dado certo daquela empresa. Responda, e ela tenta de novo.

Pronto quando a linha "Versão da pasta" da tabela está ✅.

#### B3. Teste o navegador

A `preparar` chama a `navegador`, que confere o Browse, abre o LinkedIn numa aba em segundo plano, lê o título e fecha. A linha "Navegador (Browse)" só fica ✅ com o teste passando.

Se as ferramentas do Browse não aparecem nesta conversa, o passo A5 não foi feito ou o programa não foi reaberto depois dele. A `navegador` conduz a instalação e pede para reabrir mais uma vez. Se o LinkedIn abriu deslogado, a extensão está num navegador e o login em outro: instale e pareie a extensão no navegador certo.

#### B4. Revise a pasta contra o padrão novo

A atualização do B2 converte o formato. Esta revisão cuida do que ela não converte sozinha: dado que falta, sobra do que saiu e texto que ainda cita o nome antigo. Confira cada linha, na ordem, e conserte pela skill indicada. Não edite à mão um arquivo que tem skill dona.

| # | O que conferir | Como ver | Se estiver fora do padrão |
|---|---|---|---|
| 1 | A pasta está na versão 5 | `.profills.json` traz `"versao_dados": 5` | Volte ao B2. |
| 2 | A lista de empresas está legível | A `preparar` rodou a conferência da lista e ela voltou sem problema | Peça à `acompanhar` para corrigir a empresa apontada. |
| 3 | Cada empresa tem o Instagram, quando ela tem um | Em `refs/INDEX.md`, o campo `instagram` de cada linha; `—` quer dizer vazio | Peça à `acompanhar`: "atualiza os dados da <empresa>", uma por vez, ou "importa minha planilha de concorrentes" se a planilha tem a aba de canais. Sem isso, a coleta só lê o LinkedIn dessa empresa. |
| 4 | As coletas estão na pasta da rede | Existe `catalog/raw/linkedin/` e não sobra pasta de empresa direto em `catalog/raw/` | Rode a `preparar` de novo: ela termina o que faltou. |
| 5 | A identidade existe e está completa | `voz.md`, o arquivo da identidade, tem a linha `Quem escreve os posts:` e as seções `Palavras banidas`, `Termos permitidos` e `Isso não sou eu` | Peça à `identidade`: "atualiza a minha identidade". Sem `voz.md`, peça "cria a minha identidade". |
| 6 | Os perfis das empresas são do modelo novo | `catalog/<empresa>.md` tem um bloco de números por rede | Não corrija à mão. A próxima coleta da empresa regrava o perfil. |
| 7 | Sobrou a pasta do picker | Existe `.picker/` na pasta de dados | É resto do comparador antigo e nada mais a lê. Pergunte e, com o sim, apague só essa pasta. |
| 8 | Os rascunhos antigos | Arquivos em `drafts/` sem a linha `Rede:` | Nada a fazer: rascunho sem rede vale como LinkedIn. |
| 9 | As notas da equipe citam nome antigo | No fim do `AGENTS.md`, em "Notas da equipe", procure `profills-` | Nota não se apaga nem se reescreve. Acrescente uma linha nova: `- <data>: as skills mudaram de nome: setup virou preparar, radar e garimpo viraram acompanhar, boletim virou pautas, post virou criar-post, voz virou identidade.` |
| 10 | Atalho ou anotação da pessoa com o comando antigo | Pergunte se ela guarda em algum lugar `/profills-post`, `/profills-setup`, `/voz` e parecidos | Diga os nomes novos: `/criar-post`, `/preparar`, `/pautas`, `/acompanhar`, `/identidade`. O `/profills-voz` e o `/voz` viraram `/identidade`. |
| 11 | A seleção da rodada é antiga | `selection.md` existe e as linhas não dizem a rede | Nada a apagar. A próxima rodada da `pautas` ou da `acompanhar` monta uma nova. |
| 12 | A pasta é um repositório git | Existe `.git` na pasta de dados | O `.gitignore` tem de listar `indice.db` e `prospeccao/`. A `preparar` já escreve os dois; se faltar, rode-a de novo. Os relatórios de prospecção trazem dados de pessoas e nunca entram no git. |
| 13 | O revisor de texto está em dia | A linha `humanize-pt-br` da tabela da `preparar` | A `preparar` atualiza. |

Conte à pessoa só o que mudou e o que ficou para ela decidir, sem ler a tabela em voz alta.

#### B5. Teste final

Peça à pessoa para dizer "o que eu faço hoje?". A porta `profills` tem de responder dizendo o roteiro que escolheu. Se a lista de empresas está vazia, ela oferece começar por ela; se há empresas, oferece a rotina da semana. A pessoa não precisa seguir agora: o teste é a porta responder.

Se a `preparar` ainda não abriu o tutorial das skills, abra você: é o arquivo `assets/como-funciona.html` da skill `profills`, na seção `#novidades`, que mostra o que mudou e a frase pronta para cada pedido. Não o leia em voz alta: deixe a pessoa olhar e pergunte se ficou alguma dúvida.

Feche dizendo três coisas: que as skills estão na versão nova, onde ficou a pasta de dados e a cópia do que mudou nela (`profills-agente/.backup/<data>/`), e qual é o próximo passo que você recomenda, um só. Diga também que daqui em diante ela abre o assistente na pasta nova.

## Se algo travar

| Sintoma | Causa | O que fazer |
|---|---|---|
| `install` ou `add` não acha o plugin `profills` | O marketplace da máquina ainda está na versão antiga | No Claude Code, `claude plugin marketplace update profills-skills`. No Codex, `codex plugin marketplace upgrade`. Se continuar, remova e adicione o marketplace: `claude plugin marketplace remove profills-skills` e depois o `marketplace add` com a URL completa (no Codex, os mesmos subcomandos com `codex`). |
| `marketplace add` falha com `git` não encontrado | Git ausente, comum no Windows | Rode `winget install -e --id Git.Git --accept-source-agreements --accept-package-agreements` (a pessoa clica **Sim** na janela de permissão). Sem `winget`, ela instala o [Git for Windows](https://git-scm.com/downloads/win). Depois, abra um terminal novo e repita. |
| `marketplace add` falha com `Permission denied (publickey)` | Foi usada a forma curta `profillsbrasil/profills-skills` | Repita com a URL completa, começando por `https://`. |
| O comando `codex` não existe no terminal | O app não instalou o comando | Instale o plugin pelo próprio app, em Plugins. |
| Depois de reabrir, as skills ainda são as antigas | A troca não terminou, ou só um dos dois assistentes foi trocado | Rode o comando do A1 no assistente em uso e refaça o A3. |
| As skills aparecem duas vezes | O plugin antigo e o novo estão instalados juntos | Tire o antigo: `claude plugin uninstall profills-skills@profills-skills` ou `codex plugin remove profills-skills@profills-skills`. |
| A `preparar` diz que o Node é antigo | Versão abaixo da 22.13 | Instale a LTS de [nodejs.org](https://nodejs.org) por cima e abra um terminal novo. |
| A pasta de dados não muda de lugar | O assistente está aberto dentro da `Profills LinkedIn`, ou, no Windows, um programa está com um arquivo dela aberto | Feche o assistente e abra de novo na pasta pessoal, ou feche o programa (planilha, documento, janela do Explorador, outro terminal nessa pasta), e rode a `preparar` de novo. A pasta fica inteira no lugar antigo até mudar. |
| A atualização da pasta parou no meio | Arquivo aberto em outro programa, disco cheio ou falta de permissão | Feche o programa que segura o arquivo e rode a `preparar` de novo. Ela termina o que faltou e não repete o que já fez. |
| A `preparar` aponta uma linha da lista que não consegue converter | A linha antiga está ambígua | Responda o setor, o país ou o endereço certo daquela empresa. Nada é gravado até a linha fechar. |
| O Browse está instalado, mas o teste não lê a página | Extensão em outro navegador, desligada ou sem pareamento, navegador fechado, ou o LinkedIn deslogado nele | Rode `browse status` e siga a `navegador`: ela diz qual é e conduz. |
| As ferramentas do Browse não aparecem na conversa | O programa foi instalado depois que a conversa começou | Feche e abra o assistente. |
| O Windows bloqueia o `browse.exe` | Controle Inteligente de Aplicativos: o programa ainda não é assinado | O Browse não roda nesse computador. Não desligue a proteção; avise quem cuida do computador. |

## Como desfazer

A atualização da pasta guarda em `profills-agente/.backup/<data>/` uma cópia de cada arquivo que reescreveu e um registro das pastas que moveu (`movidos.jsonl`). Para voltar uma pasta ao que era, peça ao assistente: "desfaz a atualização da pasta de dados usando a cópia de `.backup`". Ele devolve as pastas movidas, da última para a primeira, e restaura os arquivos copiados.

Voltar o plugin para o nome antigo não é possível: a versão antiga saiu do marketplace.

Para tirar o Browse: `browse uninstall` no terminal, e depois remover a extensão opencode browse do navegador.

## O que este guia não verificou

A sequência de troca da instalação antiga vem da documentação dos comandos e não foi rodada numa máquina com o plugin antigo instalado. Se um comando responder diferente do descrito, a tabela [Se algo travar](#se-algo-travar) cobre os casos conhecidos; o que não estiver nela, avise quem mantém o repositório.

Do Browse, foram rodados numa máquina Linux o programa, a leitura do LinkedIn e do Instagram pelo Claude Code, uma página de teste pelo Codex CLI e o `npx -y @opencode/browse install` numa pasta pessoal vazia, até o ponto em que ele pede a extensão. Não foram rodados a espera até uma extensão recém-adicionada conectar, a instalação no Windows e no Mac e o Browse dentro do app Codex Desktop.

A mudança da pasta de dados para `Profills/profills-agente` foi rodada só no Linux, pelos testes do `mover-pasta.js`. No Windows não foi rodada: a falha com um arquivo aberto em outro programa, ou com o assistente aberto dentro da pasta antiga, vem do comportamento conhecido do Windows, não de um teste.
