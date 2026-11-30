// dom-de-teste.js: o DOM sintético e os dois ambientes em que os testes rodam os blocos JS de leitura das
// references (o extracao.test.js da acompanhar e o comentarios.test.js da prospectar). Não é teste: é a
// peça que os dois usam. Node >= 18, sem dependência.
// O innerText aqui é aproximado: elemento de bloco quebra linha, inline emenda, <br> quebra linha.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const BLOCO = new Set(['body', 'main', 'div', 'p', 'li', 'ul', 'section', 'article', 'header', 'footer']);
const QUEBRA = '\u0000';

class El {
  constructor(tag, attrs, nodes) {
    this.tag = tag;
    this.attrs = attrs || {};
    this.nodes = [];
    this.parentElement = null;
    nodes.flat().filter((n) => n !== null && n !== undefined && n !== false).forEach((n) => {
      if (n instanceof El) n.parentElement = this;
      this.nodes.push(n);
    });
  }

  get tagName() { return this.tag.toUpperCase(); }
  get children() { return this.nodes.filter((n) => n instanceof El); }
  get textContent() { return this.nodes.map((n) => (n instanceof El ? n.textContent : n)).join(''); }
  get innerText() {
    return renderiza(this).replace(new RegExp(`^${QUEBRA}+|${QUEBRA}+$`, 'g'), '').replace(new RegExp(`${QUEBRA}+`, 'g'), '\n');
  }
  get width() { return Number(this.attrs.width) || 0; }
  get href() { return this.attrs.href; }
  getAttribute(nome) { return nome in this.attrs ? String(this.attrs[nome]) : null; }
  contains(outro) {
    for (let no = outro; no; no = no.parentElement) if (no === this) return true;
    return false;
  }
  descendentes() { return this.children.flatMap((c) => [c, ...c.descendentes()]); }
  querySelectorAll(seletor) {
    const lista = seletor.split(',').map(analisa);
    return this.descendentes().filter((e) => lista.some((s) => casa(e, s)));
  }
  querySelector(seletor) { return this.querySelectorAll(seletor)[0] || null; }
  closest(seletor) {
    const lista = seletor.split(',').map(analisa);
    for (let no = this; no; no = no.parentElement) if (lista.some((s) => casa(no, s))) return no;
    return null;
  }
}

function renderiza(n) {
  if (!(n instanceof El)) return n;
  if (n.tag === 'br') return '\n';
  const dentro = n.nodes.map(renderiza).join('');
  return BLOCO.has(n.tag) ? `${QUEBRA}${dentro}${QUEBRA}` : dentro;
}

