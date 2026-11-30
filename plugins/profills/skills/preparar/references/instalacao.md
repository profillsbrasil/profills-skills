# Detalhes de instalação que nem todo run usa

## Windows: Git for Windows

A instalação do plugin (intenção `instalar-plugin`) clona o repositório com `git`. O Windows não traz o Git, e sem ele o comando falha dizendo que `git` não foi encontrado. Instale o [Git for Windows](https://git-scm.com/downloads/win) pelo instalador gráfico, com as opções padrão em todas as telas, abra um terminal novo e repita o comando. Com o Git instalado, o shell do harness pode passar a ser o Git Bash (a seção Shell do adaptador diz quando), e aí as checagens Bash de `references/shell.md` valem no Windows também.

## `marketplace add` falha sem ser por falta de `git`

O repositório `profillsbrasil/profills-skills` é público, então não há credencial a configurar. As causas reais, da mais provável para a menos provável:

1. Sem internet, ou proxy corporativo bloqueando `github.com`. Teste abrindo github.com no navegador.
2. Comando na forma curta (`marketplace add profillsbrasil/profills-skills`). Essa forma clona por SSH (`git@github.com:`) e falha com `Permission denied (publickey)` em máquina sem chave SSH, que é o caso de todo PC de comercial. Use sempre a forma com URL completa do passo 3 do `SKILL.md`, que clona por HTTPS sem credencial (testado).
3. O repo ficou privado, se um dia alguém decidir isso. Aí o Git precisa de credencial. O caminho mais simples para quem não é dev: instalar o GitHub CLI (cli.github.com), rodar `gh auth login` (o login é pelo navegador) e repetir o comando.

## Node.js ausente ou antigo

O `npx` instala a `humanize-pt-br`, e os scripts das skills precisam do Node 22.13 ou mais novo, porque o banco de consultas usa o SQLite que vem com ele. Quando o usuário escolher instalar ou atualizar o Node:

- Baixe a versão LTS em nodejs.org, e não a "Current".
- No Windows e no Mac, use o instalador gráfico com as opções padrão.
- No Linux, use o instalador do site ou o gerenciador do sistema (`apt`, `pacman`, `dnf`). O site é o caminho que não exige saber qual gerenciador a máquina usa.
- Com Node antigo, o instalador da LTS do site instala por cima da versão velha. Quem instalou pelo `nvm` roda `nvm install --lts` e `nvm alias default 'lts/*'`.
- Depois de instalar, abra um terminal novo, porque o `PATH` não atualiza no terminal já aberto, e repita a checagem de `npx` e a de `node -p process.versions.node`.

## humanize-pt-br: quando o `update` não acha a skill

O `npx skills` não tem um comando que só confere a versão. O `update` compara a versão instalada com a do GitHub e só baixa quando mudou, então rodá-lo com tudo em dia não altera nada. Ele encontra só o que o `npx skills add -g` registrou no arquivo de controle dele: `~/.agents/.skill-lock.json`, ou `$XDG_STATE_HOME/skills/.skill-lock.json` quando essa variável existe. Skill copiada à mão ou instalada por outra ferramenta não está nesse arquivo, e o `update` responde `No installed skills found matching: humanize-pt-br` e termina sem erro e sem atualizar. Nesse caso, rode o comando de instalação de novo. Ele sobrescreve a cópia com a versão atual e registra a skill, e daí em diante o `update` funciona.

## unslop (opcional, só se o usuário pedir por nome)

A pergunta do passo 3 põe este conflito na mesa: a `unslop` traz "must always apply" e uma regra própria sobre travessão, que pode brigar com o que a `humanize-pt-br` decide. Quando o usuário escolhe instalar assim mesmo:

1. Registre o conflito em uma frase: "essa skill pode brigar com a humanize-pt-br em alguns casos (regra de travessão); se notar o texto final estranho, é o primeiro lugar pra olhar".
2. Instale. Não há fonte oficial única: existem duas versões públicas, `cursor/plugins` e, com menos instalações, `theclaymethod/unslop`. As duas se instalam pelo comando da intenção `instalar-skill-externa`, trocando `othavi0/skills` pelo repositório e `humanize-pt-br` por `unslop`.
3. Confira. A unslop está instalada quando existe o arquivo que a intenção `instalar-skill-externa` aponta, com `unslop` no lugar de `humanize-pt-br`.
