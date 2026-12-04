# profills-skills

Marketplace com dois plugins da Profills para o time comercial. Cada plugin se instala sozinho, então instale só o que você usa.

| Plugin | Para quem | O que faz |
|---|---|---|
| `profills` | Quem posta no LinkedIn da Profills | Acompanha o que as empresas de referência postam no LinkedIn e no Instagram e gera rascunhos de post, no Claude Code ou no Codex Desktop. |
| `crm-profills` | Vendedor com conta ativa no CRM | Liga o CRM ao Claude Code ou ao Codex, com as permissões da sua tela. |

## Conteúdo do LinkedIn e do Instagram (`profills`)

O plugin acompanha o que os concorrentes e as empresas de referência postam no LinkedIn e no Instagram e transforma isso em rascunhos de post em português, no seu jeito de falar. Você conversa com o assistente em português, e ele conduz cada passo sem você escrever código. O plugin funciona do mesmo jeito em dois assistentes: o **Claude Code** e o **Codex Desktop** (o app do ChatGPT, na aba Codex). Use o que a sua conta tem.

### Pré-requisitos

- Um dos dois assistentes, instalado e com login feito:
  - o [Claude Code](https://claude.com/claude-code), com conta Claude de plano pago (Pro, Max, Team ou Enterprise);
  - ou o app **ChatGPT desktop**, com a aba Codex.
- O [**Browse**](https://opencode.ai/product/browse), do opencode, que deixa o assistente abrir e ler páginas no seu navegador, com o seu login, sem você passar senha. São duas peças: um programa pequeno no computador, que a `preparar` instala, e a extensão [**opencode browse**](https://chromewebstore.google.com/detail/opencode-browse/mfnicocicmmlkpjnaffgihfjhdgjkdjg) no **mesmo navegador em que o seu LinkedIn e o seu Instagram estão logados** (Chrome, Edge, Brave, Arc, Opera ou Vivaldi). O Browse é o mesmo no Claude Code e no Codex Desktop, não pede conta e só fala com o navegador deste computador.
- O [Node.js](https://nodejs.org) 22.13 ou mais novo. A versão LTS do site serve.

Você não precisa instalar nada disso à mão: o pedido da seção [Instalar](#instalar) cuida de tudo, menos do assistente em si. Se o plugin já está instalado, rode a `preparar`. Ela confere cada item, guia a instalação do que falta, inclusive a do Browse, e testa o navegador abrindo o LinkedIn e lendo o título da página. O navegador só fica ✅ quando esse teste passa. Depois de instalar o Browse é preciso fechar e abrir o assistente uma vez.

Enquanto o assistente lê páginas, o navegador mostra no alto uma barra dizendo que o "browse" começou a depurar o navegador. Ela é esperada. As páginas abrem em segundo plano, num grupo de abas recolhido, e você pode continuar usando o navegador.

### Instalar

O jeito mais fácil: abra o seu assistente (o Claude Code ou o app com a aba Codex) e cole este pedido.

```
Instale as skills da Profills seguindo https://raw.githubusercontent.com/profillsbrasil/profills-skills/main/docs/ATUALIZAR.md
```

Ele instala o plugin, confere o Node, instala o Browse e abre a página da extensão para você clicar em **Usar no Chrome**. Depois pede para você fechar e abrir o programa uma vez e colar um segundo pedido, que ele mesmo te dá. O que faltar no computador (Git, Node), ele instala ou te mostra onde clicar.

Se preferir fazer à mão, abra o terminal: no Windows, o **PowerShell**; no Linux ou no Mac, o terminal normal. No Windows, instale antes o [Git for Windows](https://git-scm.com/downloads/win), que os comandos usam para baixar as skills.

No **Claude Code**:

```
claude plugin marketplace add https://github.com/profillsbrasil/profills-skills
claude plugin install profills@profills-skills
```

Depois, dentro do Claude Code, digite `/preparar`.

No **Codex Desktop**, com o comando `codex` no terminal:

```
codex plugin marketplace add https://github.com/profillsbrasil/profills-skills
codex plugin add profills@profills-skills
```

Feche e abra o app. Numa conversa da aba Codex, digite `$preparar` ou peça "configura as skills da Profills". Se o comando `codex` não existir no seu terminal, instale pelo próprio app, em **Plugins**.

A `preparar` confere o que falta, instala a `humanize-pt-br`, cria a pasta de dados `Profills/profills-agente` na sua pasta pessoal, testa o navegador e diz o próximo passo.

### As skills

| Skill | O que faz para você |
|---|---|
| `profills` | É a porta de entrada. Quando você não sabe qual skill pedir ("o que eu faço hoje?", "minha rotina da semana", "quero começar a postar"), ela escolhe o roteiro e chama as outras na ordem certa. |
| `preparar` | Instala e confere tudo, cria a pasta de dados e atualiza a pasta quando as skills mudam. |
| `identidade` | Conversa com você uns 10 minutos e grava a sua identidade: quem você é, o que vende, para quem e o seu jeito de falar e de escrever post. Todo post sai dela. |
| `acompanhar` | Guarda a lista de empresas que você acompanha e importa a sua planilha de concorrentes. Em cada rodada, escolhe as empresas e as redes pela prioridade, dentro de um limite de páginas que protege a sua conta: 12 empresas só com LinkedIn, menos quando elas têm Instagram. Depois lê no seu navegador os posts recentes de cada empresa da rodada, no LinkedIn e no Instagram, e mostra os números de cada rede separados. Post em outro idioma ganha um resumo em português. |
| `navegador` | Deixa o seu navegador pronto, pelo Browse, antes de abrir qualquer página, e guia a instalação do Browse quando ele falta. |
| `pautas` | Responde "o que os concorrentes fizeram?": o que cada empresa postou de novo, quem ficou sem leitura e por quê, e 3 pautas de post. |
| `prospectar` | Responde "quem comentou?". Lê os comentários dos seus posts e dos posts dos concorrentes que você acompanha, no LinkedIn e no Instagram, e abre no seu navegador um relatório para você copiar, com cada pessoa, o link do perfil, o quanto ela parece interessada e uma sugestão de como puxar conversa. A abordagem é pela própria rede: você manda, ou pede e o assistente manda a mensagem que você aprovar, uma pessoa por vez. O relatório fica só no seu computador, sem o texto dos comentários, e quem pedir para não ser contatado sai da lista para sempre. |
| `criar-post` | Escreve de 3 a 5 versões de post na sua voz, para o LinkedIn, para o Instagram ou para os dois, e abre no seu navegador uma página com cada versão do jeito que ela aparece no feed. Você copia a que quiser e diz a letra no chat. Com o post pronto, pode pedir "publica" ou "agenda para segunda às 8h", e o assistente faz no seu navegador. Post curto vale: só o limite da rede conta. |

### Como as skills se encaixam

Você pede em palavras. Pedido que já diz o trabalho ("gera um post sobre X") vai direto para a skill dona. Pedido vago ou que passa por várias ("o que eu faço hoje?") vai para a porta `profills`, que escolhe um roteiro e chama as outras na ordem.

```mermaid
flowchart TD
  pedido(["Você pede em palavras"]) --> claro{"O pedido já diz<br/>qual é o trabalho?"}
  claro -- "sim" --> dona["A skill dona responde direto"]
  claro -- "não, ou passa por várias" --> porta["profills<br/>escolhe um roteiro"]
  porta --> pautas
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

Para ver cada passo com a tela que ele abre, peça "me mostra como as skills funcionam". A `profills` abre no seu navegador um tutorial em cartões: um por coisa que você pode querer fazer, com a frase pronta para copiar, o que acontece e um exemplo da tela. A `preparar` abre esse mesmo tutorial ao terminar a primeira instalação e depois de cada atualização.

O [guia de atualização](docs/ATUALIZAR.md#como-funciona-agora) traz também o mapa da pasta de dados e um exemplo de semana.

### O caminho comum

No Claude Code você chama uma skill com `/` (`/identidade`); no Codex, com `$` (`$identidade`). Nos dois dá para pedir em palavras. Na dúvida, chame a `profills` e diga o que quer.

1. Instale e rode a `preparar`, como em [Instalar](#instalar).
2. Grave a sua identidade com a skill `identidade` antes do primeiro post. Sem ela, a `criar-post` não escreve, porque o texto sairia com a cara de outra empresa.
3. Pergunte "o que os concorrentes fizeram?". A `pautas` monta a rodada, pede a coleta à `acompanhar` quando falta e grava o boletim com as pautas. Se a rodada anterior ficou pela metade, ela oferece coletar só as empresas que faltam, sem abrir de novo as páginas já lidas.
4. Peça "gera um post da pauta 2", com o número da pauta que você quiser. A `criar-post` pega essa pauta no boletim mais novo e escreve as versões.

Os passos 3 e 4 juntos são a rotina da semana. Peça "minha rotina de conteúdo da semana" à `profills`, e ela faz os dois em sequência.

Para achar com quem conversar, peça "quem comentou no meu último post?" ou "quem comentou nos posts da Alfa?". A `prospectar` confirma os posts com você, lê os comentários no seu navegador e abre o relatório. Telefone que apareça num perfil não é para WhatsApp frio: a abordagem é pela própria rede, uma pessoa por vez.

### Abra o assistente dentro da pasta de dados

A pasta `profills-agente`, dentro da pasta `Profills` da sua pasta pessoal (`C:\Users\NOME\Profills\profills-agente` no Windows), guarda a lista de empresas, as coletas, os boletins, os rascunhos, a sua identidade e os relatórios de prospecção, que ficam só no seu computador. A pasta `Profills` é a mesma em todo computador da Profills e pode guardar, ao lado, a pasta de outro produto, como a `profills-secretaria`. Dentro da `profills-agente` há um `AGENTS.md` que as skills mantêm em dia, com o papel de cada skill e o estado da pasta, e um `CLAUDE.md` de uma linha que faz o Claude Code ler o mesmo arquivo. Abra o assistente dentro dessa pasta, e ele começa a conversa já sabendo o fluxo.

No Claude Code, no Linux ou no Mac:

```
cd ~/Profills/profills-agente
claude
```

No Claude Code, no Windows (PowerShell):

```
cd "$HOME\Profills\profills-agente"
claude
```

No Codex Desktop, abra a pasta `profills-agente`, dentro de `Profills`, como o projeto da conversa.

Até a versão 3.0 do plugin, a pasta de dados era a `Profills LinkedIn`, direto na pasta pessoal. A `preparar` a muda para o lugar novo, inteira, na primeira vez que roda depois de atualizar, e diz onde ela ficou. Para isso o assistente tem de estar aberto fora da pasta antiga: se ele estiver dentro dela, a `preparar` pede para você fechar e abrir de novo na pasta pessoal. Se as duas pastas existirem, as skills usam só a nova e não juntam as duas.

### Importar uma planilha de concorrentes

Se você já tem uma planilha de concorrentes no Excel (`.xlsx`), peça "importa minha planilha de concorrentes" e diga onde está o arquivo. A `acompanhar` lê as abas `Mapa competitivo` e `Canais digitais` e mostra o que vai entrar na lista antes de gravar. Ela pergunta o que estiver em dúvida, como uma empresa sem página no LinkedIn ou um nome parecido com o de outra que você já acompanha. Rodar de novo com a mesma planilha não duplica nada.

### Atualizar

No terminal, no Claude Code:

```
claude plugin marketplace update profills-skills
claude plugin update profills@profills-skills
```

No Codex Desktop:

```
codex plugin marketplace upgrade
codex plugin remove profills@profills-skills
codex plugin add profills@profills-skills
```

Depois, rode a `preparar`. Quando a sua pasta de dados ainda é a `Profills LinkedIn`, ela a muda para `Profills/profills-agente` com tudo dentro. Quando a versão nova muda o formato dos arquivos, ela atualiza a sua pasta sem perder nada. Antes de mudar, guarda uma cópia do que vai mudar em `profills-agente/.backup/`, numa pasta com a data do dia. Ela também atualiza a `humanize-pt-br`.

Na versão 2.4, a skill `voz` passou a se chamar `identidade`. A atualização comum já faz a troca, e o arquivo `voz.md` fica onde está, com o mesmo nome. Quem chamava `/voz` agora chama `/identidade`.

#### Se você tem o plugin antigo (instalado antes de 30/11/2026)

Até essa data o plugin se chamava `profills-skills` e as skills tinham outros nomes. A atualização comum acima não serve: o plugin antigo saiu do marketplace, e é preciso trocá-lo pelo novo. A pasta de dados muda para `Profills/profills-agente`, na sua pasta pessoal, e nada dela se perde.

O jeito mais simples é deixar o assistente fazer. Cole este pedido no Claude Code ou no Codex Desktop:

```
Atualize as skills da Profills seguindo https://raw.githubusercontent.com/profillsbrasil/profills-skills/main/docs/ATUALIZAR.md
```

Ele segue o [guia de atualização](docs/ATUALIZAR.md), que tem o passo a passo completo, o que conferir na pasta de dados e o que fazer quando algo trava. O caminho é este:

```mermaid
flowchart TD
  inicio(["Colar o pedido no assistente"]) --> a1["1. Ver o que está instalado"]
  a1 --> a3["2. Tirar o plugin antigo<br/>e instalar o novo"]
  a3 --> a4["3. Conferir o Node 22.13<br/>e instalar o Browse"]
  a4 --> reabrir(["4. Fechar e abrir o programa"])
  reabrir --> b1["5. preparar: atualizar a pasta de dados<br/>com cópia de segurança"]
  b1 --> b3["6. Testar o navegador"]
  b3 --> b4["7. Revisar a pasta<br/>contra o padrão novo"]
  b4 --> fim(["8. Teste final: 'o que eu faço hoje?'"])
```

Se preferir fazer à mão:

1. Veja o que está instalado: `claude plugin list` no Claude Code, `codex plugin list` no Codex. A instalação antiga aparece como `profills-skills@profills-skills`.
2. Troque o plugin. No Claude Code:

   ```
   claude plugin uninstall profills-skills@profills-skills
   claude plugin marketplace update profills-skills
   claude plugin install profills@profills-skills
   ```

   No Codex Desktop:

   ```
   codex plugin remove profills-skills@profills-skills
   codex plugin marketplace upgrade
   codex plugin add profills@profills-skills
   ```

   O marketplace continua se chamando `profills-skills`. Só o plugin mudou de nome.
3. Confira o Node com `node --version`. Precisa ser 22.13 ou mais novo; se for menor, instale a LTS de [nodejs.org](https://nodejs.org) por cima. Depois instale o Browse, que substituiu a extensão do Claude e a do ChatGPT a partir da versão 3.0: `npx -y @opencode/browse install -a claude` no Claude Code, ou `-a codex` no Codex. O comando abre a página da extensão [opencode browse](https://chromewebstore.google.com/detail/opencode-browse/mfnicocicmmlkpjnaffgihfjhdgjkdjg): adicione-a no navegador em que o seu LinkedIn está logado.
4. Feche o assistente e abra de novo na sua pasta pessoal, fora da pasta de dados. As skills novas só aparecem numa conversa nova.
5. Rode a `preparar` e peça "atualizar". Ela muda a pasta de dados para `Profills/profills-agente`, converte a pasta para o formato novo e guarda antes uma cópia em `profills-agente/.backup/`, numa pasta com a data do dia.
6. Deixe a `preparar` testar o navegador. Se o Browse ainda não está instalado, ela conduz e pede para reabrir mais uma vez.
7. Revise a pasta com a [lista do guia](docs/ATUALIZAR.md#b4-revise-a-pasta-contra-o-padrão-novo): o Instagram de cada empresa, a sua identidade, a pasta `.picker` que sobrou e as notas que citam nomes antigos.
8. Pergunte "o que eu faço hoje?". A porta `profills` responde com o roteiro.

O que mudou de nome:

| Antes | Agora |
|---|---|
| plugin `profills-skills` | plugin `profills` |
| `profills-setup` | `preparar` |
| `profills-voz` | `identidade` |
| `profills-radar` e `profills-garimpo` | `acompanhar` |
| `profills-boletim` | `pautas` |
| `profills-post` | `criar-post` |
| `profills-navegador` | `navegador` |
| não existia | `profills`, a porta de entrada |
| não existia | `prospectar`, quem comentou |

### Revisor de texto (`humanize-pt-br`)

A `humanize-pt-br` tira do rascunho as marcas de texto escrito por IA. A `criar-post` a usa em todo post, e a `preparar` a instala e atualiza para você. Se preferir rodar no terminal, os comandos abaixo precisam do [Node.js](https://nodejs.org) na versão LTS.

Para instalar:

```
npx skills add othavi0/skills --skill humanize-pt-br -g -y -a claude-code
```

No Codex, troque `-a claude-code` por `-a codex`.

Para atualizar:

```
npx skills update humanize-pt-br -g -y
```

O `update` só baixa quando há versão nova. Com tudo em dia, ele responde que está atualizado. Se ele responder `No installed skills found matching: humanize-pt-br`, a skill foi instalada de outro jeito: rode o comando de instalar, que traz a versão atual, e daí em diante o `update` funciona.

### Para quem edita as skills

Clone o repo. A pasta `.claude/skills` já aponta para `plugins/profills/skills/`. As skills falam por intenção, e o que cada intenção é em cada assistente fica em `plugins/profills/docs/harness/`. O comando `node plugins/profills/scripts/checar-harness.js` confere que nenhuma skill cita ferramenta de um assistente só.

## CRM no agente (`crm-profills`)

O plugin é para o vendedor com conta ativa no CRM da Profills. Ele traz o servidor do CRM e a skill `crm-profills-conexao`, que confere a conexão e refaz o login. O agente busca clientes, lê propostas e registra atendimentos em seu nome, com as mesmas permissões da sua tela.

Para instalar, cole este pedido no seu agente, no Claude Code, no claude.ai, no Claude Desktop ou no Codex:

```
Instale o CRM da Profills seguindo https://raw.githubusercontent.com/profillsbrasil/crm-profills-mcp-docs/main/INSTALAR.md
```

O agente instala o plugin e pede o seu login no CRM. Cada vendedor entra com o próprio usuário do CRM. Se mais de uma pessoa usa a mesma conta do Claude, o plugin entra só no Claude Code de cada computador, porque o login feito pela conta valeria para todos:

```
claude plugin marketplace add https://github.com/profillsbrasil/profills-skills
claude plugin install crm-profills@profills-skills
```

Depois, dentro do Claude Code, digite `/mcp`, escolha `plugin:crm-profills:crm-profills` e entre no CRM. A doc completa está em [profillsbrasil/crm-profills-mcp-docs](https://github.com/profillsbrasil/crm-profills-mcp-docs).
