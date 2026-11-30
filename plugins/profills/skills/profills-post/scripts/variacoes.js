#!/usr/bin/env node
/*
 * variacoes.js — a página de variações da profills-post: um HTML autocontido, sem servidor, que
 * abre como arquivo local. Cada rede tem os cards no formato do feed e, ao lado, a tabela que
 * compara as variações. Não há edição na página: cada card tem Copiar, e a escolha é a letra no chat.
 *
 * Uso: node scripts/variacoes.js <DADOS/drafts/<data>-<tema-slug>/variacoes.json>
 * Grava, na pasta do JSON, o variacoes.html (a página) e o variacoes.md (o registro em texto),
 * e devolve em stdout um JSON com os caminhos e as contagens de cada variação.
 * Exit 0 = gravou · 2 = erro de uso ou JSON inválido (a lista de erros vai no stderr).
 *
 * O JSON de entrada:
 *   { "tema": "...", "autor": {"nome", "iniciais", "descricao"},
 *     "redes": [ { "rede": "linkedin"|"instagram", "autor"?: {...}, "escolhida"?: "B",
 *                  "variacoes": [ { "letra": "A", "angulo", "hook_tipo", "cta", "porque",
 *                                   "texto",            // o que ele cola, hashtags incluídas
 *                                   "midia"?: { "tipo", "descricao", "slides"?: [{"titulo", "texto"}] } } ] } ] }
 * As letras são únicas na página inteira (LinkedIn A-C e Instagram D-F, por exemplo), para a letra
 * dita no chat apontar uma variação só. No Instagram a mídia é obrigatória; no LinkedIn, sem mídia
 * o post é só texto. Os limites de cada rede vêm do checar-formato.js (REDES), a fonte única.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { REDES } = require('./checar-formato.js');

// Os valores fechados de moldes.md (ângulo, hook com a família, CTA), com o rótulo que a página mostra.
const ROTULOS = {
  angulo: {
    dado: 'Dado', contrarian: 'Contra a corrente', 'previmos-isso': 'A gente avisou', 'historia-cliente': 'História de cliente',
    insider: 'Bastidor', trend: 'Tendência', 'founder-pov': 'Visão do dono',
  },
  hook: {
    'curiosity-gap': ['Curiosidade', 'intelectual'], 'bold-claim': ['Afirmação ousada', 'intelectual'], contrast: ['Contraste', 'intelectual'],
    'first-person-confession': ['Confissão', 'de cena'], relatability: ['Identificação', 'de cena'], countdown: ['Contagem', 'de cena'],
    question: ['Pergunta', 'direto ao leitor'], 'proof-first': ['Prova primeiro', 'direto ao leitor'],
  },
  cta: { pergunta: 'Faz uma pergunta', posicionamento: 'Pede opinião', compartilhamento: 'Pede para marcar alguém', salvamento: 'Pede para salvar' },
};

// Tipos de mídia por rede, com os valores da taxonomia de formato da profills-garimpo.
const MIDIAS = { linkedin: ['imagem', 'carrossel', 'video'], instagram: ['imagem', 'carrossel', 'video', 'reel'] };

const contarHashtags = (texto) => (texto.match(/(?<![\p{L}\p{N}_&])#[\p{L}\p{N}_]+/gu) || []).length;

/*
 * Onde o feed corta o texto com o "…mais": nos primeiros hook_max caracteres ou na corte_linhas-ésima
 * quebra de linha, o que vier antes. Corte por caractere recua para o último espaço (sem partir
 * palavra) e nunca parte um [campo] ao meio. Devolve -1 quando o texto inteiro aparece sem "mais".
 */
function acharCorte(texto, regra) {
  let fim = Math.min(texto.length, regra.hook_max);
  let porLinha = false;
  for (let i = 0, quebras = 0; i < fim; i += 1) {
    if (texto[i] === '\n' && ++quebras >= regra.corte_linhas) { fim = i; porLinha = true; break; }
  }
  if (!texto.slice(fim).trim()) return -1;
  let corte = fim;
  if (!porLinha) {
    const espaco = Math.max(texto.lastIndexOf(' ', fim), texto.lastIndexOf('\n', fim));
    if (espaco > fim * 0.5) corte = espaco;
  }
  const abre = texto.lastIndexOf('[', corte);
  if (abre > -1 && texto.indexOf(']', abre) >= corte) corte = abre;
  return corte;
}

