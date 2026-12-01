# Instalar e conectar o Browse

Roteiro para quando a ferramenta do navegador não existe, não responde ou não mostra nenhum navegador conectado (intenção `navegador-pronto`). O usuário é comercial: conduza um passo por vez e confirme cada um antes do próximo. Os comandos estão na seção "Instalar" de `../../../docs/harness/browse.md`; este arquivo diz a ordem e o que falar.

Antes de começar, avise o que vai acontecer: "o que deixa eu ler páginas no seu navegador não está pronto nesta máquina. São duas peças, um programa no computador e uma extensão no navegador. Vou te guiar, leva uns 5 minutos, e no fim você vai precisar fechar e abrir esta conversa".

Pule o que a detecção já mostrou pronto. Programa instalado e extensão sem parear começa no passo 3; tudo instalado e as ferramentas ausentes da conversa é só o passo 5.

## Qual navegador

A extensão vai no mesmo navegador em que o LinkedIn e o Instagram dele já estão logados, porque a coleta depende desse login. Com o LinkedIn aberto num navegador e a extensão em outro, a coleta abre deslogada. Se não souber qual é, pergunte qual navegador ele usa no dia a dia para essas redes. Serve o Chrome e os derivados de Chromium (Edge, Brave, Arc, Opera, Vivaldi). Firefox e Safari ficam fora.

## Os passos

1. **O programa.** Rode o comando de instalar do `browse.md`, com o agente do harness em que você roda e a espera longa que a linha manda. Ele copia o programa, registra o navegador nas ferramentas do harness, abre uma página no navegador padrão do computador e fica esperando a extensão. Enquanto espera, você não consegue responder. Por isso diga tudo antes de rodar, numa mensagem só: "vou instalar um programa pequeno, o Browse, que liga esta conversa ao seu navegador. Vai abrir uma página da Chrome Web Store. Nela, clique no botão azul **Usar no Chrome** e depois em **Adicionar extensão**. Não precisa me avisar: eu vejo quando terminar. Você tem uns 9 minutos".

2. **A extensão.** Este passo acontece enquanto o comando do passo 1 espera. A página que abriu é a da extensão **opencode browse** na Chrome Web Store: `https://chromewebstore.google.com/detail/opencode-browse/mfnicocicmmlkpjnaffgihfjhdgjkdjg`. Ele clica em **Usar no Chrome** (ou "Adicionar ao Chrome") e confirma em **Adicionar extensão**. Explique em uma frase para que serve: "é essa extensão que deixa eu abrir e ler páginas no seu navegador, com o seu login, sem você me passar senha". Se o navegador padrão do computador não é o da seção "Qual navegador", diga isso também antes de rodar: ele copia o link da página que abrir e cola no navegador certo.

3. **O pareamento.** Com a extensão adicionada, o comando do passo 1 conecta sozinho e termina. Se ele terminou sem conectar, pergunte se a extensão já aparece no navegador e rode o mesmo comando de novo: com a extensão lá, ele abre a página de pareamento e conecta. Só se isso também falhar, pareie à mão pela linha "Parear à mão" do `browse.md`: você roda o comando, passa o código ao comercial e ele digita nas opções da extensão. O código vale 10 minutos e uma vez só.

4. **O alfinete.** Peça para ele fixar o ícone: o quebra-cabeça no canto do navegador, depois o alfinete ao lado de "browse". Pelo ícone ele vê quando uma aba está em uso e quando ela espera por ele.

5. **Reabrir a conversa.** As ferramentas do navegador só entram numa conversa nova. Diga: "agora feche e abra de novo o Claude (ou o app, no Codex) e me diga `testa o navegador`". Pare aqui: o teste real roda na conversa nova.

6. **O que ele vai ver.** Antes do teste, avise três coisas, uma vez:
   - o assistente vai pedir permissão para usar o navegador, do jeito que o adaptador do harness descreve, e ele pode permitir;
   - as páginas abrem em segundo plano, num grupo de abas recolhido, e ele não precisa clicar em nada;
   - o navegador mostra no alto uma barra dizendo que o "browse" começou a depurar o navegador. Ela é esperada. **Cancelar** nessa barra desliga a leitura.

Quem paga plano não muda nada aqui: o Browse não depende de conta nem de plano.

### Se travar

A tabela "Se travar" do `browse.md` tem os sintomas e o que fazer. Dois deles pedem uma frase ao comercial:

- **O Windows bloqueou o programa** (Controle Inteligente de Aplicativos). Nesse computador o Browse não roda. Diga o que continua funcionando: buscar empresas pela web (`acompanhar`, só com o que a busca mostra) e escrever posts a partir de catálogo já coletado (`criar-post`). Coletar posts novos e ler comentários ficam bloqueados. Não desligue a proteção do Windows por conta própria.
- **A extensão não aparece na loja, ou o navegador da empresa bloqueia extensões.** O navegador é gerenciado pela empresa. Só quem administra libera.

## O teste real

A instalação só conta quando funciona. No fim do roteiro, na conversa nova, faça o teste de verdade:

1. Detecte de novo (intenção `navegador-pronto`) e escolha o navegador pelo Fluxo do `SKILL.md`.
2. Abra uma aba própria (intenção `abrir-pagina`) em `https://www.linkedin.com/feed/`.
3. Leia o título da aba e a URL por dado estruturado (intenção `ler-pagina`), nunca por captura de tela.
4. Feche a aba de teste (intenção `fechar-aba`).

| Resultado | Quando | O que fazer |
|---|---|---|
| Passou | O título lido não está vazio e a URL continua em `linkedin.com/feed`: o Browse abriu, leu, e o LinkedIn está logado nesse navegador | Volte ao Fluxo do `SKILL.md` (passo 2) e siga a tarefa original do usuário |
| LinkedIn deslogado | A URL foi para `/login`, `/authwall` ou `/uas/login`: o Browse funciona, mas o LinkedIn não está logado nesse navegador | Peça para ele entrar no LinkedIn ali, ou instalar a extensão no navegador em que já está logado, e repita o teste |
| Falhou | Nenhum navegador, ferramenta que não responde ou aba que não abre | Volte ao passo que travou |

A tarefa original só segue depois do teste que passou. Diga o resultado em uma frase de comercial, com o que foi lido: "abri o LinkedIn no seu Chrome e li o título da página: está funcionando e você está logado". No teste, o título basta: post, nome e mensagem do feed dele ficam fora da leitura e da resposta.
