# Navegação no LinkedIn pelo navegador logado

Este arquivo é o do LinkedIn. O Instagram tem o seu, `navegacao-instagram.md`, que reaproveita os passos 1 e 2 e a tabela de erros daqui.

A coleta usa a extensão do navegador do próprio comercial, no navegador que a `navegador` selecionou, já logado no LinkedIn. Este arquivo diz o que fazer; a ferramenta de cada passo é a intenção citada nele, traduzida pelo adaptador do harness que o `SKILL.md` mandou ler. A aba `/company/<slug>/posts/` só existe logado: deslogado, ela cai em authwall total (testado). Por que o navegador real e não um scraper ou a API: `compliance.md`.

## Passos por empresa

1. Comece com o navegador pronto. A `navegador` já rodou (a `coleta.md` a invoca antes da primeira empresa) e entregou no handoff o navegador selecionado e o id de uma aba própria (intenção `navegador-pronto`). Trabalhe nessa aba: uma aba criada fora do handoff pode abrir em outro navegador do computador, sem o login dele.

2. Tenha à mão o jeito de rodar JavaScript de leitura na aba (intenção `rodar-js`), que roda os passos 5 e 6. O adaptador diz se é preciso carregar algo antes e se o escopo é só de leitura. Num escopo só de leitura, o JS não clica nem guarda nada entre uma chamada e outra; os dois blocos daqui funcionam assim também, pelo caminho que cada seção descreve.

3. Navegue (intenção `abrir-pagina`) para `https://www.linkedin.com/company/<slug>/posts/`.

4. Confirme que a página carregou logada. Com o feed visível, siga: os seguidores do topo da página ("N seguidores"), denominador da taxa de engajamento, saem da extração do passo 6. Com authwall ou tela de login, a sessão do comercial caiu: pare, peça que ele entre no LinkedIn no navegador que a `navegador` selecionou e diga que o catálogo continua de onde parou quando ele avisar.

