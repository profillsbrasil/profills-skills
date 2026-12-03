---
name: preparar
description: >-
  Instala, atualiza e confere o ambiente profills: plugin de skills,
  humanize-pt-br, Node, o navegador (Browse) e a pasta de dados DADOS. Use para instalar ou
  configurar as skills da Profills numa máquina nova, "atualizar as
  skills", "o que está faltando", ou quando outra skill não encontra
  DADOS ou a encontra numa versão antiga.
metadata:
  version: 0.1.0
  author: othavio
  license: MIT
---

# preparar

Antes do primeiro passo, leia uma vez por sessão o adaptador do harness em que você roda: `../../docs/harness/claude-code.md` no Claude Code e `../../docs/harness/codex.md` no Codex. Os caminhos são relativos a este arquivo. Na dúvida, leia os dois e use o que descreve as ferramentas que você tem. Cada intenção citada aqui, como `perguntar` ou `invocar-skill`, está lá com a ferramenta, o jeito de ver que ela falta e o que fazer sem ela.

Esta skill deixa o ambiente pronto antes de qualquer skill do pipeline rodar. Quem a usa é o comercial, que não é dev, então conduza uma instalação por vez: diga em uma frase o que o comando faz, rode, confirme pelo critério do item e só então passe ao próximo. As checagens do passo 1 rodam em silêncio.

## Pasta de dados (`DADOS`)

Esta skill é a dona da regra. As outras seis (`profills`, `acompanhar`, `criar-post`, `identidade`, `pautas` e `prospectar`) copiam o texto abaixo, literal, na linha que começa por `**Pasta de dados (`DADOS`)**`:

> se o diretório atual está num repo git com `linkedin-data/` na raiz (`git rev-parse --show-toplevel`), `DADOS` é essa pasta; senão é `~/Profills/profills-agente/`. Se nenhuma das duas existe, inclusive quando só existe a pasta antiga `~/Profills LinkedIn/`, ou se `DADOS/.profills.json` falta ou traz `versao_dados` menor que 5, invoque a skill `preparar` sem criar pasta nenhuma — ela cria, muda de lugar ou atualiza a pasta e confere o resto da instalação.

A `~/Profills/` é a pasta-mãe da Profills em todo computador. Ao lado da `profills-agente` pode haver a `profills-secretaria`, de outro produto, que esta skill não toca. Até a versão 3.0 do plugin, a pasta de dados ficava em `~/Profills LinkedIn/`. O item Pasta no lugar antigo do passo 3 a leva inteira para o lugar novo.

`DADOS/.profills.json` guarda `{"versao_dados": 5, "atualizado_em": "AAAA-MM-DD"}`. Pasta sem esse arquivo é da versão 1. O passo 4 leva uma pasta de qualquer versão anterior até a 5 sem perder nada, e a tabela do item 2 dele diz como contar cada mudança ao comercial.

## Dois shells

Linux e Mac usam Bash. Windows usa Git Bash ou PowerShell. O `references/shell.md` tem cada checagem e cada criação de pasta nas duas formas: use a coluna do shell que você tem. Os comandos de instalação do plugin (intenção `instalar-plugin`) e os do `npx` são iguais nos dois.

## Fluxo

Escolha a porta de entrada:

- Outra skill invocou você (`profills`, `acompanhar`, `criar-post`, `identidade`, `pautas` ou `prospectar`). Resolva só a pasta: o diagnóstico completo fica para quando o usuário chamar a skill pelo nome.
  - `DADOS` não existia, nem a pasta antiga `~/Profills LinkedIn/`: vá direto ao item `DADOS` ❌ do passo 3, crie a pasta já com `boletins/` e o marcador da versão 5, anuncie o caminho e siga para o passo 6.
  - `DADOS` não existia, mas a pasta antiga existe: faça o item Pasta no lugar antigo do passo 3. Sem Node, conduza antes o item Node/npx ❌. Com a pasta movida, siga pelo caso de baixo se ela for de uma versão antiga, ou vá ao passo 6.
  - `DADOS` existe, mas é antiga (sem `.profills.json`, com `versao_dados` menor que 5, ou a skill que chamou recebeu `formato_antigo` do `indice.js`): faça o passo 4 inteiro e siga para o passo 6. Sem Node, conduza o item Node/npx ❌ do passo 3 antes do passo 4. Com o Node pendente ou o `migrar.js` sem `ok: true`, o passo 6 manda ficar com o usuário em vez de devolver o controle.
- O usuário chamou você ("instala", "configura", "atualiza", "o que está faltando"): comece no passo 1. Vale também quando a `profills` passou adiante um pedido dele de começar do zero, como "por onde eu começo" numa máquina nova.