function medir(texto, regra) {
  const paragrafos = texto.split(/\n[ \t]*\n/);
  const hook = (paragrafos.length > 1 ? paragrafos[0] : texto.split('\n')[0]).trim();
  return {
    chars: texto.length,
    hook_chars: hook.length,
    hook_cabe: hook.length <= regra.hook_max,
    acima_do_teto: texto.length > regra.corpo_teto,
    corte: acharCorte(texto, regra),
    campos: (texto.match(/\[[^\]\n]{1,80}\]/g) || []).length,
    hashtags: contarHashtags(texto),
  };
}

/* ------------------------------------------------------------------ entrada */

function validar(dados) {
  const erros = [];
  if (!dados || typeof dados !== 'object') return ['o arquivo não é um objeto JSON'];
  if (!String(dados.tema || '').trim()) erros.push('tema faltando');
  const redes = Array.isArray(dados.redes) ? dados.redes : [];
  if (redes.length < 1 || redes.length > 2) erros.push(`redes tem ${redes.length} blocos; o esperado é 1 ou 2`);
  const letras = new Set();
  const vistas = new Set();
  redes.forEach((bloco, ri) => {
    const onde = `redes[${ri}]`;
    const regra = REDES[bloco.rede];
    if (!regra) { erros.push(`${onde}.rede "${bloco.rede}" não é ${Object.keys(REDES).join(' nem ')}`); return; }
    if (vistas.has(bloco.rede)) erros.push(`${onde}.rede ${bloco.rede} aparece duas vezes`);
    vistas.add(bloco.rede);
    const autor = bloco.autor || dados.autor;
    if (!autor || !String(autor.nome || '').trim()) erros.push(`${onde}: falta autor.nome (no bloco ou no topo)`);
    const vs = Array.isArray(bloco.variacoes) ? bloco.variacoes : [];
    if (vs.length < 1 || vs.length > 5) erros.push(`${onde}.variacoes tem ${vs.length}; o esperado é de 1 a 5`);
    vs.forEach((v, vi) => {
      const ov = `${onde}.variacoes[${vi}]`;
      if (!/^[A-Z]$/.test(v.letra || '')) erros.push(`${ov}.letra "${v.letra}" tem de ser uma letra maiúscula`);
      else if (letras.has(v.letra)) erros.push(`${ov}.letra ${v.letra} repetida: as letras são únicas na página`);
      letras.add(v.letra);
      if (!ROTULOS.angulo[v.angulo]) erros.push(`${ov}.angulo "${v.angulo}" fora da lista de moldes.md`);
      if (!ROTULOS.hook[v.hook_tipo]) erros.push(`${ov}.hook_tipo "${v.hook_tipo}" fora da lista de moldes.md`);
      if (!ROTULOS.cta[v.cta]) erros.push(`${ov}.cta "${v.cta}" fora da lista de moldes.md`);
      if (!String(v.texto || '').trim()) erros.push(`${ov}.texto vazio (é o que ele cola no ${regra.rotulo})`);
      const m = v.midia;
      if (bloco.rede === 'instagram' && !m) erros.push(`${ov}.midia faltando: post do Instagram sempre tem imagem ou vídeo`);
      if (m) {
        if (!MIDIAS[bloco.rede].includes(m.tipo)) erros.push(`${ov}.midia.tipo "${m.tipo}" não existe no ${regra.rotulo} (${MIDIAS[bloco.rede].join(', ')})`);
        if (!String(m.descricao || '').trim()) erros.push(`${ov}.midia.descricao vazia`);
        const n = Array.isArray(m.slides) ? m.slides.length : 0;
        const max = regra.slides_max;
        if (m.tipo === 'carrossel' && (n < 2 || (max !== null && n > max))) {
          erros.push(`${ov}.midia.slides tem ${n}; carrossel tem ${max === null ? 'pelo menos 2' : `de 2 a ${max}`}`);
        }
      }
    });
    if (bloco.escolhida != null && !vs.some((v) => v.letra === bloco.escolhida)) {
      erros.push(`${onde}.escolhida "${bloco.escolhida}" não é a letra de uma variação desta rede`);
    }
  });
  return erros;
}