function analisa(seletor) {
  return seletor.trim().split(/\s+/).map((parte) => {
    const comp = { tag: null, classes: [], attrs: [] };
    const re = /(\*|[a-z][a-z0-9]*)|\.([\w-]+)|\[([\w-]+)(?:([\^*]?=)(?:"([^"]*)"|([^\]]*)))?\]/giy;
    let m;
    while (re.lastIndex < parte.length && (m = re.exec(parte))) {
      if (m[1]) comp.tag = m[1] === '*' ? null : m[1].toLowerCase();
      else if (m[2]) comp.classes.push(m[2]);
      else comp.attrs.push({ nome: m[3], op: m[4] || null, valor: m[5] !== undefined ? m[5] : m[6] });
    }
    if (re.lastIndex !== parte.length) throw new Error(`seletor que o DOM de teste não entende: ${parte}`);
    return comp;
  });
}

function casaComposto(e, comp) {
  if (comp.tag && e.tag !== comp.tag) return false;
  const classes = (e.attrs.class || '').split(/\s+/);
  if (!comp.classes.every((c) => classes.includes(c))) return false;
  return comp.attrs.every(({ nome, op, valor }) => {
    const v = e.getAttribute(nome);
    if (v === null) return false;
    if (!op) return true;
    if (op === '=') return v === valor;
    if (op === '^=') return v.startsWith(valor);
    return v.includes(valor);
  });
}

function casa(e, partes) {
  if (!casaComposto(e, partes[partes.length - 1])) return false;
  let no = e.parentElement;
  for (let i = partes.length - 2; i >= 0; i -= 1) {
    while (no && !casaComposto(no, partes[i])) no = no.parentElement;
    if (!no) return false;
    no = no.parentElement;
  }
  return true;
}

const h = (tag, attrs, ...nodes) => new El(tag, attrs, nodes);

// O bloco ```js da seção "## <titulo>" de um arquivo .md.
function bloco(arquivo, titulo) {
  const secao = fs.readFileSync(arquivo, 'utf8').split(/^## /m).find((s) => s.startsWith(`${titulo}\n`));
  const m = secao && secao.match(/```js\n([\s\S]*?)\n```/);
  if (!m) throw new Error(`bloco \`\`\`js de "## ${titulo}" não achado em ${path.basename(arquivo)}`);
  return m[1];
}

// O que existe no escopo em que o Codex Desktop roda JavaScript na página (page.playwright.evaluate, "read-only
// page scope"), medido por sonda em 2026-11-26. Faltam lá, entre outros: parseFloat, parseInt, BigInt, Uint8Array,
// atob e globalThis. O bloco roda aqui só com esta lista, para um global novo quebrar no teste e não no Codex.
const GLOBAIS_DO_CODEX = ['Number', 'Math', 'Date', 'JSON', 'String', 'Array', 'Object', 'RegExp', 'Set', 'Map',
  'isNaN', 'setTimeout', 'Promise', 'console', 'window', 'document'];

// O que nenhum bloco ```js pode citar, porque o escopo do Codex Desktop não tem.
const FALTAM_NO_CODEX = /\b(parseFloat|parseInt|BigInt|Uint8Array|atob|globalThis|Boolean|location|encodeURIComponent|decodeURIComponent)\b|\b\d+n\b/;

// Os dois ambientes. No Codex, medido em 2026-11-26: só os GLOBAIS_DO_CODEX, `window` não aceita propriedade nova
// ("Cannot add property __garimpo, object is not extensible", a mensagem do V8 em modo estrito, por isso o bloco
// roda estrito aqui) e os elementos não têm `click`. No comum, os globais do Node, `window` gravável e `click`.
const AMBIENTES = {
  comum: { estrito: false, soGlobaisDoCodex: false, window: () => ({}), clica: true },
  codex: { estrito: true, soGlobaisDoCodex: true, window: () => Object.preventExtensions({}), clica: false },
};

// As esperas dos blocos não importam no DOM de fixture, que muda na hora do clique.
const semEspera = (fn) => { setImmediate(fn); };

// Roda o bloco `js` com `body` (e `head`, com as meta tags) no ambiente `nome`. Devolve o retorno do bloco e o
// que ele gravou em window.__garimpo, os dois passados por JSON como a ferramenta do navegador faz.
async function roda(js, body, nome, head = null) {
  const amb = AMBIENTES[nome];
  const window = amb.window();
  const raiz = h('html', {}, head, body);
  const document = { body, querySelectorAll: (s) => raiz.querySelectorAll(s), querySelector: (s) => raiz.querySelector(s) };
  const ctx = vm.createContext({ document, window, setTimeout: semEspera });
  if (amb.soGlobaisDoCodex) {
    vm.runInContext(
      `(() => { const fica = new Set(${JSON.stringify(GLOBAIS_DO_CODEX)});
        for (const nome of Object.getOwnPropertyNames(globalThis)) if (!fica.has(nome)) { try { delete globalThis[nome]; } catch (e) {} } })()`,
      ctx,
    );
  }
  const retorno = await vm.runInContext(`(async () => { ${amb.estrito ? "'use strict';" : ''} return ${js}; })()`, ctx);
  return JSON.parse(JSON.stringify({ retorno, completos: window.__garimpo }));
}

// Roda os casos registrados e sai com 1 se algum falhou.
async function rodarCasos(casos) {
  let falhas = 0;
  for (const { nome, fn } of casos) {
    try {
      await fn();
      console.log(`ok: ${nome}`);
    } catch (e) {
      falhas += 1;
      console.log(`FALHA: ${nome}\n  ${(e.stack && e.name !== 'AssertionError' ? `${e.name}: ${e.message}` : e.message).split('\n').join('\n  ')}`);
    }
  }
  console.log(`${casos.length - falhas} de ${casos.length} casos passaram`);
  process.exitCode = falhas ? 1 : 0;
}

module.exports = { El, h, bloco, roda, rodarCasos, AMBIENTES, GLOBAIS_DO_CODEX, FALTAM_NO_CODEX };