### 1. Diagnóstico silencioso

Rode as checagens de `references/shell.md` e monte o quadro inteiro antes de falar com o usuário: ele recebe o quadro pronto, sem acompanhar oito comandos passando. Cada ✅ e cada ❌ vêm da saída de um comando rodado nesta sessão, nunca do que o pedido contou. Concluído quando você sabe o estado de cada uma das nove peças:

| Peça | Como saber o estado |
|---|---|
| Plugin `profills` | A linha "Conferir" da intenção `instalar-plugin` do adaptador. Os dois casos que ela sozinha não decide estão logo abaixo da tabela. |
| humanize-pt-br | ✅ quando `~/.claude/skills/humanize-pt-br/SKILL.md` ou `~/.agents/skills/humanize-pt-br/SKILL.md` existe. |
| Node/npx | `command -v npx` (Bash) ou `Get-Command npx` (PowerShell), e a versão, `node -p process.versions.node`. ✅ só com `npx` presente e Node 22.13 ou mais novo. Na linha 23, o mínimo é a 23.4. Versão menor é ❌, com a versão na nota: "Node 20.11, precisa da 22.13 ou mais nova". |
| Pasta `DADOS` | Resolvida pela regra acima, com `refs/`, `catalog/raw/linkedin/`, `drafts/` e `boletins/` dentro. Fora do repo, confira também a pasta antiga (`references/shell.md`). Só a antiga existe: ❌ com a nota "no lugar antigo", e as linhas de baixo leem a antiga. As duas existem: a peça segue a nova, com a nota "a antiga ficou ao lado". |
| Versão da pasta | `versao_dados` lido de `DADOS/.profills.json`: 5 é ✅, e arquivo ausente ou número menor é ❌. Sem pasta nenhuma, fica ❌ e se resolve junto com ela. |
| Lista de empresas | `node "<pasta desta skill>/../acompanhar/scripts/indice.js" "<DADOS>/refs"`: o `n_empresas` da saída é o número de empresas do índice. Índice ausente ou sem linha conta como 0. Sem Node ou sem pasta `DADOS`, fica `—` e se resolve junto com eles. |
| `DADOS/voz.md` | Existe ou não. |
| Navegador (Browse) | Só a detecção da intenção `navegador-pronto`, sem abrir aba. Ferramenta ausente, programa que não responde ou nenhum navegador conectado é ❌. Browse que responde com navegador conectado é `a testar`. |
| unslop | Opcional: fica `—` até o usuário pedir por nome. |

O Node mínimo é a 22.13 porque o banco de consultas das skills (`scripts/banco.js` do plugin) usa o SQLite que vem no Node, e ele só existe a partir dessa versão.

O navegador só vira ✅ no teste real do passo 3, que abre uma aba no navegador dele e por isso não roda em silêncio.

O plugin tem dois casos que a linha "Conferir" não decide sozinha:

- Repo-fonte: se o toplevel git do diretório atual tem `plugins/profills/skills/preparar/SKILL.md`, as skills já vêm dos symlinks de `.claude/skills` e o plugin não é necessário. Marque ✅ com a nota "via repo" e não instale nada. Esse mesmo sinal decide onde o passo 3 cria a pasta de dados.
- Instalação antiga: até 2026-11-30 o plugin se chamava `profills-skills` e as skills tinham outros nomes. A linha "Conferir" diz como reconhecer essa instalação. Com ela, a peça fica ❌ com a nota "nome antigo", e o passo 3 troca a instalação.

### 2. Uma tabela só

Mostre exatamente uma tabela, com estas três colunas e estas nove linhas, nesta ordem e com este texto. Só a coluna Status muda entre máquinas. Status: ✅ presente, ❌ falta, `—` opcional ou conferido depois.

| Peça | O que faz | Status |
|---|---|---|
| Plugin `profills` | Traz as 8 skills: profills, preparar, identidade, acompanhar, navegador, pautas, criar-post, prospectar | ✅/❌ |
| humanize-pt-br | Tira as marcas de IA do texto final | ✅/❌ |
| Node/npx | Roda as contas das skills (acompanhar, pautas, criar-post) e instala a humanize-pt-br | ✅/❌ |
| Pasta de dados | Guarda empresas, catálogos e rascunhos | ✅/❌ |
| Versão da pasta | Deixa a pasta no formato que estas skills leem | ✅/❌ |
| Lista de empresas | As empresas que você acompanha no LinkedIn | N empresas / vazia / — |
| Identidade | Quem você é, o que vende, para quem e o seu jeito de falar e de escrever post | ✅/❌ |
| Navegador (Browse) | Deixa as skills lerem o LinkedIn e o Instagram no seu navegador, com o seu login | ✅/❌/a testar |
| unslop (opcional) | Corta clichês de IA — redundante com a humanize-pt-br | ✅/— |

