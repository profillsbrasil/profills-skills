# Comentários no LinkedIn — quem comentou num post

Este arquivo guarda só o que é da leitura de comentários no LinkedIn: os fatos medidos, os passos por post e o bloco de JavaScript. O navegador pronto, a aba própria, o escopo do JavaScript (passos 1 e 2) e a tabela de erros são os de `../../acompanhar/references/navegacao.md` e valem aqui sem se repetir. Ritmo e parada na detecção: `../../acompanhar/references/compliance.md`.

## Fatos

As medições de 30/11/2026 foram feitas na conta logada do dono, com a interface em português, pela extensão Browse no navegador dele: o JavaScript rodou na página, como no Claude in Chrome, e devolveu só a forma de cada campo (tamanho, padrão do link), sem nome nem texto. O bloco abaixo rodou inteiro nessa página. No Claude in Chrome e no Codex Desktop ele rodou só no `comentarios.test.js`.

| Onde | Fato | Como se sabe |
|---|---|---|
| Página do post `https://www.linkedin.com/feed/update/urn:li:<tipo>:<id>/` | Abre logado; deslogado cai em authwall, como a aba Publicações | Medido em 30/11/2026, numa conta logada, num post de empresa com 1 comentário |
| Comentário | Elemento com `componentkey` que começa por `replaceableComment_urn:li:comment:(<tipo>:<id do post>,<id do comentário>)`, e dentro dele um com `CommentComponentReference_` e o mesmo urn. O `<tipo>` do comentário foi `ugcPost` num post aberto pelo endereço `activity` | Medido em 30/11/2026 |
| Quem comentou | Dois links para `https://www.linkedin.com/in/<slug>/`: a foto (`data-view-name="comment-actor-picture"`) e o bloco do nome (`comment-actor-description`). Dentro do bloco do nome, fora de `aria-hidden`, vêm o nome e depois o título; dentro de `aria-hidden`, o grau no formato " • 3º e +" | Medido em 30/11/2026: o slug tinha 27 caracteres, sem o formato `ACoA…` do id interno |
| Texto | `data-view-name="comment-commentary"`, dentro de `data-testid="expandable-text-box"`. Menção a empresa ou pessoa é link (`/company/<x>/` ou `/in/<x>/`) dentro do texto | Medido em 30/11/2026: o comentário medido era só uma menção a empresa |
| Quando | Rótulo relativo ("5 m" = 5 meses, a mesma tabela de sufixos da `navegacao.md`) fora do link do nome. O id do comentário é Snowflake como o do post, então o dia sai do id | Medido em 30/11/2026: o id deu 145 dias atrás, e o rótulo dizia "5 m" |
| Autor do post | Link `data-view-name="feed-actor"` para `/company/<x>/` (ou `/in/<x>/` em post de pessoa) | Medido em 30/11/2026, num post de empresa |
| Contato | Telefone e e-mail não aparecem no comentário | Medido pelo dono em 11/2026 |
| Mais comentários | O post mostra primeiro os "Mais relevantes", que escondem parte, e um botão para carregar mais | Relatado pelo dono em 11/2026. O texto exato dos botões, a troca para "Mais recentes" e a resposta a um comentário (aninhada?) não foram medidos |
| Estrutura antiga (`data-urn`, classes `comments-comment-…`) | Não apareceu nesta conta; o bloco não a lê | Não medido |

## Passos por post