5. Ordene por Recentes. A aba abre ordenada por engajamento ("Populares" ou "Principais", conforme a estrutura), o que quebra o cálculo de cadência. Rode o JS de [Ordenar por Recentes](#ordenar-por-recentes-js). Com `clicar` no retorno, clique pela ferramenta (intenção `clicar`) no elemento que ele indica e rode o JS de novo, como a seção explica. Concluído quando ele devolve `ok: true`. Com `ok: false` e sem `clicar`, recarregue a página e rode mais uma vez; se repetir, grave `"status": "erro_navegacao"` com o `motivo` na nota.

6. Extraia com o JS de [Extração](#extração-js). Concluído quando `avisos` volta vazio ou cada aviso foi tratado pela [tabela de avisos](#avisos-do-extrator), que é o que pega post pulado.

7. Role para carregar mais. A paginação é scroll infinito montado no navegador, sem parâmetro de URL. Role (intenção `rolar`: tecla End ou scroll) ou clique em "Exibir mais resultados" (intenção `clicar`), esperando o carregamento entre uma rolagem e outra, com pausas de segundos, em ritmo humano. Depois de rolar, rode a extração de novo: ela relê a página inteira.

8. Pare no que vier primeiro: o teto de posts da rodada, um post mais velho que a janela em dias (pelo campo `dia` da extração) ou o fim do feed. Na janela padrão (até 5 posts em 7 dias) raramente é preciso rolar muito.

9. Capture a tela dos posts com mídia (intenção `capturar-tela`, gravando o arquivo em disco) em `screenshots/post-<id>`, com a extensão que a ferramenta gravar (`.png` ou `.jpg`). Só post com imagem, carrossel ou vídeo; texto puro não precisa.

## As duas estruturas da aba

O LinkedIn serve a aba Publicações em duas estruturas, e a conta logada decide qual vem. Os dois JS deste arquivo reconhecem a estrutura sozinhos; a extração devolve o nome dela em `estrutura`.

| | `data-urn` | `componentkey` |
|---|---|---|
| Card do post | elemento com `data-urn="urn:li:activity:<id>"` ou `urn:li:ugcPost:<id>` | `div[role=listitem]` com `componentkey` começando por `update-card-focus` |
| Id do post | o próprio `data-urn` | protobuf em base64 no `componentkey` que termina em `-replaceableCommentTools…`, dentro do card |
| Anúncio | `data-urn` de outro tipo (`inAppPromotion`) | card com "Anuncie no LinkedIn" e sem a chave do id |
| Ordenação padrão | "Classificar por: Populares" | "Classificar por: Principais" |
| Rótulo de data | "22 h" | "há 22 h" |
| Conferido | ao vivo em 10/11/2026: 9 posts de uma página, ordem, datas e contadores batendo com a tela | relatado na coleta de 10/11/2026 (12 empresas). O JS daqui rodou só num DOM montado por esse relato, não numa página real |

Na primeira empresa da rodada em que `estrutura` vier `componentkey`, confira dois posts contra a tela: texto, dia e os três contadores. Se os dois batem, siga e diga no fecho da rodada que a estrutura `componentkey` foi conferida nesta data. Se algum item diverge, pare essa empresa com `"status": "erro_navegacao"`, ponha na nota o item que divergiu e diga ao comercial que a skill precisa de atualização para a estrutura nova.

O id do `componentkey` tem dois tipos, e ler só um pula post. O primeiro byte é `0x0A` (activity, texto e imagem) ou `0x12` (ugcPost, vídeo e documento); depois vêm o tamanho, `0x08` e um varint, e o id é o varint deslocado 1 bit à direita. Os bytes `0a 0b 08 80 c0 b9 84 9a f6 92 f1 d0 01` dão `urn:li:activity:7525838065450299392`, um post de 10/11/2026.

## Ordenar por Recentes (JS)

O bloco lê o estado do menu e faz a troca onde os elementos têm `click`; onde não têm, devolve o clique que falta. A opção se acha pelo texto exato, porque o player de vídeo põe outros `[role=menuitem]` na página.

- Onde os elementos têm `click` (o escopo da própria página, que é o do Browse), o menu abre com `click()` ou com a sequência de eventos de ponteiro, conforme a estrutura, e a primeira tentativa logo depois da carga costuma falhar. Por isso o JS tenta três vezes, com 2 s entre elas, escolhe "Recentes" e confere o rótulo. Uma rodada basta.
- No escopo só de leitura (onde o elemento não tem `click`, como na extensão ChatGPT que o plugin usava até a versão 2.5), o JS espera 2 s, lê o estado e devolve `clicar` com o próximo passo, o `papel` e o `texto` do elemento. São três rodadas: a primeira devolve o gatilho ("Classificar por: …"), a segunda a opção "Recentes", e a terceira confere o rótulo e devolve `ok: true`. Entre uma e outra, clique pela ferramenta (intenção `clicar`) no elemento com esse papel e esse texto, achado na árvore da página (intenção `ler-pagina`). O mesmo `clicar` três vezes seguidas conta como `ok: false`.

```js
await (async () => {
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const gatilho = () => [...document.querySelectorAll('button, div[role=button]')].find((e) => /^Classificar por:/.test(e.innerText.trim()));
  const opcao = () => [...document.querySelectorAll('[role=option], [role=menuitem]')].find((e) => e.innerText.trim() === 'Recentes');
  const rotulo = () => gatilho()?.innerText.replace(/\s+/g, ' ').trim() || null;
  const eventos = (el) => ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((tipo) => el.dispatchEvent(
    new (tipo.startsWith('pointer') ? PointerEvent : MouseEvent)(tipo, { bubbles: true, cancelable: true, view: window })));
  const antes = rotulo();
  if (!antes) return { ok: false, motivo: 'botão "Classificar por" não achado' };
  if (/Recentes/.test(antes)) return { ok: true, antes, depois: antes, abriu_com: null };
  if (typeof gatilho().click !== 'function') {
    await espera(2000);
    const agora = rotulo() || '';
    if (/Recentes/.test(agora)) return { ok: true, antes, depois: agora, abriu_com: 'ferramenta' };
    const el = opcao() || gatilho();
    return {
      ok: false, antes,
      clicar: { passo: opcao() ? 'escolher Recentes' : 'abrir o menu', papel: el.getAttribute('role') || 'button', texto: el.innerText.replace(/\s+/g, ' ').trim() },
    };
  }
  let abriu_com = null;
  for (const [nome, abre] of [['click', (g) => g.click()], ['eventos', eventos], ['eventos, 2a vez', eventos]]) {
    const g = gatilho();
    if (!g) break;
    abre(g);
    await espera(2000);
    if (opcao()) { abriu_com = nome; break; }
  }
  if (!abriu_com) return { ok: false, antes, motivo: 'menu não abriu' };
  opcao().click();
  await espera(2500);
  return { ok: /Recentes/.test(rotulo() || ''), antes, depois: rotulo(), abriu_com };
})()
```

## Extração (JS)

```js
(() => {
  const TEXTOS = [];
  const sep = (s) => String(s).replace(/(\d{4})(?=\d)/g, '$1_');
  // O id passa de 2^53 e o avaliador do Codex Desktop não tem inteiro grande: a conta é feita dígito a dígito.
  const dataDoId = (id) => {
    let q = 0;
    let r = 0;
    for (const d of String(id)) {
      const n = r * 10 + Number(d);
      q = q * 10 + Math.floor(n / 4194304);
      r = n % 4194304;
    }
    return new Date(q);
  };
  const limpa = (t) => (t || '').replace(/ /g, ' ').trim();
  const numero = (t) => {
    const m = limpa(t).match(/^(\d[\d.,]*)\s*(mil|mi)?$/);
    if (!m) return null;
    const n = Number(m[1].replace(/\./g, '').replace(',', '.'));
    return Math.round(n * (m[2] === 'mil' ? 1e3 : m[2] === 'mi' ? 1e6 : 1));
  };
  const posts = [];
  const avisos = [];
  let anuncios = 0;
  let cards = 0;
  let estrutura;

  const cardsNovos = [...document.querySelectorAll('div[role=listitem][componentkey^="update-card-focus"]')];
  if (cardsNovos.length) {
    estrutura = 'componentkey';
    cards = cardsNovos.length;
    const REL = /^há \d+ ?(min|h|d|sem|m|mês|meses|a|ano|anos)\b/;
    const idDaChave = (chave) => {
      const b64 = chave.split('-replaceableCommentTools')[0].replace(/-/g, '+').replace(/_/g, '/');
      // Decodifica o base64 à mão: o escopo do Codex Desktop não traz o decodificador nem array de bytes.
      const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
      const b = [];
      let acumulado = 0;
      let bits = 0;
      for (const c of b64.replace(/=+$/, '')) {
        const valor = ALFABETO.indexOf(c);
        if (valor < 0) return null;
        acumulado = acumulado * 64 + valor;
        bits += 6;
        if (bits >= 8) {
          bits -= 8;
          const divisor = Math.pow(2, bits);
          b.push(Math.floor(acumulado / divisor));
          acumulado %= divisor;
        }
      }
      const tipo = b[0] === 0x0a ? 'activity' : b[0] === 0x12 ? 'ugcPost' : null;
      if (!tipo || b[2] !== 0x08) return null;
      const grupos = [];
      for (let i = 3; i < b.length; i += 1) {
        grupos.push(b[i] & 0x7f);
        if (!(b[i] & 0x80)) break;
      }
      const partes = [0];
      for (let g = grupos.length - 1; g >= 0; g -= 1) {
        let vai = grupos[g];
        for (let k = 0; k < partes.length; k += 1) {
          const x = partes[k] * 128 + vai;
          partes[k] = x % 1e7;
          vai = Math.floor(x / 1e7);
        }
        if (vai) partes.push(vai);
      }
      let resto = 0;
      for (let k = partes.length - 1; k >= 0; k -= 1) {
        const x = resto * 1e7 + partes[k];
        partes[k] = Math.floor(x / 2);
        resto = x % 2;
      }
      while (partes.length > 1 && !partes[partes.length - 1]) partes.pop();
      const id = partes.map((n, k) => (k === partes.length - 1 ? String(n) : String(n).padStart(7, '0'))).reverse().join('');
      return { tipo, id };
    };
    const ICONES = {
      likes: 'thumbs-up-outline-feed-compact',
      comentarios: 'comment-outline-feed-compact',
      reposts: 'arrows-swap-outline-feed-compact',
    };
    const contadores = (card) => {
      const icones = Object.entries(ICONES).map(([campo, id]) => [campo, card.querySelector(`svg[id="${id}"]`)]);
      const achados = icones.map(([, svg]) => svg).filter((x) => x);
      const lidos = {};
      icones.forEach(([campo, svg]) => {
        const outros = achados.filter((s) => s !== svg);
        if (!svg || !outros.length) { lidos[campo] = null; return; }
        let no = svg;
        let folha;
        while (!folha && !outros.some((s) => no.parentElement.contains(s))) {
          no = no.parentElement;
          folha = [...no.querySelectorAll('*')].find((e) => !e.children.length && numero(e.textContent) !== null);
        }
        lidos[campo] = folha ? numero(folha.textContent) : 0;
      });
      let barra = achados.length > 1 ? achados[0].parentElement : null;
      while (barra && !achados.every((s) => barra.contains(s))) barra = barra.parentElement;
      return { lidos, barra };
    };
    cardsNovos.forEach((card, i) => {
      const bruto = card.innerText;
      const linhas = bruto.split('\n').map(limpa);
      const chave = card.querySelector('[componentkey*="-replaceableCommentTools"]')?.getAttribute('componentkey');
      const rels = linhas.filter((l) => REL.test(l));
      if (!chave) {
        if (card.innerText.includes('Anuncie no LinkedIn')) anuncios += 1;
        else avisos.push(`card ${i + 1} sem id (${rels[0] || 'sem data'}): post pulado`);
        return;
      }
      const lido = idDaChave(chave);
      if (!lido) {
        avisos.push(`card ${i + 1} com id que não decodifica (${rels[0] || 'sem data'}): post pulado`);
        return;
      }
      const { lidos, barra } = contadores(card);
      Object.keys(ICONES).filter((campo) => lidos[campo] === null)
        .forEach((campo) => avisos.push(`post ${posts.length + 1}: contador de ${campo} não achado (${rels[0] || 'sem data'})`));
      const rodape = barra ? barra.innerText.trim() : '';
      const corte = rodape ? bruto.lastIndexOf(rodape) : -1;
      const antesDoRodape = corte > -1 ? bruto.slice(0, corte).split('\n').map(limpa) : [];
      const corpo = antesDoRodape.some((l) => REL.test(l)) ? antesDoRodape : linhas;
      const ini = corpo.findIndex((l) => REL.test(l));
      let fim = corpo.findIndex((l, k) => k > ini && /^…\s?mais$/.test(l));
      if (fim === -1) fim = corpo.length;
      const cortado = /^…\s?mais$/.test(corpo[fim] || '');
      const texto = corpo.slice(ini + 1, fim).join('\n').replace(/\n{3,}/g, '\n\n').trim();
      const documento = linhas.some((l) => /^\d+ páginas$/.test(l));
      const formato = rels.length > 1 ? 'reshare'
        : card.querySelector('video') ? 'video'
        : documento ? 'carrossel'
        : [...card.querySelectorAll('img')].some((im) => im.width >= 300) ? 'imagem'
        : 'texto';
      posts.push({
        tipo: lido.tipo, id: lido.id, data: dataDoId(lido.id).toISOString(), dataRel: rels[0] || null, formato, texto,
        texto_cortado: cortado,
        vaga: !!card.querySelector('a[href*="/jobs/view/"]'),
        hashtags: texto.match(/#[\p{L}\p{N}_]+/gu) || [],
        link: card.querySelector('a[href*="lnkd.in"]')?.href || null,
        ...lidos,
      });
    });
  } else {
    estrutura = 'data-urn';
    const itens = [...document.querySelectorAll('.occludable-update')];
    const vazios = itens.filter((e) => !e.querySelector('[data-urn]')).length;
    cards = itens.length - vazios;
    if (vazios) avisos.push(`${vazios} card(s) ainda sem conteúdo: role até eles e rode de novo`);
    document.querySelectorAll('[data-urn]').forEach((e) => {
      const m = e.getAttribute('data-urn').match(/^urn:li:(activity|ugcPost):(\d+)$/);
      if (e.parentElement.closest('[data-urn]')) return;
      if (!m) { anuncios += 1; return; }
      const social = limpa(e.querySelector('.social-details-social-counts')?.innerText).replace(/\s+/g, ' ');
      const conta = (re) => numero((social.match(re) || [])[1] || '0') || 0;
      const tem = (s) => !!e.querySelector(s);
      posts.push({
        tipo: m[1], id: m[2], data: dataDoId(m[2]).toISOString(),
        dataRel: limpa((e.querySelector('.update-components-actor__sub-description')?.innerText || '').split('•')[0]),
        formato: tem('video, .update-components-linkedin-video') ? 'video'
          : tem('.document-s-container, [data-test-document-entity]') ? 'carrossel'
          : tem('.update-components-article') ? 'artigo'
          : tem('.update-components-image img') ? 'imagem' : 'texto',
        texto: limpa(limpa(e.querySelector('.update-components-text, .feed-shared-update-v2__description')?.innerText)
          .replace(/^hashtag\n/gm, '').replace(/…\s?mais$/, '')),
        texto_cortado: false,
        vaga: tem('a[href*="/jobs/view/"]'),
        hashtags: [...e.querySelectorAll('a[href*="HASH_TAG"], a[href*="/hashtag/"]')].map((a) => limpa(a.innerText.split('\n').pop())),
        link: e.querySelector('a[href*="lnkd.in"], .update-components-article__link')?.href || null,
        likes: conta(/^(\d[\d.,]*(?: mil| mi)?)(?= \d|$)/),
        comentarios: conta(/(\d[\d.,]*(?: mil| mi)?) comentários?/),
        reposts: conta(/(\d[\d.,]*(?: mil| mi)?) compartilhamentos?/),
      });
    });
  }

  if (cards !== posts.length + anuncios) {
    avisos.push(`${cards} cards na página, ${posts.length} posts e ${anuncios} anúncios lidos: a conta não fecha`);
  }
  posts.forEach((p, i) => {
    if (i && p.data > posts[i - 1].data) avisos.push(`post ${i + 1} é mais novo que o post ${i}: fixado, ou a ordem não é Recentes`);
  });
  const seg = document.body.innerText.match(/(\d[\d.,]*)\s*(mil|mi)?\s+seguidores/);
  let escopo = 'so_leitura';
  try {
    window.__garimpo = posts;
    if (window.__garimpo === posts) escopo = 'gravavel';
  } catch (e) {}
  if (TEXTOS.length) {
    return {
      escopo,
      textos: TEXTOS.map((n) => {
        const p = posts[n - 1];
        return p ? { n, id: sep(p.id), texto_chars: p.texto.length, pedacos: p.texto.match(/[\s\S]{1,850}/g) || [] } : { n, id: null };
      }),
    };
  }
  return {
    escopo, estrutura, cards, anuncios, avisos,
    seguidores: seg ? numero(`${seg[1]} ${seg[2] || ''}`) : null,
    seguidores_arredondado: !!(seg && seg[2]),
    posts: posts.map((p, i) => ({
      n: i + 1, tipo: p.tipo, id: sep(p.id), dia: dataDoId(p.id).toLocaleDateString('sv'), dataRel: p.dataRel, formato: p.formato,
      texto_chars: p.texto.length, texto_cortado: p.texto_cortado, vaga: p.vaga,
      likes: p.likes, comentarios: p.comentarios, reposts: p.reposts, link: p.link, hashtags: p.hashtags,
    })),
  };
})()
```

O retorno traz `escopo`, `estrutura`, `cards`, `anuncios`, `avisos`, `seguidores` e um resumo por post, na ordem da tela. A primeira linha do bloco, `const TEXTOS = [];`, fica vazia em toda extração dos passos 6 e 7; ela só muda para ler o texto inteiro, como diz o item do texto abaixo. Use cada parte assim:

- `id`: ferramentas de navegação bloqueiam sequência longa de dígitos (o adaptador diz qual), então o `id` vem com `_` a cada 4. Tire os `_`. O `post_id` é `urn:li:<tipo>:<id>` e o `url` é `https://www.linkedin.com/feed/update/<post_id>/`, nos dois tipos.
- O texto: ferramentas de navegação cortam valor acima de uns 1.000 caracteres, então o resumo traz só `texto_chars`, e o texto sai em pedaços de até 850. O `escopo` diz por onde ler:
  - `"gravavel"`: o bloco guardou os posts na página. Leia cada um com `window.__garimpo[<n - 1>].texto.match(/[\s\S]{1,850}/g)`.
  - `"so_leitura"`: nada fica guardado entre chamadas. Rode o bloco de novo com os números dos posts na primeira linha, por exemplo `const TEXTOS = [1, 2, 3];`. Ele relê a página e devolve só `escopo` e `textos`, um item por número com `n`, `id`, `texto_chars` e `pedacos`. Confira que cada `id` é o do resumo; se não for, a página mudou: extraia de novo com `TEXTOS = []`. Item com `id: null` é número que não existe nesta leitura.

  Junte os pedaços na ordem e confira que o total tem `texto_chars` caracteres. Menos que isso é retorno cortado: peça menos posts por vez em `TEXTOS`. Com `texto_cortado: true`, o card só tinha o trecho antes do "… mais": abra o `url` do post e leia o texto inteiro de lá.
- `dia`: é o `data` do `posts.json`. Ele sai do id, que é um Snowflake (`id >> 22` são os milissegundos desde 1970), no fuso do navegador. `dataRel` é o rótulo da tela e serve para conferir.
- `formato`: na estrutura `data-urn` o JS devolve `texto`, `imagem`, `carrossel`, `video` ou `artigo`; na `componentkey`, `texto`, `imagem`, `carrossel`, `video` ou `reshare`. Os outros valores dependem de você olhar o post, pela coluna "Como reconhecer" de `taxonomias.md`. `vaga: true` marca post com link de vaga.
- `likes`, `comentarios` e `reposts`: já vêm em número. Na `data-urn`, contador ausente na tela é `0`. Na `componentkey`, o JS procura o número no grupo do próprio ícone: ícone sem número é `0`, e ícone que o JS não acha vem `null`, com aviso.
- `seguidores`: o LinkedIn arredonda ("6 mil", "1,1 mi"). O JS devolve o número convertido e `seguidores_arredondado`, e os dois vão para o `meta.json` (`schema-post.md`).
- Página global: ela mostra os posts do mercado da conta que olha (português, inglês, alemão). Registre o `idioma` do que veio.

### Avisos do extrator

| Aviso | O que fazer |
|---|---|
| `N card(s) ainda sem conteúdo` | role até o fim da lista carregada e rode a extração de novo |
| `card N sem id` ou `com id que não decodifica` | é um post pulado: leia esse card pela árvore da página (intenção `ler-pagina`), grave o post à mão se for da empresa e conte na `nota` do `meta.json`. O formato do id mudou: avise o comercial que este arquivo precisa de atualização |
| `a conta não fecha` | algum card não virou post nem anúncio: ache qual pela ordem da tela e trate como post pulado |
| `post N: contador de <campo> não achado` | leia esse número no card do post N na tela e grave-o no `posts.json`. Grave o número lido, nunca `0` nem `null` no lugar: o `metricas.js` lê `null` como zero, e o post entraria na média com um contador falso. Confira também o fim do texto desse post, que sem a barra de contadores pode trazer números do rodapé. Se o aviso vier em todos os posts, o ícone mudou: avise o comercial que este arquivo precisa de atualização |
| `post N é mais novo que o post N-1` | post fixado no topo: siga. Sem post fixado, a ordenação não pegou: refaça o passo 5 |

## Data relativa da tela

O `dia` do post sai do id (ver Extração). O rótulo relativo só confere a tela, e nele o sufixo engana:

| Sufixo PT | Significa |
|---|---|
| `min` | minutos |
| `h` | horas |
| `d` | dias |
| `sem` | semanas |
| `m`, `mês`, `meses` | **meses** |
| `a`, `ano`, `anos` | anos |

"11 m" são 11 meses; minutos é "min". Se o rótulo e o `dia` discordarem, vale o `dia`.

## Tabela de erros

| Sintoma | Ação |
|---|---|
| Ferramenta de navegação ausente ou nenhum navegador conectado | não é erro de página: invoque a `navegador` (intenção `invocar-skill`), que conduz a instalação e a conexão |
| Comercial diz que a página abriu no navegador errado | refaça a escolha pela `navegador` |
| Página pede login ou mostra authwall | a sessão caiu: pare, peça o login e retome quando ele avisar |
| Página existe mas não tem aba "Publicações" | página não gerenciada: `meta.json` com `"status": "pagina_nao_gerenciada"`, e siga para a próxima empresa |
| Feed não carrega mais posts ao rolar | chegou ao fim disponível: pare e catalogue o que tem |
| Zero posts na janela | `meta.json` com `"status": "sem_posts"` e a nota; silêncio é sinal e entra no `_summary.md` |
| Empresa com pouquíssimos posts (<5 na janela) | catalogue o que tem e sinalize "amostra insuficiente" no perfil |
| Screenshot falha ou dá timeout na mesma aba | não repita a mesma captura: siga com a leitura da página (intenção `ler-pagina`) e marque `screenshot: null` |
| Sinal de rate-limit (captcha, "atividade incomum") | **pare a sessão na hora**, sem insistir; avise o comercial e feche com o que já está em disco |

## Slug e ID

O slug vem da URL `linkedin.com/company/<slug>` e pode mudar num rebranding; o ID numérico (5-9 dígitos) não muda. A lista (`lista.md`) põe os dois na linha de `selection.md`. Se o slug der 404, tente `https://www.linkedin.com/company/<id>/posts/`. Sem id na linha (`—`) e com o slug falhando, registre `"status": "erro_navegacao"` e peça o link da página ao comercial no fim da rodada.