A mesma forma vale toda vez que a tabela aparece, inclusive quando o passo 5 a refaz depois de atualizar. Uma nota curta cabe na coluna Status ("via repo", "nome antigo", "Node 20.11, precisa da 22.13 ou mais nova", "sem mudança"). A coluna "O que faz" fica sempre, com o texto acima. Depois de trocar a instalação antiga, por exemplo:

```
Certo:  | Plugin `profills` | Traz as 8 skills: profills, preparar, identidade, acompanhar, navegador, pautas, criar-post, prospectar | ✅ trocado pelo nome novo |
Errado: | Plugin `profills` | ✅ trocado pelo nome novo |
```

Concluído quando as nove linhas estão preenchidas. Depois da tabela:

- Tudo ✅: diga isso em uma frase e vá ao passo 6, sem rodar comando de instalação. A lista de empresas não entra nessa conta: lista vazia é o começo da lista.
- Tudo ✅ menos o navegador em `a testar`: vá direto ao item Navegador (Browse) do passo 3.
- Só a versão da pasta em ❌: vá direto ao passo 4.
- Qualquer outro ❌: passo 3.

Com a nota "a antiga ficou ao lado", diga também, em uma frase, que a pasta antiga continua no lugar dela, que as skills usam só a nova e que você não junta as duas: se ele quiser trazer algo da antiga, ele pede. Mostre os dois caminhos no formato do sistema dele.

### 3. Instalar o que falta

Conduza os itens nesta ordem, um por vez. Pule o item cuja peça já está ✅.

#### Plugin ❌

Vale fora do caso "via repo": instalação que parou no meio, ou pasta copiada na mão. Explique que isso baixa e ativa as 8 skills. Os comandos estão na linha "Instalar" da intenção `instalar-plugin` do adaptador, sempre com a URL completa do repositório. Instalado quando a linha "Conferir" volta a mostrar `profills`. Se um dos comandos falhar, a causa está na tabela de sintomas no fim deste arquivo. Depois de instalar, avise o que o adaptador manda avisar sobre reabrir o harness, porque isso não dá para confirmar ao vivo nesta sessão.

#### Plugin com o nome antigo

Vale quando a peça ficou ❌ com a nota "nome antigo". Explique em uma frase que as skills da Profills mudaram de nome, que o pacote agora se chama `profills` e que a instalação antiga sai para a nova entrar. Nada da pasta de dados muda. Rode os comandos da linha "Trocar a instalação antiga" da intenção `instalar-plugin` do adaptador, na ordem em que estão lá, cada um com a sua frase. Trocada quando a linha "Conferir" mostra `profills` e não mostra mais a instalação antiga. Depois, avise o que o adaptador manda avisar sobre reabrir o harness e diga os nomes novos que ele vai usar: `profills` para começar sem saber qual skill, `acompanhar` no lugar da radar e da garimpo, `pautas` no lugar do boletim, `criar-post` no lugar da post e `preparar` no lugar do setup.

#### Node/npx ❌

O Node.js roda os scripts da `acompanhar`, da `pautas` e da `criar-post` (índice, métricas, checagem de formato, banco de consultas) e o `npx` que instala a `humanize-pt-br`. Sem ele, o pipeline não anda. Com Node instalado e versão abaixo da 22.13, diga a versão que ele tem e que as skills precisam de uma mais nova. O caminho é o mesmo: instalar a LTS por cima da antiga.

Pergunte com opções (intenção `perguntar`), com duas opções:

1. "Instalar o Node agora", ou "Atualizar o Node agora" com Node antigo. É a recomendada: o passo a passo por sistema está em `references/instalacao.md` e leva uns 3 minutos.
2. "Deixar para depois".

Se ele instalou, peça para abrir um terminal novo, refaça a checagem de `npx` e da versão e siga para o próximo item. Se deixou para depois, o Node fica pendente, e você diz em uma frase que a `acompanhar`, a `pautas` e a `criar-post` só vão funcionar depois de instalar.

Com o Node pendente, a `humanize-pt-br` fica de fora, a versão da pasta fica pendente (o passo 4 não roda), o `AGENTS.md` da pasta e o `CLAUDE.md` que o importa não são criados, e o fecho segue a pendência aberta do passo 6.

#### humanize-pt-br ❌

Vale com npx disponível. Explique que isso traz a skill que tira as marcas de IA dos rascunhos. O comando e o arquivo que prova a instalação estão na intenção `instalar-skill-externa` do adaptador. Instalada quando esse arquivo existe.

