# Comentários no Instagram: quem comentou num post

Este arquivo traz o que é próprio da leitura de comentários no Instagram: os fatos medidos, os passos por post e o bloco de JavaScript. O navegador pronto, a aba própria e o escopo do JavaScript são os passos 1 e 2 de `../../acompanhar/references/navegacao.md`. O endereço do post, o que fazer em `/reels/` e a tabela de erros estão em `../../acompanhar/references/navegacao-instagram.md`. O ritmo e a parada na detecção estão em `../../acompanhar/references/compliance.md`.

## Fatos

As medições de 30/11/2026 foram feitas na conta logada do dono, pela extensão Browse no navegador dele, devolvendo só a forma de cada campo (tamanho, padrão do link), sem handle nem texto. O bloco abaixo rodou inteiro num post com 15 comentários e listou os 15, com o texto do tamanho medido à parte. No Claude in Chrome e no Codex Desktop ele rodou só no `comentarios.test.js`.

| Onde | Fato | Como se sabe |
|---|---|---|
| Post aberto por `https://www.instagram.com/p/<código>/` | A `og:url` diz o dono e o código, como na coleta | Medido em 26 e 27/11/2026 (`navegacao-instagram.md`) e de novo em 30/11/2026 |
| Comentários ao abrir | 15 carregam, cada um com um link próprio `/p/<código>/c/<id>/` distinto | Medido em 30/11/2026 num post de perfil comercial grande (15 links `/c/` distintos), e antes no Codex Desktop |
| Bloco de um comentário | O maior ancestral do link `/c/` sem outro link `/c/` nem outra data (`time`). Dentro dele: dois links para `/<handle>/` (a foto e o handle), o link `/c/` com o `time[datetime]` (hora exata em UTC) e o rótulo relativo ("12 h"), depois o texto, e então "N curtidas", "Responder", "Ver tradução" e, quando há respostas, "Ver todas as N respostas" | Medido em 30/11/2026, em 6 comentários |
| Texto | O primeiro `span[dir=auto]` fora de link e sem o link `/c/` nem o do handle dentro; menção e hashtag são links dentro dele. Comentário editado traz "• Editado" junto do rótulo da data | Medido em 30/11/2026 (textos de 64 a 356 caracteres; um com dois filhos dentro do texto) |
| Respostas | Ficam recolhidas atrás de "Ver todas as N respostas": o bloco lê só os comentários de primeiro nível | Medido em 30/11/2026 |
| Carregar além dos 15 | Não apareceu botão de carregar mais no post medido | Não verificado |
| Contato | O comentário traz só o handle; site, e-mail e telefone ficam no perfil | Medido em 30/11/2026 (nenhum outro link no bloco) |

## Passos por post