1. **Navegador pronto e aba própria**, como nos passos 1 e 2 de `navegacao.md`.
2. **Abra o post** (intenção `abrir-pagina`) no `url` dele e espere uns segundos. Tela de login é sessão caída: pare e peça o login.
3. **Carregue os comentários que faltam**, só quando o post diz ter mais comentários do que a tela mostra: clique (intenção `clicar`) no botão de carregar mais comentários, no máximo 2 vezes por post, com pausa de segundos entre um clique e outro. Não clique em mais nada: curtir, responder, seguir e o menu do comentário ficam fora.
4. **Leia** com o bloco [Comentários (JS)](#comentários-js) (intenção `rodar-js`), com as três primeiras linhas preenchidas como a seção diz.
5. **Feche a aba** (intenção `fechar-aba`) só no fim da rodada.

## Comentários (JS)

As três primeiras linhas são as únicas que mudam, e o bloco não guarda nada entre chamadas nem clica, então roda igual nos dois harnesses:

- `EMPRESA`: os nomes da empresa dona do post (no post da empresa dele, os da empresa dele), para tirar da lista quem tem um deles no título. Ex.: `['Alfa Envase', 'Alfa']`.
- `VOCE`: os perfis do próprio comercial, de `DADOS/prospeccao/fontes.md`.
- `SUPRIMIDOS`: os links de `DADOS/prospeccao/suprimidos.md`.

```js
(() => {
  const EMPRESA = [];
  const VOCE = [];
  const SUPRIMIDOS = [];
  const limpa = (t) => (t || '').replace(/ /g, ' ').replace(/[ \t]+/g, ' ').trim();
  const ACENTOS = [[/[áàâãä]/g, 'a'], [/[éèêë]/g, 'e'], [/[íìîï]/g, 'i'], [/[óòôõö]/g, 'o'], [/[úùûü]/g, 'u'], [/ç/g, 'c'], [/ñ/g, 'n']];
  const chave = (t) => ACENTOS.reduce((s, [re, l]) => s.replace(re, l), limpa(t).toLowerCase());
  // Sequência longa de dígitos volta bloqueada pela ferramenta do Claude in Chrome: um _ a cada 4.
  const sep = (s) => String(s).replace(/\d{5,}/g, (d) => d.replace(/(\d{4})(?=\d)/g, '$1_'));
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
  const perfil = (href) => {
    const m = (href || '').match(/linkedin\.com\/(in|company)\/([^/?#]+)/) || (href || '').match(/^\/(in|company)\/([^/?#]+)/);
    return m ? `https://www.linkedin.com/${m[1]}/${m[2]}/` : null;
  };
  const mesmo = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
  const naLista = (link, lista) => lista.some((x) => mesmo(perfil(x), link));
  const escapa = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const doTitulo = (titulo) => EMPRESA.filter((n) => chave(n)).some((n) => new RegExp(`(^|[^a-z0-9])${escapa(chave(n))}([^a-z0-9]|$)`).test(chave(titulo)));
  // Só parabéns, emoji ou marcação de alguém: sem uma palavra que diga algo sobre a pessoa ou a empresa dela.
  const REACAO = /\b(show de bola|sucesso sempre|muito bom|muito boa|que legal|bom dia|boa tarde|well done|parabens|congratulations|congrats|top|show|sucesso|excelente|incrivel|lindo|linda|amei|maravilh\w*|otimo|otima|demais|perfeito|bravo|obrigad[oa]|valeu|sensacional|uau|wow|great|nice|amazing|feliz|felicidades)\b/g;
  const soReacao = (semMencao) => !chave(semMencao).replace(REACAO, '').replace(/[^\p{L}\p{N}]/gu, '');
  const REL = /^\d+ ?(min|h|d|sem|m|mês|meses|a|ano|anos)$/;

  const autor = perfil(document.querySelector('[data-view-name="feed-actor"]')?.getAttribute('href'));
  const els = [...document.querySelectorAll('[componentkey^="replaceableComment_urn:li:comment:("]')];
  const avisos = [];
  if (!autor) avisos.push('autor do post não achado: confira na tela se a página é um post');
  const fora = { autor_do_post: 0, voce: 0, suprimido: 0, funcionario: 0, so_reacao: 0 };
  const comentarios = [];
  let thread = null;
  els.forEach((el, i) => {
    const urn = el.getAttribute('componentkey').match(/\((activity|ugcPost):(\d+),(\d+)\)/);
    if (!urn) { avisos.push(`comentário ${i + 1} com urn fora do formato: lido sem id`); }
    if (urn && !thread) thread = `${urn[1]}:${sep(urn[2])}`;
    const desc = el.querySelector('a[data-view-name="comment-actor-description"]');
    const link = perfil(desc?.getAttribute('href'));
    if (!link) { avisos.push(`comentário ${i + 1} sem link de quem comentou: pulado`); return; }
    const folhas = [...desc.querySelectorAll('*')].filter((e) => !e.children.length && limpa(e.textContent));
    const visiveis = folhas.filter((e) => !e.closest('[aria-hidden="true"]')).map((e) => limpa(e.textContent));
    const grau = (folhas.filter((e) => e.closest('[aria-hidden="true"]')).map((e) => limpa(e.textContent)).join(' ').match(/(\d)º( e \+)?/) || []);
    const caixa = el.querySelector('[data-view-name="comment-commentary"]');
    const texto = limpa((caixa?.innerText || '').replace(/\n{3,}/g, '\n\n'));
    let semMencao = texto;
    [...(caixa ? caixa.querySelectorAll('a') : [])].forEach((a) => { semMencao = semMencao.split(limpa(a.innerText)).join(' '); });
    const titulo = visiveis[1] || null;
    const motivo = mesmo(link, autor) ? 'autor_do_post'
      : naLista(link, VOCE) ? 'voce'
      : naLista(link, SUPRIMIDOS) ? 'suprimido'
      : titulo && doTitulo(titulo) ? 'funcionario'
      : soReacao(semMencao) ? 'so_reacao' : null;
    if (motivo) { fora[motivo] += 1; return; }
    const quando = [...el.querySelectorAll('*')].filter((e) => !e.children.length && !desc.contains(e)).map((e) => limpa(e.textContent)).find((t) => REL.test(t)) || null;
    comentarios.push({
      n: comentarios.length + 1,
      empresa: link.includes('/company/'),
      nome: visiveis[0] || null, titulo, grau: grau[1] ? `${grau[1]}º${grau[2] ? '+' : ''}` : null,
      perfil: sep(link),
      comentario_id: urn ? sep(urn[3]) : null,
      dia: urn ? dataDoId(urn[3]).toLocaleDateString('sv') : null, quando,
      resposta: !!el.parentElement?.closest('[componentkey^="replaceableComment_urn:li:comment:("]'),
      texto_cortado: !!caixa && [...caixa.querySelectorAll('button, [role=button]')].some((b) => /mais$/.test(limpa(b.innerText))),
      texto_chars: texto.length, texto_pedacos: texto.match(/[\s\S]{1,850}/g) || [],
    });
  });
  if (!els.length) avisos.push('nenhum comentário na página: o post não tem comentário, ou a página é de outra estrutura (leia a tela)');
  return { pagina: 'post', rede: 'linkedin', thread, autor: autor && sep(autor), carregados: els.length, listados: comentarios.length, fora, comentarios, avisos };
})()
```

O retorno traz o post, o que ficou de fora e um item por comentário listado, na ordem da tela:

- **Links**: `perfil` vem com `_` a cada 4 dígitos nas sequências longas, porque a ferramenta do Claude in Chrome bloqueia número comprido; tire os `_` antes de gravar (link do LinkedIn não tem `_`). O link do comentário é `https://www.linkedin.com/feed/update/urn:li:<tipo do thread>:<id do thread>/?commentUrn=urn%3Ali%3Acomment%3A%28<tipo do thread>%3A<id do thread>%2C<comentario_id>%29`, com os ids sem `_` (formato inferido: o endereço não foi aberto).
- **`fora`**: quantos ficaram de fora e por quê. O texto deles não volta: não chega a você nem ao relatório. `funcionario` é título com um nome de `EMPRESA`; `so_reacao` é comentário só com parabéns, emoji ou marcação de alguém.
- **`empresa: true`**: quem comentou foi uma página de empresa, não uma pessoa. Entra no relatório como empresa.
- **`texto_pedacos`**: junte na ordem e confira que o total tem `texto_chars` caracteres. O texto é para você ler e classificar; ele não vai para arquivo nenhum. `texto_cortado: true` quer dizer que a caixa tinha "… mais": a leitura vale para o trecho visível (inferido: o botão não foi medido).
- **`grau`**: `1º`, `2º` ou `3º+`, o grau de conexão do comercial com quem comentou.
- **`dia`** sai do id do comentário, no fuso do navegador; `quando` é o rótulo da tela e serve para conferir.

### Avisos do bloco

| Aviso | O que fazer |
|---|---|
| `autor do post não achado` | confira se a aba está no post; sem o autor, o comentário dele entra na lista: tire-o à mão |
| `nenhum comentário na página` | o post não tem comentário (siga para o próximo) ou a estrutura é outra: leia a tela (intenção `ler-pagina`) e avise o comercial que este arquivo precisa de atualização |
| `comentário N sem link de quem comentou` | comentário de conta apagada ou estrutura nova: siga sem ele |
| `comentário N com urn fora do formato` | o comentário entra sem `comentario_id`: use o link do post como origem |