#### Pasta no lugar antigo

Vale com a peça da pasta de dados em ❌ "no lugar antigo": existe a `~/Profills LinkedIn/` e não existe a `~/Profills/profills-agente/`. A pasta muda de lugar inteira, com tudo dentro, e o `scripts/mover-pasta.js` desta skill faz isso de uma vez: ela fica inteira num lugar ou no outro, nunca pela metade, e nada é sobrescrito. Ele precisa do Node. Sem ele, vale o Node pendente: a pasta fica onde está até o Node entrar.

1. Rode `node "<pasta desta skill>/scripts/mover-pasta.js"` no diretório da conversa, sem `cd` antes: o script confere se o assistente está aberto dentro da pasta antiga. A saída é JSON com `antiga`, `nova`, `situacao`, `dados` (a pasta que vale agora) e `ok`.
2. Siga pela `situacao`:

   | `situacao` | O que fazer |
   |---|---|
   | `a_mover` | Diga em uma frase que vai mudar a pasta de dados de lugar, sem perder nada, e rode o mesmo comando com `--aplicar`. |
   | `aberto_dentro` | O assistente está aberto dentro da pasta antiga, e ela não muda de lugar com ele lá. Diga em uma frase que a pasta de dados vai para um lugar novo e que, para isso, ele fecha o assistente, abre de novo na pasta pessoal (`~`, ou `C:\Users\NOME` no Windows, do jeito que a intenção `instrucoes-da-pasta` dá para este harness) e pede "atualizar as skills". Não crie a pasta nova. |
   | `as_duas` | A nova apareceu depois do diagnóstico: siga a nota "a antiga ficou ao lado" do passo 2. |
   | `no_lugar` ou `nenhuma` | A pasta mudou desde o diagnóstico: refaça a linha da pasta de dados. |

3. Com `--aplicar`, a saída volta `situacao: movida`. Diga em uma frase onde a pasta está agora, com o caminho no formato do sistema dele, e que daqui em diante ele abre o assistente nela: "Mudei a sua pasta de dados de lugar, com tudo o que tinha: agora ela fica em `C:\Users\NOME\Profills\profills-agente`, e é nela que você abre o assistente daqui em diante." Depois, `DADOS` é a pasta nova, e a pasta segue o diagnóstico: versão antiga vai ao passo 4.
4. Saída com o campo `erro` quer dizer que a pasta não mudou: ela continua inteira no lugar antigo, que é o `dados` da saída. Conte ao comercial pela `causa`:

   | `causa` | O que dizer e fazer |
   |---|---|
   | `em_uso` | No Windows, um programa está com um arquivo da pasta aberto. "Um programa está usando um arquivo da sua pasta de dados: feche planilhas, documentos, janelas do Explorador de Arquivos e outros terminais que estejam nessa pasta e me avise." Depois rode de novo com `--aplicar`. Se repetir, peça para reiniciar o computador e abrir só o assistente, na pasta pessoal, antes de pedir de novo. |
   | `sem_permissao` ou `disco_cheio` | Diga o motivo em uma frase, conduza o conserto (liberar espaço, a permissão da pasta pessoal) e rode de novo com `--aplicar`. |
   | `outro_disco` ou `outra` | Não mova à mão nem copie. Diga que a pasta continua no lugar antigo, sem perda, e mostre o `erro` para ele mandar a quem cuida das skills na Profills. |

   Rodar de novo termina o movimento: a nova rodada parte do que está no disco.

Concluído quando a saída voltou `situacao: movida` e o comercial ouviu o caminho novo. Sem isso, a pasta que não mudou de lugar é pendência aberta: as outras skills chamariam você de novo, porque a pasta nova não existe.

#### `DADOS` ❌

1. Decida o lugar pelo sinal do passo 1. Dentro do repo-fonte (`plugins/profills/skills/preparar/SKILL.md` no toplevel), a pasta é `linkedin-data/` na raiz do repo. Fora dele, é `~/Profills/profills-agente/`, que no Windows é `C:\Users\NOME\Profills\profills-agente`. A criação faz também a pasta-mãe `Profills` quando ela falta.
2. Crie a pasta e grave o marcador da versão com os comandos do seu shell em `references/shell.md`. No repo-fonte, crie também o `.gitignore` de lá. Pasta nova nasce na versão 5, sem passar pelo passo 4.
3. Com o Node presente, rode `node "<pasta desta skill>/scripts/mapa.js" "<DADOS>"`. Ele cria `<DADOS>/AGENTS.md`, o arquivo de instruções que o assistente lê quando é aberto dentro da pasta (intenção `instrucoes-da-pasta`), com as regras, o papel de cada skill e o estado da pasta. Ele cria também o `<DADOS>/CLAUDE.md`, que só importa o `AGENTS.md`.
4. Rode `ls` (ou `Get-ChildItem`) na pasta e diga ao usuário o caminho no formato do sistema dele.