/* ------------------------------------------------------------------ página */

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => Number(n).toLocaleString('pt-BR');
const marcar = (s) => esc(s)
  .replace(/\[([^\]\n]{1,80})\]/g, '<mark class="campo">[$1]</mark>')
  .replace(/(^|[^\p{L}\p{N}_&;])(#[\p{L}\p{N}_]+)/gu, '$1<span class="tag">$2</span>');

const CSS = String.raw`
:root{color-scheme:light;--bg:#f4f2ee;--surface:#fff;--surface-2:#f9f8f5;--ink:#1d1b18;--ink-2:#4a463f;--muted:#6f6962;--line:#e3dfd8;--line-2:#cfc9bf;
--accent:#b8460f;--accent-ink:#963708;--accent-soft:#fbeadf;--ok:#1f7a4d;--ok-soft:#e1f2e8;--warn:#9a6400;--warn-soft:#fbf0d4;--bad:#b3261e;--bad-soft:#fbe3e1;
--mark-bg:#fde7b0;--mark-ink:#6b4500;--on-accent:#fff;--sans:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;--mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace}
@media (prefers-color-scheme:dark){:root{color-scheme:dark;--bg:#151412;--surface:#1f1d1a;--surface-2:#191816;--ink:#ece8e1;--ink-2:#c4beb4;--muted:#9a938a;--line:#2f2c28;--line-2:#423e38;
--accent:#f08a4b;--accent-ink:#f6a774;--accent-soft:#3a2416;--ok:#5cc88f;--ok-soft:#173326;--warn:#e8b54a;--warn-soft:#3a2d10;--bad:#f2867e;--bad-soft:#3d1c1a;--mark-bg:#4a3810;--mark-ink:#f6d58a;--on-accent:#1a120c}}
*{box-sizing:border-box}
html,body{margin:0}
body{background:var(--bg);color:var(--ink);font-family:var(--sans);font-size:15px;line-height:1.5;-webkit-font-smoothing:antialiased;padding:24px 16px 72px;overflow-x:hidden}
button{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.pv{max-width:1320px;margin:0 auto}
.topo{margin-bottom:12px}
.topo .k{font-family:var(--mono);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent-ink)}
.topo h1{font-size:clamp(21px,3vw,28px);line-height:1.2;margin:6px 0;letter-spacing:-.015em;text-wrap:balance}
.topo p{margin:0;color:var(--ink-2);max-width:72ch}
.topo .aviso{font-size:13px;color:var(--muted);margin-top:6px}
.rede{margin-top:28px}
.rede>h2{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;font-size:19px;margin:0 0 14px;padding-top:16px;border-top:1px solid var(--line)}
.rede>h2 .n{font-size:13px;font-weight:500;color:var(--muted)}
.par{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:24px;align-items:start}
.lado{position:sticky;top:16px}
@media (max-width:1100px){.par{grid-template-columns:minmax(0,1fr)}.lado{position:static;order:-1}}
.feed{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:22px;align-items:start}
.letra{display:inline-grid;place-items:center;min-width:24px;height:24px;padding:0 6px;border-radius:7px;background:var(--accent);color:var(--on-accent);font-weight:700;font-size:13px;font-family:var(--mono);flex:none;text-decoration:none}
.escolhida-rot{font-size:12px;font-weight:700;color:var(--ok);background:var(--ok-soft);border-radius:999px;padding:2px 9px}
article.v{scroll-margin-top:16px;min-width:0}
article.v.escolhida .post{border-color:var(--ok);box-shadow:0 0 0 2px var(--ok)}
.col-rot{display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap}
.col-rot b{font-size:15px}
.col-rot .porque{font-size:12.5px;color:var(--muted);flex-basis:100%}
mark.campo{background:var(--mark-bg);color:var(--mark-ink);border-radius:4px;padding:0 3px;font-weight:600}
.tag{color:var(--accent-ink)}
.post{background:var(--surface);border:1px solid var(--line-2);border-radius:12px;overflow:hidden}
.post-cab{display:flex;gap:10px;align-items:center;padding:12px 14px}
.av{width:42px;height:42px;border-radius:9px;background:linear-gradient(135deg,var(--accent),#5c2408);color:#fff;display:grid;place-items:center;font-weight:700;font-size:15px;flex:none}
.post.ig .av{border-radius:50%;width:34px;height:34px;font-size:12px}
.post-cab .nm{font-weight:650;font-size:14px;line-height:1.25}
.post-cab .sub{font-size:12px;color:var(--muted);line-height:1.3}
.post-txt{padding:0 14px 12px;font-size:14px;line-height:1.5}
.post.ig .post-txt{padding-top:4px}
.post.ig .eu{font-weight:650;margin-right:5px}
.ft{white-space:pre-wrap;overflow-wrap:anywhere}
.post.ig .ft{display:inline}
.ft .mais{border:0;background:none;color:var(--muted);cursor:pointer;padding:0;font-weight:600}
.ft .resto{display:none}
.ft.aberto .resto{display:inline}.ft.aberto .mais{display:none}
.ft .tesoura{display:block;margin:6px 0;font:11px/1.2 var(--mono);color:var(--accent-ink);border-top:1.5px dashed var(--accent);padding-top:3px;white-space:normal}
.post-barra{display:flex;border-top:1px solid var(--line)}
.post-barra span{flex:1;text-align:center;padding:9px 2px;font-size:12.5px;color:var(--muted);font-weight:600}
.midia{background:var(--surface-2);border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:16px;text-align:center;font-size:12.5px;color:var(--muted)}
.midia b{display:block;color:var(--ink-2);margin-bottom:3px;font-size:12px;font-family:var(--mono);letter-spacing:.04em;text-transform:uppercase}
.ig-midia{position:relative;aspect-ratio:4/5;background:var(--surface-2);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.ig-trilha{display:flex;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.ig-trilha::-webkit-scrollbar{display:none}
.slide{flex:0 0 100%;scroll-snap-align:start;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:26px 50px}
.slide .t{font-size:clamp(18px,2.4vw,22px);font-weight:750;line-height:1.2;letter-spacing:-.01em;text-wrap:balance}
.slide .x{font-size:14px;color:var(--ink-2)}
.slide .n{font:11px var(--mono);color:var(--muted)}
.slide.img{align-items:center;text-align:center;color:var(--muted);font-size:13px}
.slide.img .moldura{border:1.5px dashed var(--line-2);border-radius:10px;padding:14px 16px;max-width:90%}
.ig-nav{position:absolute;top:50%;transform:translateY(-50%);width:32px;height:32px;border-radius:50%;border:1px solid var(--line-2);background:var(--surface);cursor:pointer;display:grid;place-items:center;font-size:16px;line-height:1}
.ig-nav.esq{left:8px}.ig-nav.dir{right:8px}
.ig-conta{position:absolute;top:10px;right:10px;font:11px var(--mono);background:var(--ink);color:var(--bg);border-radius:999px;padding:2px 8px}
.ig-acoes{display:flex;gap:14px;padding:10px 14px 4px;color:var(--ink-2)}
.ig-acoes svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8}
.ig-acoes .salvar{margin-left:auto}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
.chip{display:inline-flex;align-items:center;gap:5px;font-size:12px;border-radius:999px;padding:2px 9px;background:var(--surface-2);border:1px solid var(--line);color:var(--ink-2);white-space:nowrap}
.chip.ok{background:var(--ok-soft);color:var(--ok);border-color:transparent}
.chip.warn{background:var(--warn-soft);color:var(--warn);border-color:transparent}
.chip.bad{background:var(--bad-soft);color:var(--bad);border-color:transparent}
.copiar{display:flex;width:100%;align-items:center;justify-content:center;gap:7px;border:0;border-radius:10px;background:var(--accent);color:var(--on-accent);font-weight:650;padding:11px 16px;cursor:pointer;min-height:44px}
.copiar:hover{filter:brightness(.93)}
.copiar.feito{background:var(--ok)}
.fallback{margin-top:8px;font-size:13px;color:var(--ink-2)}
.fallback textarea{width:100%;min-height:120px;margin-top:6px;font:13px/1.45 var(--sans);border:1px solid var(--line-2);border-radius:8px;padding:8px;background:var(--surface);color:var(--ink)}
.tab{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow:hidden;font-size:13px}
.lado h3{margin:0 0 6px;font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;font-weight:650}
.tab th,.tab td{padding:9px 8px;text-align:left;vertical-align:top;border-top:1px solid var(--line)}
.tab thead th{background:var(--surface-2);font-size:11.5px;color:var(--muted);font-weight:650;border-top:0}
.tab td.num{font-family:var(--mono);font-size:12px;white-space:nowrap}
.tab td .sub{display:block;font-size:11.5px;color:var(--muted)}
.tab td .ok{color:var(--ok)}.tab td .bad{color:var(--bad)}.tab td .warn{color:var(--warn)}
.tab tr.escolhida td{background:var(--ok-soft)}
.toast{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:var(--ink);color:var(--bg);border-radius:12px;padding:11px 16px;font-size:14px;max-width:calc(100vw - 32px);box-shadow:0 6px 24px rgba(0,0,0,.2);opacity:0;pointer-events:none;transition:opacity .2s}
.toast.on{opacity:1}
`;

const ICONE = {
  curtir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  comentar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  enviar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10l7 3 3 7z"/></svg>',
  salvar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-5-6 5z"/></svg>',
};

// O texto com o corte do "…mais": a parte visível, o botão e o resto, que abre com a linha de tesoura.
function textoFeed(texto, m) {
  if (m.corte < 0) return '<div class="ft">' + marcar(texto) + '</div>';
  return '<div class="ft"><span class="visivel">' + marcar(texto.slice(0, m.corte).replace(/\s+$/, '')) + '</span>' +
    ' <button type="button" class="mais" data-mais>…mais</button>' +
    '<span class="resto"><span class="tesoura">↑ até aqui aparece antes do "mais"</span>' + marcar(texto.slice(m.corte).replace(/^\s+/, '')) + '</span></div>';
}

function previa(rede, autor, v, m) {
  if (rede === 'instagram') {
    const md = v.midia;
    const slides = md.tipo === 'carrossel'
      ? md.slides.map((s, k) => '<div class="slide"><span class="n">' + (k + 1) + '/' + md.slides.length + '</span><div class="t">' + marcar(s.titulo) + '</div><div class="x">' + marcar(s.texto || '') + '</div></div>').join('')
      : '<div class="slide img"><div class="moldura"><b>' + esc(md.tipo) + '</b><br>' + marcar(md.descricao) + '</div></div>';
    const nav = md.tipo === 'carrossel'
      ? '<span class="ig-conta">' + md.slides.length + ' slides</span><button type="button" class="ig-nav esq" data-slide="-1" aria-label="slide anterior">‹</button><button type="button" class="ig-nav dir" data-slide="1" aria-label="próximo slide">›</button>'
      : '';
    return '<div class="post ig"><div class="post-cab"><div class="av">' + esc(autor.iniciais) + '</div><div><div class="nm">' + esc(autor.nome) + '</div></div></div>' +
      '<div class="ig-midia"><div class="ig-trilha">' + slides + '</div>' + nav + '</div>' +
      '<div class="ig-acoes">' + ICONE.curtir + ICONE.comentar + ICONE.enviar + '<span class="salvar">' + ICONE.salvar + '</span></div>' +
      '<div class="post-txt"><span class="eu">' + esc(autor.nome) + '</span>' + textoFeed(v.texto, m) + '</div></div>';
  }
  const md = v.midia;
  const midia = md ? '<div class="midia"><b>' + esc(md.tipo) + (md.slides ? ' · ' + md.slides.length + ' páginas' : '') + '</b>' + marcar(md.descricao) + '</div>' : '';
  return '<div class="post"><div class="post-cab"><div class="av">' + esc(autor.iniciais) + '</div><div><div class="nm">' + esc(autor.nome) + '</div><div class="sub">' + esc(autor.descricao || '') + ' · agora</div></div></div>' +
    '<div class="post-txt">' + textoFeed(v.texto, m) + '</div>' + midia +
    '<div class="post-barra"><span>Curtir</span><span>Comentar</span><span>Compartilhar</span><span>Enviar</span></div></div>';
}

function chips(m, regra) {
  let h = '<span class="chip ' + (m.hook_cabe ? 'ok' : 'bad') + '">abertura ' + m.hook_chars + '/' + regra.hook_max + '</span>';
  h += '<span class="chip ' + (m.acima_do_teto ? 'bad' : '') + '">' + fmt(m.chars) + ' de ' + fmt(regra.corpo_teto) + ' caracteres</span>';
  if (regra.hashtags_max !== null) h += '<span class="chip ' + (m.hashtags > regra.hashtags_max ? 'bad' : '') + '">' + m.hashtags + ' de ' + regra.hashtags_max + ' hashtags</span>';
  if (m.campos) h += '<span class="chip warn">' + m.campos + ' a preencher</span>';
  return '<div class="chips">' + h + '</div>';
}

const peca = (v) => (!v.midia ? 'só texto' : v.midia.tipo === 'carrossel' ? 'carrossel de ' + v.midia.slides.length : v.midia.tipo);

function tabela(bloco, regra, medidas) {
  const ig = bloco.rede === 'instagram';
  let h = '<h3>Comparação</h3><table class="tab"><thead><tr><th scope="col"></th><th scope="col">Ângulo e abertura</th>' +
    '<th scope="col">Antes do "mais"</th><th scope="col">Tamanho</th><th scope="col">Fecho</th></tr></thead><tbody>';
  bloco.variacoes.forEach((v, i) => {
    const m = medidas[i];
    const hook = ROTULOS.hook[v.hook_tipo];
    h += '<tr class="' + (bloco.escolhida === v.letra ? 'escolhida' : '') + '"><th scope="row"><a class="letra" href="#v-' + v.letra + '">' + v.letra + '</a></th>' +
      '<td>' + esc(ROTULOS.angulo[v.angulo]) + '<span class="sub">' + esc(hook[0]) + ' (' + esc(hook[1]) + ')' + (ig ? ' · ' + esc(peca(v)) : '') + '</span></td>' +
      '<td class="num"><span class="' + (m.hook_cabe ? 'ok' : 'bad') + '">' + m.hook_chars + '/' + regra.hook_max + '</span><span class="sub">' + (m.hook_cabe ? 'cabe' : 'cortada') + '</span></td>' +
      '<td class="num"><span class="' + (m.acima_do_teto ? 'bad' : '') + '">' + fmt(m.chars) + '</span><span class="sub">teto ' + fmt(regra.corpo_teto) + '</span></td>' +
      '<td>' + esc(ROTULOS.cta[v.cta]) + (m.campos ? '<span class="sub warn">' + m.campos + ' a preencher</span>' : '') + '</td></tr>';
  });
  return h + '</tbody></table>';
}

function secaoRede(bloco, autorTopo) {
  const regra = REDES[bloco.rede];
  const autor = bloco.autor || autorTopo;
  const medidas = bloco.variacoes.map((v) => medir(v.texto, regra));
  const cards = bloco.variacoes.map((v, i) => {
    const escolhida = bloco.escolhida === v.letra;
    return '<article class="v' + (escolhida ? ' escolhida' : '') + '" id="v-' + v.letra + '" data-rede="' + bloco.rede + '">' +
      '<div class="col-rot"><span class="letra">' + v.letra + '</span><b>' + esc(ROTULOS.angulo[v.angulo]) + '</b>' +
      (escolhida ? '<span class="escolhida-rot">Escolhida</span>' : '') + '<span class="porque">' + esc(v.porque || '') + '</span></div>' +
      previa(bloco.rede, autor, v, medidas[i]) + chips(medidas[i], regra) +
      '<button type="button" class="copiar" data-copiar="' + v.letra + '">Copiar ' + v.letra + '</button></article>';
  }).join('');
  const escolha = bloco.escolhida ? '<span class="escolhida-rot">Você escolheu a ' + esc(bloco.escolhida) + '</span>' : '';
  return '<section class="rede" aria-labelledby="t-' + bloco.rede + '"><h2 id="t-' + bloco.rede + '">' + regra.rotulo +
    '<span class="n">' + bloco.variacoes.length + (bloco.variacoes.length === 1 ? ' variação' : ' variações') + '</span>' + escolha + '</h2>' +
    '<div class="par"><div class="feed">' + cards + '</div><aside class="lado">' + tabela(bloco, regra, medidas) + '</aside></div></section>';
}

// O que roda no navegador: Copiar (com plano B quando a área de transferência é negada), "…mais" e slides.
function navegador() {
  const textos = JSON.parse(document.getElementById('textos').textContent);
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);
  let espera;
  const avisar = (msg) => { toast.textContent = msg; toast.classList.add('on'); clearTimeout(espera); espera = setTimeout(() => toast.classList.remove('on'), 3200); };

  function copiar(btn) {
    const letra = btn.dataset.copiar;
    const { texto, rede } = textos[letra];
    const feito = () => {
      btn.classList.add('feito');
      btn.textContent = 'Copiado';
      setTimeout(() => { btn.classList.remove('feito'); btn.textContent = 'Copiar ' + letra; }, 2000);
      avisar('Copiei a ' + letra + '. Cole no ' + rede + ' e diga "' + letra + '" no chat.');
    };
    const planoB = () => {
      let caixa = btn.parentElement.querySelector('.fallback');
      if (!caixa) { caixa = document.createElement('div'); caixa.className = 'fallback'; btn.insertAdjacentElement('afterend', caixa); }
      caixa.innerHTML = 'Não consegui copiar sozinho. O texto está selecionado abaixo: aperte Ctrl+C (no Mac, Cmd+C).<textarea readonly></textarea>';
      const area = caixa.querySelector('textarea');
      area.value = texto;
      area.focus();
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      if (ok) { caixa.remove(); feito(); }
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(feito, planoB);
      else planoB();
    } catch (e) { planoB(); }
  }

  document.addEventListener('click', (e) => {
    const cp = e.target.closest('[data-copiar]');
    if (cp) { copiar(cp); return; }
    const mais = e.target.closest('[data-mais]');
    if (mais) { mais.closest('.ft').classList.add('aberto'); return; }
    const sl = e.target.closest('[data-slide]');
    if (sl) { const tr = sl.parentElement.querySelector('.ig-trilha'); tr.scrollBy({ left: +sl.dataset.slide * tr.clientWidth, behavior: 'smooth' }); }
  });
}

function pagina(dados) {
  const redes = dados.redes.map((b) => REDES[b.rede].rotulo);
  const total = dados.redes.reduce((n, b) => n + b.variacoes.length, 0);
  const textos = {};
  dados.redes.forEach((b) => b.variacoes.forEach((v) => { textos[v.letra] = { texto: v.texto, rede: REDES[b.rede].rotulo }; }));
  const cortes = dados.redes.map((b) => {
    const r = REDES[b.rede];
    return `${r.rotulo}: ${r.hook_max} caracteres ou ${r.corte_linhas} linhas`;
  }).join('; ');
  const json = JSON.stringify(textos).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(`Variações: ${dados.tema}`.slice(0, 80))}</title>
<style>${CSS}</style>
</head>
<body>
<div class="pv">
<header class="topo"><div class="k">Variações de post · ${esc(redes.join(' e '))} · ${total} ${total === 1 ? 'opção' : 'opções'}</div>
<h1>${esc(dados.tema)}</h1>
<p>Escolha a que você postaria${dados.redes.length > 1 ? ' em cada rede' : ''}: clique em <b>Copiar</b> e diga a letra no chat. Os trechos <mark class="campo">[assim]</mark> são para preencher com o seu dado real.</p>
<p class="aviso">Prévia aproximada no formato do feed, não a tela oficial. O corte do "mais" é estimado (${esc(cortes)}).</p></header>
<main>${dados.redes.map((b) => secaoRede(b, dados.autor)).join('\n')}</main>
</div>
<script type="application/json" id="textos">${json}</script>
<script>(${navegador.toString()})();</script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ registro em texto */

// O variacoes.md: uma seção por variação, com rede, ângulo, categoria e família de hook no cabeçalho.
function registro(dados) {
  const linhas = [`# Variações: ${dados.tema}`, '', `Redes: ${dados.redes.map((b) => b.rede).join(', ')}`,
    'Gerado pelo variacoes.js a partir do variacoes.json desta pasta; a página é o variacoes.html.', ''];
  dados.redes.forEach((b) => b.variacoes.forEach((v) => {
    const familia = ROTULOS.hook[v.hook_tipo][1];
    const escolhida = b.escolhida === v.letra ? ' · escolhida' : '';
    linhas.push(`## ${v.letra} · ${b.rede} · ${v.angulo} · hook ${v.hook_tipo} · família ${familia}${escolhida}`, '');
    linhas.push(`CTA: ${v.cta} · mídia: ${peca(v)}${v.porque ? ` · por quê: ${v.porque}` : ''}`);
    if (v.midia) {
      linhas.push(`Mídia: ${v.midia.descricao}`);
      (v.midia.slides || []).forEach((s, k) => linhas.push(`Slide ${k + 1}: ${s.titulo}${s.texto ? ` / ${s.texto}` : ''}`));
    }
    linhas.push('', v.texto.trim(), '');
  }));
  return linhas.join('\n');
}

/* ------------------------------------------------------------------ main */

function falhar(erros) {
  process.stderr.write('Não gerei a página:\n' + erros.map((e) => '  - ' + e).join('\n') + '\n');
  process.exit(2);
}

function main() {
  const args = process.argv.slice(2);
  if (args.length !== 1 || args[0].startsWith('--')) falhar(['uso: node scripts/variacoes.js <pasta do tema>/variacoes.json']);
  const entrada = path.resolve(args[0]);
  let dados;
  try {
    dados = JSON.parse(fs.readFileSync(entrada, 'utf8'));
  } catch (e) {
    falhar([`não li ${entrada}: ${e.message}`]);
  }
  const erros = validar(dados);
  if (erros.length) falhar(erros);
  dados.redes.forEach((b) => b.variacoes.forEach((v) => { v.texto = String(v.texto).replace(/\r\n/g, '\n').trim(); }));

  const pasta = path.dirname(entrada);
  const html = path.join(pasta, 'variacoes.html');
  const md = path.join(pasta, 'variacoes.md');
  fs.writeFileSync(html, pagina(dados));
  fs.writeFileSync(md, registro(dados));
  const redes = dados.redes.map((b) => ({
    rede: b.rede,
    escolhida: b.escolhida || null,
    variacoes: b.variacoes.map((v) => {
      const m = medir(v.texto, REDES[b.rede]);
      return { letra: v.letra, chars: m.chars, hook_chars: m.hook_chars, hook_cabe: m.hook_cabe, acima_do_teto: m.acima_do_teto, corte: m.corte, campos: m.campos, hashtags: m.hashtags };
    }),
  }));
  process.stdout.write(JSON.stringify({ ok: true, html, md, redes }, null, 2) + '\n');
}

if (require.main === module) main();

module.exports = { medir, acharCorte, validar, ROTULOS };
