# Compliance da conta real num site que proíbe automação

A coleta lê o LinkedIn e o Instagram pela conta do próprio comercial, no navegador dele. As regras abaixo valem para as duas redes; o que é só do Instagram está em [Instagram](#instagram).

Logar na conta pessoal vincula o comercial ao User Agreement do LinkedIn (Seção 8.2), que proíbe qualquer automação, inclusive leitura e scraping. O precedente *hiQ v. LinkedIn* cobre só dado público sem login e não protege uma sessão autenticada. Para uso pessoal de baixo volume e navegação passiva, o risco real é de conta (checkpoint, restrição temporária) e não criminal, mas existe. Estes guarda-corpos reduzem o risco sem eliminá-lo.

## Regras

- Mantenha ritmo humano: pausas de segundos entre rolagens, entre posts abertos e entre contas, nunca uma cadência fixa de robô.
- A coleta só lê. Curtir, comentar, seguir, conectar, salvar, compartilhar e publicar ficam fora da coleta: ela não age por conta própria. Agir na conta é outro pedido do comercial, com regra própria em [Agir na conta](#agir-na-conta).
- Use a sessão que o comercial já tem aberta no navegador dele. A coleta não cria conta, não troca de conta e não faz login por ele: tela de login é parada, e quem entra é ele.
- Pare na detecção. Authwall, captcha, "atividade incomum" ou qualquer outro sinal de restrição encerram a coleta na hora, com aviso ao comercial; login-wall e bot-detection não se contornam. Um catálogo parcial vale mais que uma conta sinalizada.
- Guarde a linhagem: cada post coletado leva `url` + `data` da coleta, e todo dado é rastreável à fonte.
- Limite o volume por sessão a dezenas de páginas, não centenas, somando as duas redes. A conta está em [Tamanho da rodada](#tamanho-da-rodada).

## Tamanho da rodada

O limite da rodada é de páginas, somando as duas redes. A conta é do `scripts/indice.js` da lista (`PAGINAS_POR_CONTA` e `LIMITE_PAGINAS_POR_RODADA`), que monta a seleção dentro dele:

- LinkedIn: 3 páginas por conta na janela padrão, pelos passos de `navegacao.md`: uma navegação até `/company/<slug>/posts/`, a troca para Recentes, a extração e poucas rolagens, porque na janela padrão raramente é preciso rolar muito.
- Instagram: 6 páginas por conta na janela padrão, pelos passos de `navegacao-instagram.md`: o perfil e um post por página, até 5. Medido ao vivo: a grade do perfil não traz curtidas, comentários nem a data do reel, então cada post da janela é uma página.
- Limite: 36 páginas por rodada, o que dá 12 empresas só com LinkedIn. Com Instagram cabem menos empresas: 4 com as duas redes, ou 6 só com Instagram.

A rodada da `prospectar` soma no mesmo limite de páginas: o `scripts/rodada.js` dela desconta as páginas que a coleta já abriu no dia.

Divida em sessões quando:

- a seleção passa do limite de páginas;
- a janela é ampliada para várias contas, porque cada uma rola o feed por semanas e multiplica as páginas; no Instagram, a ampliada abre um post por página por semanas, e vai em poucas contas por sessão;
- o LinkedIn ou o Instagram dão qualquer sinal (lentidão anormal, captcha, aviso de atividade, pedido de login fora de hora). Aqui a coleta das duas redes para na hora, pela regra acima, e o resto fica para outro dia.

Ao dividir, as empresas de prioridade Alta vão na primeira sessão, e as outras na seguinte. A prioridade é o campo `prioridade` da linha da empresa em `DADOS/refs/INDEX.md`.

Para avisar o tempo ao comercial, use esta conta e diga que é estimativa, porque não existe medição do tempo por conta: na janela padrão, de 3 a 5 minutos por conta, contando as pausas, nas duas redes. Multiplique pelo número de contas da rodada (12 contas dão de 36 a 60 minutos). Na janela ampliada, diga só que demora mais, sem número.

## Instagram

Os Termos de Uso do Instagram também proíbem coletar dado por meio automatizado sem permissão, e logar vincula o comercial a eles como no LinkedIn. O risco é o mesmo, de conta, e os guarda-corpos acima valem iguais. O Instagram pede mais quatro regras:

- Abra só o que não deixa rastro para a empresa. Story e destaque marcam quem viu, então ficam fechados. Mensagens diretas e notificações também, porque são da conta pessoal do comercial e não da coleta.
- Abra só perfil de empresa: o perfil da empresa e os posts dela. Perfil de pessoa fica fechado, inclusive o de quem comentou.
- Guarde o comentário como contagem. O catálogo guarda quantos comentários um post tem; o nome e o texto de quem comentou ficam fora de todo arquivo. Ler quem comentou para abordar é da skill `prospectar`, com regras próprias (o `SKILL.md` dela), e o catálogo continua sem pessoa.
- Abra o post em `/p/<código>/`. O endereço de reel leva a um feed de reels de outras contas, que não é a página que a coleta pediu (medido em `navegacao-instagram.md`).

## Agir na conta

Desde a versão 3.2 do plugin, por decisão do dono, a sessão publica, agenda, curte, comenta, segue, conecta e manda mensagem quando o comercial pede na conversa. As regras são do `../../navegador/references/agir.md`: só a pedido dele, o conteúdo aprovado, uma ação por vez, conferência na tela e parada no sinal da rede.

O risco é o mesmo de cima, de conta, e pesa mais: a Seção 8.2 proíbe a automação de leitura e de escrita, e ação de escrita em volume (conexão e mensagem em série) é o padrão que as redes mais punem. Não há número oficial seguro. A pesquisa do projeto mediu só a leitura, e os relatos de punição nela são raros; para a escrita não há medição. Dito isso ao comercial em uma frase quando ele perguntar, a decisão é dele.

## Por que o navegador e não um scraper ou a API

O navegador real logado, em ritmo humano e só lendo, é a opção mais defensável para o caso. A API oficial do LinkedIn não lê posts de empresas de terceiros (exige ser admin). Scrapers pagos (Firecrawl, Browserbase, Apify) violam o ToS igual, e o próprio repositório de origem os marca como proibidos para LinkedIn. A comunidade considera o navegador logado o caminho pragmático para 5-20 empresas checadas periodicamente.