Pronta quando a saída do `ls`, rodado depois de criar, mostra `refs/`, `catalog/raw/linkedin/`, `drafts/`, `boletins/`, `.profills.json` e, com Node, `AGENTS.md` e `CLAUDE.md`, e o usuário ouviu o caminho. No repo-fonte, `git check-ignore linkedin-data/selection.md` também tem de responder o caminho. Diga "já resolvi" só depois de ver essas saídas.

#### Versão da pasta ❌

Com a pasta já existente, é o passo 4, logo a seguir.

#### unslop

Só entra quando o usuário pedir por nome. Pergunte com opções (intenção `perguntar`) com o conflito na mesa:

1. "Seguir só com a humanize-pt-br", a recomendada, porque as duas brigam na regra de travessão.
2. "Instalar a unslop mesmo assim". Os comandos e o aviso estão em `references/instalacao.md`.

#### Navegador (Browse)

Vale com a peça em ❌ ou `a testar`, e vem por último porque é o único item que abre o navegador dele.

1. Diga antes, em uma frase, o que vai acontecer: "agora vou conferir se eu consigo ler páginas no seu navegador; vou abrir o LinkedIn numa aba, ler só o título e fechar".
2. Invoque a `navegador` (intenção `invocar-skill`) pedindo o teste real. Ela detecta o Browse, conduz a instalação de `references/instalacao.md` dela quando falta (o programa, a extensão no navegador e o pareamento) e termina no "teste real" desse arquivo. A instalação precisa do Node: com o Node em ❌, o navegador fica para depois dele.
3. Marque a linha pelo que ela devolver:

| A `navegador` devolveu | Linha do navegador |
|---|---|
| O teste passou: o título lido por dado estruturado e a URL ainda em `linkedin.com/feed` | ✅, e só neste caso |
| Instalou agora, e as ferramentas só entram numa conversa nova | ❌ "instalado, falta fechar e abrir" |
| LinkedIn deslogado nesse navegador | ❌ "o Browse funciona, falta entrar no LinkedIn neste navegador" |
| O teste falhou | ❌ com o passo que travou |
| Ele quis deixar para depois | ❌ "fica para depois", e você diz em uma frase que a identidade e os posts funcionam sem ele, mas coletar o que as empresas postam precisa dele |

Navegador para depois e navegador que falta reabrir não são pendência aberta: o fecho segue normal.

Concluído quando cada linha ❌ ou `a testar` da tabela virou ✅, virou uma decisão do usuário ("deixar o Node para depois", "o navegador fica para depois") ou ficou pendente. Linha pendente tem a causa da tabela de sintomas dita ao usuário e o comando que ele repete depois de resolver, como instalar o Git e rodar de novo os dois comandos do plugin.

### 4. Atualizar a pasta

A pasta de dados guarda o trabalho do comercial: empresas, catálogos, rascunhos, a identidade. Quando as skills mudam o formato de um desses arquivos, o `scripts/migrar.js` desta skill leva a pasta até a versão atual e guarda uma cópia de tudo que reescreve. Ele precisa do Node. Sem ele, vale o Node pendente do passo 3.

1. Veja o que vai mudar, sem mudar nada. Rode `node "<pasta desta skill>/scripts/migrar.js" "<DADOS>"`. A saída é JSON: `versao_atual`, `acoes[]` (cada uma com `tipo`, `alvo` e `detalhe`; a `mover_coleta` traz também o `de`), `problemas[]`, `avisos[]` e `ok`. Uma execução leva a pasta de qualquer versão anterior até a atual, e também termina uma pasta já marcada que ainda tenha o campo catálogo na lista. Concluído quando você tem a lista de ações.