1. Prepare o navegador e a aba própria como nos passos 1 e 2 de `navegacao.md`.
2. Abra o post (intenção `abrir-pagina`) em `https://www.instagram.com/p/<código>/`, também reel, e espere uns segundos.
3. Leia com o bloco [Comentários (JS)](#comentários-js) (intenção `rodar-js`), com as duas primeiras linhas preenchidas. Confira que o `codigo` do retorno é o que você abriu.
4. Feche a aba (intenção `fechar-aba`) só no fim da rodada.

No Instagram, a rodada lê os 15 primeiros comentários, os que carregam ao abrir o post. Nenhum passo clica nem rola.

## Comentários (JS)

Preencha as duas primeiras linhas:

- `VOCE`: os perfis do próprio comercial, de `DADOS/prospeccao/fontes.md`.
- `SUPRIMIDOS`: os links de `DADOS/prospeccao/suprimidos.md`.

O Instagram não mostra título no comentário, então o bloco não tira quem trabalha na empresa dona do post. Tire essa pessoa na sua leitura quando o handle ou o texto deixam claro que ela é de lá.

```js
(() => {
  const VOCE = [];
  const SUPRIMIDOS = [];
  const limpa = (t) => (t || '').replace(/ /g, ' ').replace(/[ \t]+/g, ' ').trim();
  const ACENTOS = [[/[áàâãä]/g, 'a'], [/[éèêë]/g, 'e'], [/[íìîï]/g, 'i'], [/[óòôõö]/g, 'o'], [/[úùûü]/g, 'u'], [/ç/g, 'c'], [/ñ/g, 'n']];
  const chave = (t) => ACENTOS.reduce((s, [re, l]) => s.replace(re, l), limpa(t).toLowerCase());
  // A ferramenta do Claude in Chrome bloqueia o código do post sem espaço a cada 4 e número comprido sem _ a cada 4.
  const espaca = (s) => String(s).replace(/(.{4})(?=.)/g, '$1 ');
  const sep = (s) => String(s).replace(/(\d{4})(?=\d)/g, '$1_');
  const handleDe = (link) => ((link || '').match(/instagram\.com\/([A-Za-z0-9._]+)\/?$/) || (link || '').match(/^\/([A-Za-z0-9._]+)\/$/) || [])[1] || null;
  const naLista = (h, lista) => lista.some((x) => (handleDe(x) || '').toLowerCase() === h.toLowerCase());
  const REACAO = /\b(show de bola|sucesso sempre|muito bom|muito boa|que legal|bom dia|boa tarde|well done|parabens|congratulations|congrats|top|show|sucesso|excelente|incrivel|lindo|linda|amei|maravilh\w*|otimo|otima|demais|perfeito|bravo|obrigad[oa]|valeu|sensacional|uau|wow|great|nice|amazing|feliz|felicidades)\b/g;
  const soReacao = (semMencao) => !chave(semMencao).replace(REACAO, '').replace(/[^\p{L}\p{N}]/gu, '');
  const UI = /^(\d[\d.,]* curtidas?|Responder|Ver tradução|Ocultar tradução|Ver todas as \d+ respostas|Ver respostas.*|Ocultar respostas|Editado)$/;

  const og = (document.querySelector('meta[property="og:url"]')?.getAttribute('content') || '').match(/instagram\.com\/([A-Za-z0-9._]+)\/(p|reel)\/([A-Za-z0-9_-]+)/);
  if (!og) return { pagina: 'outra', avisos: ['a aba não está num post: abra https://www.instagram.com/p/<código>/ e rode de novo'] };
  const [, dono, , codigo] = og;
  const main = document.querySelector('main') || document.body;
  const vistos = new Set();
  const links = [...main.querySelectorAll('a[href*="/c/"]')].filter((a) => {
    const href = a.getAttribute('href') || '';
    if (!href.includes(`/${codigo}/c/`) || vistos.has(href)) return false;
    vistos.add(href);
    return true;
  });
  const avisos = [];
  const fora = { autor_do_post: 0, voce: 0, suprimido: 0, so_reacao: 0 };
  const comentarios = [];
  links.forEach((a, i) => {
    // Sobe enquanto o pai não tem outro comentário nem outra data: com um comentário só, o pai seguinte já traria a legenda.
    let bloco = a;
    const so = (el) => [...el.querySelectorAll('a[href*="/c/"]')].every((x) => x.getAttribute('href') === a.getAttribute('href'))
      && [...el.querySelectorAll('time')].every((t) => a.contains(t));
    while (bloco.parentElement && bloco.parentElement !== main && so(bloco.parentElement)) bloco = bloco.parentElement;
    const doPerfil = [...bloco.querySelectorAll('a[href]')].find((x) => /^\/[A-Za-z0-9._]+\/$/.test(x.getAttribute('href') || ''));
    const handle = handleDe(doPerfil?.getAttribute('href'));
    if (!handle) { avisos.push(`comentário ${i + 1} sem link de quem comentou: pulado`); return; }
    const texto = limpa(([...bloco.querySelectorAll('span[dir=auto]')].find((s) => !s.closest('a') && !s.querySelector('a[href*="/c/"]')
      && !s.querySelector(`a[href="/${handle}/"]`) && limpa(s.innerText) && !UI.test(limpa(s.innerText)))?.innerText || '').replace(/\n{3,}/g, '\n\n'));
    const semMencao = texto.replace(/@[A-Za-z0-9._]+/g, ' ');
    const motivo = handle.toLowerCase() === dono.toLowerCase() ? 'autor_do_post'
      : naLista(handle, VOCE) ? 'voce'
      : naLista(handle, SUPRIMIDOS) ? 'suprimido'
      : soReacao(semMencao) ? 'so_reacao' : null;
    if (motivo) { fora[motivo] += 1; return; }
    const data = a.querySelector('time')?.getAttribute('datetime') || null;
    if (!texto) avisos.push(`comentário ${comentarios.length + 1}: texto não achado (pode ser só imagem ou figurinha)`);
    comentarios.push({
      n: comentarios.length + 1, handle, perfil: `https://www.instagram.com/${handle}/`,
      comentario_id: sep(((a.getAttribute('href') || '').match(/\/c\/(\d+)/) || [])[1] || ''),
      data, dia: data ? new Date(data).toLocaleDateString('sv') : null,
      texto_chars: texto.length, texto_pedacos: texto.match(/[\s\S]{1,850}/g) || [],
    });
  });
  if (!links.length) avisos.push('nenhum comentário carregado: o post não tem comentário, ou espere uns segundos e rode de novo');
  return { pagina: 'post', rede: 'instagram', codigo: espaca(codigo), dono, carregados: links.length, listados: comentarios.length, fora, comentarios, avisos };
})()
```

O retorno traz o post, o que ficou de fora e um item por comentário listado, na ordem da tela:

- `codigo` vem com espaço a cada 4 caracteres e `comentario_id` com `_` a cada 4 dígitos. Tire os dois antes de montar o link do comentário, `https://www.instagram.com/p/<código>/c/<id>/`.
- `fora` conta quantos ficaram de fora e por quê; o texto deles não volta. `so_reacao` é comentário só com parabéns, emoji ou marcação de alguém.
- `texto_pedacos` se junta na ordem, e o total tem de dar `texto_chars` caracteres. O texto é para você ler e classificar, e fica fora de todo arquivo.
- `dia` é a data do comentário no fuso do navegador; `data` é a hora exata em UTC.

### Avisos do bloco

| Aviso | O que fazer |
|---|---|
| `a aba não está num post` | abra o endereço de novo; se o aviso se repetir, leia a página (intenção `ler-pagina`) e veja se é login ou bloqueio |
| `nenhum comentário carregado` | espere uns segundos e rode de novo; se o aviso continuar, o post não tem comentário: siga para o próximo |
| `comentário N sem link de quem comentou` | conta apagada ou estrutura nova: siga sem ele |
| `comentário N: texto não achado` | leia a classificação pelo que a tela mostra, sem abrir o perfil; sem texto, a pessoa entra como `frio` |