2. Explique ao comercial o que vai mudar, antes de aplicar. Escreva essa mensagem antes de rodar o `--aplicar`, no futuro ("vou criar…", "as coletas vão para…"). Um resumo no passado, escrito depois de aplicar, não conta como esta explicação. Use uma frase por tipo de ação que apareceu, sem nome de arquivo técnico nem JSON:

   | `tipo` | O que dizer |
   |---|---|
   | `criar_pasta` | "vou criar a pasta de <rascunhos, boletins, coletas do LinkedIn…>, que ainda não existia" |
   | `mover_coleta` | "as coletas de cada empresa vão para dentro de uma pasta do LinkedIn, para caber o Instagram depois; nenhum arquivo muda por dentro" |
   | `converter_indice` | "a lista das suas empresas ganha um campo para o Instagram, vazio por enquanto, e deixa de guardar a data do último catálogo, que as skills passam a tirar das coletas" e, se a lista ainda era a mais antiga, "e uma etiqueta em cada informação (setor, país, prioridade); nenhuma empresa sai da lista, e a prioridade fica 'a definir' até você me dizer" |
   | `converter_status` | "umas anotações antigas de coleta viram o arquivo que as skills leem hoje; a anotação original continua lá" |
   | `marcar_concluida` | "cada coleta antiga ganha a anotação de que terminou, para o boletim não confundi-la com uma coleta que parou no meio" |
   | `atualizar_gitignore` | "anoto que o banco de consultas fica fora do git, porque é refeito das coletas a qualquer hora, e que os relatórios de prospecção também, porque trazem dados de pessoas" (cite só o que o `detalhe` lista) |
   | `mover_instrucoes` | "as instruções desta pasta passam para um arquivo que o Claude e o Codex leem igual; as notas da equipe vão junto, sem mudar uma letra, e o arquivo antigo fica só apontando para o novo" |
   | `gravar_marcador` | "anoto na pasta que ela já está na versão nova, para não refazer isso" |

   Diga também que uma cópia da lista e das anotações de coleta fica guardada antes da mudança. Com `avisos[]` cheio, diga em uma frase qual coleta tem a anotação ilegível: ela fica como está, e a migração segue. A atualização mexe só no que já é dele e está dentro do pedido, então siga sem pedir licença. Com `problemas[]` cheio, não aplique e vá ao item 5.

3. Aplique. Rode o mesmo comando com `--aplicar`. Concluído quando a saída volta `ok: true`. Saída com o campo `erro` quer dizer que a gravação parou no meio, e o texto diz qual arquivo e por quê (falta de permissão, disco cheio, arquivo aberto em outro programa). Conte isso ao comercial em uma frase, conduza o conserto e rode de novo: a nova rodada termina o que faltou.

4. Confira. Quando existe `<DADOS>/refs/INDEX.md`, rode `node "<pasta desta skill>/../acompanhar/scripts/indice.js" "<DADOS>/refs"` até `ok: true`. Problema que sobrar é do índice, e quem o corrige é a `acompanhar`. Depois rode o `migrar.js` sem `--aplicar` mais uma vez: `acoes` tem de voltar `[]`. Por fim, rode `node "<pasta desta skill>/scripts/mapa.js" "<DADOS>"`, que cria ou atualiza o `<DADOS>/AGENTS.md` com o estado da pasta já migrada e mantém as notas que o comercial tiver escrito nele. Concluído quando as duas primeiras saídas confirmam e o `mapa.js` voltou `ok: true`. Se o `mapa.js` falhar, avise em uma frase que o resumo da pasta não foi atualizado e siga, porque a pasta já está pronta sem ele.

5. Conserte a linha que não dá para converter. Com qualquer item em `problemas[]`, o script não grava nada: nem a lista, nem as pastas, nem a marca da versão. Cada problema traz `linha` e `trecho`.

   | Problema | O que fazer |
   |---|---|
   | `linha_ambigua` ou `slug_invalido` | Não dá para saber o que é setor e o que é país, ou o endereço do LinkedIn tem caractere estranho. Diga ao comercial o nome da empresa daquela linha e pergunte o setor e o país dela, ou o endereço certo. |
   | `linha_fora_do_formato` | O começo da linha está quebrado, em geral por um colchete dentro do nome (`[Foo [BR]]`). Mostre o nome como está e proponha a versão sem o colchete extra. |
   | `campo_ausente` de `prioridade` e `linkedin` numa linha que já tem `setor …` e `país …` | Costuma ser linha antiga cujo setor começa pela palavra "setor" ou cujo país começa pela palavra "país". Pergunte o setor e o país ao comercial em vez de só acrescentar os dois campos. |
   | Outro tipo (`campo_desconhecido`, `prioridade_invalida`, `campo_ausente`…) | O `detalhe` diz o campo e o valor esperado. Mostre a empresa e o valor que veio, e pergunte o certo. |
   | `slug_reservado` | Uma empresa da lista tem o endereço `linkedin` ou `instagram`, o mesmo nome da pasta de uma rede. O `detalhe` diz para onde mover as pastas de data dela. Mova você e diga ao comercial em uma frase o que mudou. |
   | `instrucoes_em_dois_arquivos` | A pasta tem o `CLAUDE.md` antigo e um `AGENTS.md` com outro texto. Mostre ao comercial o que só existe no `CLAUDE.md`, em geral as Notas da equipe. Com a concordância dele, junte isso no fim do `AGENTS.md` e deixe no `CLAUDE.md` só a linha `@AGENTS.md`. |
   | `destino_existe` | A mesma empresa tem coletas no lugar antigo e no novo, e o `detalhe` diz os dois. Mova as pastas de data do lugar antigo para o novo sem sobrescrever nenhuma data que exista nos dois: essa você mostra ao comercial antes. |

   Corrija só aquela linha ou pasta, no formato em que ela já está, e volte ao item 1.

6. Diga onde ficou a cópia. O campo `backup` da saída é a pasta `<DADOS>/.backup/<data>/`. Mostre o caminho no formato do sistema dele e diga que ali está a lista como era antes. O `movidos.jsonl` dessa pasta lista, uma linha por pasta, de onde para onde cada coleta foi. Para desfazer, mova cada `para` de volta ao `de`, da última linha para a primeira. Com `backup: null` nada foi reescrito, e não há cópia a mostrar.

Concluído quando a linha "Versão da pasta" da tabela virou ✅.

### 5. Atualizar o plugin

Quando o pedido é atualizar, e não instalar do zero, rode os comandos da linha "Atualizar" da intenção `instalar-plugin` do adaptador, na ordem em que estão lá, cada um com a sua frase. Se a linha "Conferir" mostrou a instalação antiga (`profills-skills`), atualizar não basta: faça a troca do item Plugin com o nome antigo do passo 3.

Se a `humanize-pt-br` estiver instalada, atualize-a também:

```
npx skills update humanize-pt-br -g -y
```

Se a saída disser `No installed skills found matching`, a skill foi instalada por outro caminho e o `update` não a enxerga. Rode então o comando de instalação do passo 3, que traz a versão atual e deixa o próximo `update` funcionar (detalhe em `references/instalacao.md`).

Plugin novo pode trazer formato novo de pasta, então termine rodando o passo 4. Sem nada a migrar, o `migrar.js` devolve `acoes: []` e não toca nos arquivos do comercial. O `mapa.js` do fim do passo 4 ainda reescreve o `<DADOS>/AGENTS.md` quando o estado da pasta mudou desde a última rodada (um `voz.md` novo, uma coleta nova). Não conte isso ao comercial como mudança na pasta.

Concluído quando você refez a tabela do passo 2 inteira, com as três colunas e o texto fixo de "O que faz", e a coluna Status mostra o que de fato mudou em cada linha (versão nova, "sem mudança", "trocado pelo nome novo").

### 6. Fecho

O fecho depende de quem chamou você.

Outra skill invocou você: assim que a pasta existe e está na versão atual, devolva o controle a ela, e o pedido original do usuário continua de onde parou. Com a pasta que não mudou de lugar ou com a versão da pasta pendente (Node pendente, ou `migrar.js` sem `ok: true`), fique com o usuário. Se você devolvesse, a skill que chamou não acharia a pasta nova, ou leria a lista antiga e receberia `formato_antigo`, e chamaria você de novo, em laço. Diga em uma frase que o pedido original espera a pasta ficar pronta e conduza o que falta: a instalação do Node (passo 3), a mudança de lugar (item Pasta no lugar antigo do passo 3) ou o conserto da linha (passo 4, item 5).

O usuário chamou você: a resposta termina com exatamente uma sugestão. Ela é a da primeira linha desta tabela que vale:

| Situação | A única sugestão |
|---|---|
| Pendência aberta: Git ausente, plugin que não instalou, Node pendente ou pasta que não mudou de lugar | A ação que destrava a pendência, com o comando a repetir depois. Com mais de uma, a primeira desta ordem: Git ausente (bloqueia o plugin: instalar o Git e repetir os dois comandos do plugin), plugin que não instalou, Node pendente, pasta que não mudou de lugar (a ação da `situacao` ou da `causa` do item Pasta no lugar antigo). |
| `DADOS/voz.md` não existe | A `identidade`, chamada pelo nome como a intenção `chamar-skill-pelo-nome` diz. Em uma frase: é a conversa que grava a identidade dele neste PC, com quem ele é, o que vende, para quem e o jeito dele de falar e de escrever post. |
| `DADOS/voz.md` existe | A `criar-post`, chamada do mesmo jeito. Em uma frase: o setup deste PC está pronto, agora a gente faz um post pra ele ver como funciona. Sem catálogo, a `criar-post` segue só com o tema. |

Com pendência aberta, a ação que destrava é a única coisa que a resposta pede ao usuário. Ela não diz que o setup está pronto e não cita a `identidade`, a `acompanhar` nem a `criar-post`, nem de passagem. No Windows sem Git e com o Node para depois:

- Certo: "Falta uma coisa para as skills funcionarem: instalar o Git for Windows (https://git-scm.com/downloads/win). Depois, abra um terminal novo e repita os dois comandos do plugin."
- Errado: o mesmo fecho seguido de "e, para começar a lista, peça à `acompanhar` para importar sua planilha", ou de "depois a gente grava a sua identidade".

Três orientações podem vir antes da sugestão sem contar como segunda sugestão, e depois delas a abertura do tutorial:

- Quando `DADOS` é `~/Profills/profills-agente/` e o `<DADOS>/AGENTS.md` existe, diga em uma frase que, daqui em diante, ele deve abrir o assistente dentro dessa pasta, para começar já sabendo o fluxo das skills e o estado da pasta. Se a pasta mudou de lugar nesta rodada, diga que é nela, e não mais na antiga. Mostre o caminho no formato do sistema dele (`/home/nome/Profills/profills-agente` no Linux, `/Users/nome/Profills/profills-agente` no Mac, `C:\Users\NOME\Profills\profills-agente` no Windows) e o jeito de abrir que a intenção `instrucoes-da-pasta` dá para este harness. Quando `DADOS` é a `linkedin-data/` de um repo, como no repo-fonte, não diga nada disso.
- Quando a linha "Lista de empresas" da tabela mostrou 0 empresas e não há pendência aberta, diga em uma frase que dá para começar a lista por uma planilha de concorrentes, se ele tiver uma, pedindo à `acompanhar` "importa minha planilha de concorrentes". Com `—` nessa linha, a lista não foi lida, e a frase não entra.

- Quando a linha do navegador ficou em "instalado, falta fechar e abrir", diga em uma frase que ler páginas só funciona depois de fechar e abrir o assistente, e que na volta ele pede "testa o navegador".

- Quando o usuário chamou você, não há pendência aberta e esta rodada instalou ou atualizou alguma coisa, abra o tutorial das skills no navegador dele (intenção `abrir-arquivo`). O arquivo é `../profills/assets/como-funciona.html`, a partir da pasta desta skill, com a seção do caso:

  | O que esta rodada fez | Seção | O que dizer, em uma frase |
  |---|---|---|
  | Instalou o plugin ou criou a pasta de dados pela primeira vez | `#comecar` | "Abri no seu navegador um tutorial com os primeiros passos e as frases prontas para copiar." |
  | Atualizou o plugin (passo 5), a pasta (passo 4) ou mudou a pasta de lugar, de quem já usava | `#novidades` | "Abri no seu navegador um resumo do que mudou e de como pedir cada coisa agora." |

  Rodada que só conferiu, com tudo já pronto e sem mudança, não abre nada. Se o navegador não abrir, diga o caminho do arquivo. Não resuma o tutorial no chat.

Concluído quando o usuário recebeu uma sugestão só (ou o controle voltou à skill que chamou) e nenhuma pergunta ficou aberta.

## Sintomas, causas e ações

| Sintoma | Causa | Ação |
|---|---|---|
| O comando do harness não existe no terminal (`command not found`, `não é reconhecido`) | O harness não está instalado nesta máquina | Seção "ausente" do adaptador do harness |
| `plugin marketplace add` falha com `git` ou `spawn` não encontrado | Git ausente, comum no Windows | Instalar o Git for Windows: `references/instalacao.md` |
| `plugin marketplace add` falha com `Permission denied (publickey)` | Usou a forma curta `owner/repo`, que clona por SSH | Repetir com a URL completa do passo 3 |
| `plugin marketplace add` falha com 404 ou `marketplace.json` não encontrado | Sem internet, URL digitada errada, ou o repo ficou privado | Conferir a rede e a URL. Se o repo ficou privado, `references/instalacao.md` |
| `npx: command not found` (ou `'npx' não é reconhecido`) | Node.js ausente | Instalar a LTS de nodejs.org, abrir um terminal novo e repetir |
| `command -v` ou `mkdir -p` dá erro de sintaxe | A ferramenta de shell é PowerShell, não Bash | Usar a forma PowerShell de `references/shell.md` |
| Skill nova não aparece depois de instalar | A sessão atual não recarregou o plugin | Linha "Skill nova não aparece" da intenção `instalar-plugin` do adaptador |
| Browse instalado, mas o teste real não lê a página | Extensão em outro navegador, desligada ou sem pareamento, ou conversa aberta antes da instalação | "Se travar" de `navegador/references/instalacao.md` |
