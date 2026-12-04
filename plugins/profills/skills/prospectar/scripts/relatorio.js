#!/usr/bin/env node
/*
 * relatorio.js — o relatório de uma rodada da prospectar: uma página HTML autocontida, sem servidor, que abre
 * como arquivo local, e o registro em texto ao lado. A página só lê: filtra por interesse e por post de origem,
 * ordena, abre o perfil em outra aba e copia a frase de abertura. Supressão é pelo chat, não pela página.
 *
 * Uso: node scripts/relatorio.js <DADOS/prospeccao/<AAAA-MM-DD>-<nome>/relatorio.json>
 * Grava, na pasta do JSON, o relatorio.html e o relatorio.md, e devolve em stdout um JSON com os caminhos e as
 * contagens. Exit 0 = gravou · 2 = erro de uso ou JSON inválido (a lista de erros vai no stderr).
 *
 * O JSON de entrada (o texto dos comentários nunca entra: fica a leitura e o link):
 *   { "data": "AAAA-MM-DD",
 *     "origens": [ { "id": "a", "rede": "linkedin"|"instagram", "tipo": "proprio"|"concorrente", "conta": "Alfa Envase",
 *                    "url": "<link do post>", "dia": "AAAA-MM-DD"|null, "lidos": 12 } ],
 *     "pessoas": [ { "nome", "rede", "perfil", "titulo"?, "grau"?, "empresa"?: true, "origens": ["a"], "comentarios": ["<link>"],
 *                    "dia", "interesse": "quente"|"morno"|"frio", "motivo", "abertura",
 *                    "contatos"?: [ { "tipo": "site"|"link_bio"|"email"|"telefone", "valor", "fonte" } ] } ],
 *     "fora": { "autor_do_post", "voce", "suprimido", "funcionario", "so_reacao", "sensivel", "descartado" } }
 * Quem está em <pasta>/../suprimidos.md não pode estar em pessoas. Contato só de quente, de no máximo
 * PERFIS_POR_RODADA pessoas, e e-mail e telefone só do botão Contato de conta profissional do Instagram.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { PERFIS_POR_RODADA, REDES, normalizarPerfil, lerSuprimidos } = require('./prospeccao.js');

const INTERESSES = ['quente', 'morno', 'frio'];
const ROTULO_INTERESSE = { quente: 'Quente', morno: 'Morno', frio: 'Frio' };
const GRAUS = ['1º', '2º', '3º+'];
const REDE = { linkedin: 'LinkedIn', instagram: 'Instagram' };
const FORA = {
  autor_do_post: () => 'do autor do post', voce: (n) => (n === 1 ? 'seu' : 'seus'), suprimido: () => 'de quem você pediu para não mostrar mais',
  funcionario: () => 'de quem trabalha na empresa do post', so_reacao: () => 'só de parabéns, emoji ou marcação',
  sensivel: () => 'só sobre assunto pessoal sensível', descartado: (n) => (n === 1 ? 'descartado por você' : 'descartados por você'),
};
// De onde pode vir cada contato. LinkedIn: só o site do topo do perfil; a seção de informações de contato não
// se abre. Instagram: o link da bio, e e-mail e telefone só do botão Contato de conta profissional.
const FONTES = {
  perfil_linkedin: { rede: 'linkedin', tipos: ['site'], rotulo: 'site no topo do perfil' },
  bio_instagram: { rede: 'instagram', tipos: ['link_bio'], rotulo: 'link da bio' },
  botao_contato_instagram: { rede: 'instagram', tipos: ['email', 'telefone'], rotulo: 'botão Contato do perfil profissional' },
};
const TIPO_CONTATO = { site: 'Site', link_bio: 'Link da bio', email: 'E-mail', telefone: 'Telefone' };
const CAMPOS_PESSOA = new Set(['nome', 'rede', 'perfil', 'titulo', 'grau', 'empresa', 'origens', 'comentarios', 'dia', 'interesse', 'motivo', 'abertura', 'contatos']);

const RE_POST = {
  linkedin: /^https:\/\/www\.linkedin\.com\/feed\/update\/urn:li:(activity|ugcPost|share):\d+\/$/,
  instagram: /^https:\/\/www\.instagram\.com\/p\/[A-Za-z0-9_-]+\/$/,
};
const RE_COMENTARIO = {
  linkedin: /^https:\/\/www\.linkedin\.com\/feed\/update\/urn:li:(activity|ugcPost):\d+\/\?commentUrn=urn%3Ali%3Acomment%3A%28(activity|ugcPost)%3A\d+%2C\d+%29$/,
  instagram: /^https:\/\/www\.instagram\.com\/p\/[A-Za-z0-9_-]+\/c\/\d+\/$/,
};

const dataValida = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const texto = (v) => typeof v === 'string' && v.trim().length > 0;

/* ------------------------------------------------------------------ entrada */

function validar(dados, suprimidos) {
  const erros = [];
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return ['o arquivo não é um objeto JSON'];
  if (!dataValida(dados.data)) erros.push(`data "${dados.data}" não é AAAA-MM-DD`);
  const origens = Array.isArray(dados.origens) ? dados.origens : [];
  if (!origens.length) erros.push('origens vazia: o relatório diz de que posts os comentários vieram');
  const ids = new Set();
  origens.forEach((o, i) => {
    const onde = `origens[${i}]`;
    if (!texto(o.id)) erros.push(`${onde}.id vazio`);
    else if (ids.has(o.id)) erros.push(`${onde}.id "${o.id}" repetido`);
    ids.add(o.id);
    if (!REDES.includes(o.rede)) erros.push(`${onde}.rede "${o.rede}" não é linkedin nem instagram`);
    if (!['proprio', 'concorrente'].includes(o.tipo)) erros.push(`${onde}.tipo "${o.tipo}" não é proprio nem concorrente`);
    if (!texto(o.conta)) erros.push(`${onde}.conta vazia (de quem é o post)`);
    if (RE_POST[o.rede] && !RE_POST[o.rede].test(o.url || '')) erros.push(`${onde}.url "${o.url}" não é o link de um post do ${REDE[o.rede]} (sem espaço nem _ do bloco de leitura)`);
    if (o.dia != null && !dataValida(o.dia)) erros.push(`${onde}.dia "${o.dia}" não é AAAA-MM-DD`);
    if (o.lidos != null && !(Number.isInteger(o.lidos) && o.lidos >= 0)) erros.push(`${onde}.lidos tem de ser um inteiro`);
  });

  const pessoas = Array.isArray(dados.pessoas) ? dados.pessoas : null;
  if (!pessoas) erros.push('pessoas tem de ser uma lista (vazia quando ninguém entrou)');
  const perfis = new Map();
  let comContato = 0;
  (pessoas || []).forEach((p, i) => {
    const onde = `pessoas[${i}]`;
    if (!p || typeof p !== 'object') { erros.push(`${onde} não é um objeto`); return; }
    for (const k of Object.keys(p)) {
      if (/texto|pedac|coment.*texto/i.test(k)) erros.push(`${onde}.${k}: o texto do comentário não se guarda; fica a leitura (motivo) e o link`);
      else if (!CAMPOS_PESSOA.has(k)) erros.push(`${onde}.${k}: campo que o relatório não tem`);
    }
    if (!texto(p.nome)) erros.push(`${onde}.nome vazio`);
    if (!REDES.includes(p.rede)) erros.push(`${onde}.rede "${p.rede}" não é linkedin nem instagram`);
    const perfil = normalizarPerfil(p.perfil);
    if (!perfil || perfil.rede !== p.rede || /_/.test(p.rede === 'linkedin' ? p.perfil : '') || /\s/.test(p.perfil)) {
      erros.push(`${onde}.perfil "${p.perfil}" não é um link de perfil do ${REDE[p.rede] || p.rede} (tire o _ e o espaço que o bloco de leitura põe)`);
    } else {
      if (perfis.has(perfil.link)) erros.push(`${onde}.perfil repetido (também em pessoas[${perfis.get(perfil.link)}]): junte as origens numa pessoa só`);
      perfis.set(perfil.link, i);
      if (suprimidos.has(perfil.link)) erros.push(`${onde}: ${p.perfil} está no suprimidos.md e não pode entrar no relatório`);
    }
    if (p.titulo != null && !(typeof p.titulo === 'string' && p.titulo.length <= 220)) erros.push(`${onde}.titulo tem de ser texto de até 220 caracteres`);
    if (p.grau != null && !GRAUS.includes(p.grau)) erros.push(`${onde}.grau "${p.grau}" não é ${GRAUS.join(', ')}`);
    if (p.empresa != null && typeof p.empresa !== 'boolean') erros.push(`${onde}.empresa tem de ser true ou false`);
    const os = Array.isArray(p.origens) ? p.origens : [];
    if (!os.length) erros.push(`${onde}.origens vazia: de que post veio esta pessoa`);
    os.filter((o) => !ids.has(o)).forEach((o) => erros.push(`${onde}.origens cita "${o}", que não está em origens`));
    const cs = p.comentarios == null ? [] : p.comentarios;
    if (!Array.isArray(cs)) erros.push(`${onde}.comentarios tem de ser uma lista de links`);
    else cs.filter((c) => !(RE_COMENTARIO[p.rede] && RE_COMENTARIO[p.rede].test(c))).forEach((c) => erros.push(`${onde}.comentarios tem "${c}", que não é o link de um comentário do ${REDE[p.rede] || p.rede}`));
    if (p.dia != null && !dataValida(p.dia)) erros.push(`${onde}.dia "${p.dia}" não é AAAA-MM-DD`);
    if (!INTERESSES.includes(p.interesse)) erros.push(`${onde}.interesse "${p.interesse}" não é ${INTERESSES.join(', ')}`);
    if (!texto(p.motivo) || p.motivo.length > 200) erros.push(`${onde}.motivo tem de ser uma frase de até 200 caracteres`);
    if (!texto(p.abertura) || p.abertura.length > 400) erros.push(`${onde}.abertura tem de ser a sugestão de abertura, de até 400 caracteres`);
    const contatos = p.contatos == null ? [] : p.contatos;
    if (!Array.isArray(contatos)) { erros.push(`${onde}.contatos tem de ser uma lista`); return; }
    if (contatos.length) {
      comContato += 1;
      if (p.interesse !== 'quente') erros.push(`${onde}.contatos: o perfil só se abre para quem é quente`);
    }
    contatos.forEach((c, k) => {
      const oc = `${onde}.contatos[${k}]`;
      const f = FONTES[c && c.fonte];
      if (!f) { erros.push(`${oc}.fonte "${c && c.fonte}" não é ${Object.keys(FONTES).join(', ')}`); return; }
      if (f.rede !== p.rede) erros.push(`${oc}.fonte ${c.fonte} não existe no ${REDE[p.rede] || p.rede}`);
      if (!f.tipos.includes(c.tipo)) erros.push(`${oc}.tipo "${c.tipo}" não vem de ${c.fonte} (só ${f.tipos.join(', ')})`);
      if (!texto(c.valor)) erros.push(`${oc}.valor vazio`);
      else if (['site', 'link_bio'].includes(c.tipo) && !/^https?:\/\/\S+$/.test(c.valor)) erros.push(`${oc}.valor "${c.valor}" não é um endereço http(s)`);
      else if (c.tipo === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.valor)) erros.push(`${oc}.valor não é um e-mail`);
      else if (c.tipo === 'telefone' && !/^\+?[\d\s().-]{8,20}$/.test(c.valor)) erros.push(`${oc}.valor não é um telefone`);
    });
  });
  if (comContato > PERFIS_POR_RODADA) erros.push(`${comContato} pessoas com contato: a rodada abre no máximo ${PERFIS_POR_RODADA} perfis`);

  const fora = dados.fora == null ? {} : dados.fora;
  if (typeof fora !== 'object' || Array.isArray(fora)) erros.push('fora tem de ser um objeto de contagens');
  else for (const [k, v] of Object.entries(fora)) {
    if (!FORA[k]) erros.push(`fora.${k}: motivo que o relatório não conhece (${Object.keys(FORA).join(', ')})`);
    else if (!(Number.isInteger(v) && v >= 0)) erros.push(`fora.${k} tem de ser um inteiro`);
  }
  return erros;
}

/* ------------------------------------------------------------------ página */

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDia = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '');
const ORDEM = { quente: 0, morno: 1, frio: 2 };

function ordenar(pessoas) {
  return [...pessoas].sort((a, b) => ORDEM[a.interesse] - ORDEM[b.interesse] || String(b.dia || '').localeCompare(String(a.dia || '')) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

// "19 comentários: 2 do autor do post, 1 seu, …", ou null quando nada ficou de fora.
function frasesFora(fora) {
  const partes = Object.entries(fora || {}).filter(([, n]) => n > 0);
  const total = partes.reduce((s, [, n]) => s + n, 0);
  if (!total) return null;
  return `${total} ${total === 1 ? 'comentário' : 'comentários'}: ${partes.map(([k, n]) => `${n} ${FORA[k](n)}`).join(', ')}`;
}
const CSS = String.raw`
:root{color-scheme:light;--bg:#f4f2ee;--surface:#fff;--surface-2:#f9f8f5;--ink:#1d1b18;--ink-2:#4a463f;--muted:#6f6962;--line:#e3dfd8;--line-2:#cfc9bf;
--accent:#b8460f;--accent-ink:#963708;--on-accent:#fff;--quente:#b3261e;--quente-soft:#fbe3e1;--morno:#8a5a00;--morno-soft:#fbf0d4;--frio:#3d5a80;--frio-soft:#e3ebf5;--ok:#1f7a4d;
--sans:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;--mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace}
@media (prefers-color-scheme:dark){:root{color-scheme:dark;--bg:#151412;--surface:#1f1d1a;--surface-2:#191816;--ink:#ece8e1;--ink-2:#c4beb4;--muted:#9a938a;--line:#2f2c28;--line-2:#423e38;
--accent:#f08a4b;--accent-ink:#f6a774;--on-accent:#1a120c;--quente:#f2867e;--quente-soft:#3d1c1a;--morno:#e8b54a;--morno-soft:#3a2d10;--frio:#9db8dc;--frio-soft:#1c2633;--ok:#5cc88f}}
*{box-sizing:border-box}
html,body{margin:0}
body{background:var(--bg);color:var(--ink);font-family:var(--sans);font-size:15px;line-height:1.5;-webkit-font-smoothing:antialiased;padding:24px 16px 72px;overflow-x:hidden}
button,select{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
a{color:var(--accent-ink)}
.pv{max-width:1320px;margin:0 auto}
.topo .k{font-family:var(--mono);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent-ink)}
.topo h1{font-size:clamp(21px,3vw,28px);line-height:1.2;margin:6px 0 8px;letter-spacing:-.015em;text-wrap:balance}
.topo p{margin:0 0 6px;color:var(--ink-2);max-width:80ch}
.topo .regra{font-size:13.5px;color:var(--ink-2);background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:10px 12px;max-width:80ch;margin-top:10px}
.origens{margin:14px 0 0;padding:0;list-style:none;display:grid;gap:4px;font-size:13.5px;color:var(--ink-2)}
.origens .tag{font-family:var(--mono);font-size:11px;color:var(--muted);margin-right:6px}
.topo .fora{font-size:13px;color:var(--muted);margin:12px 0 0;max-width:80ch}
.chips{margin-top:2px}
.barra{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin:22px 0 12px}
.filtros{display:flex;flex-wrap:wrap;gap:6px}
.filtros button{border:1px solid var(--line-2);background:var(--surface);border-radius:999px;padding:5px 12px;cursor:pointer;font-size:13.5px;min-height:34px}
.filtros button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.barra label{font-size:13.5px;color:var(--ink-2);display:flex;gap:8px;align-items:center;min-width:0}
.barra select{border:1px solid var(--line-2);background:var(--surface);border-radius:8px;padding:5px 8px;max-width:min(100%,340px);min-height:34px}
.conta{font-size:13px;color:var(--muted);margin-left:auto}
.tab{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow:hidden;font-size:14px}
.tab th,.tab td{padding:10px 12px;text-align:left;vertical-align:top;border-top:1px solid var(--line)}
.tab thead th{background:var(--surface-2);font-size:12px;color:var(--muted);font-weight:650;border-top:0;white-space:nowrap}
.tab thead th button{border:0;background:none;padding:0;cursor:pointer;font-weight:650;color:inherit;display:inline-flex;gap:4px;align-items:center}
.tab thead th button::after{content:"↕";opacity:.45}
.tab thead th[aria-sort=ascending] button::after{content:"↑";opacity:1}
.tab thead th[aria-sort=descending] button::after{content:"↓";opacity:1}
.nm{font-weight:650}
.sub{display:block;font-size:12.5px;color:var(--muted);line-height:1.35}
.chip{display:inline-block;font-size:11.5px;border-radius:999px;padding:1px 8px;background:var(--surface-2);border:1px solid var(--line);color:var(--ink-2);margin:4px 4px 0 0;white-space:nowrap}
.int{display:inline-block;font-size:12.5px;font-weight:700;border-radius:999px;padding:2px 10px;white-space:nowrap}
.int.quente{background:var(--quente-soft);color:var(--quente)}.int.morno{background:var(--morno-soft);color:var(--morno)}.int.frio{background:var(--frio-soft);color:var(--frio)}
.abertura{margin:0 0 8px;white-space:pre-wrap;overflow-wrap:anywhere}
.copiar{border:0;border-radius:8px;background:var(--accent);color:var(--on-accent);font-weight:650;padding:7px 12px;cursor:pointer;min-height:36px;font-size:13.5px}
.copiar.feito{background:var(--ok)}
.links{display:grid;gap:4px;font-size:13.5px}
.links a{overflow-wrap:anywhere}
.links .fonte{font-size:12px;color:var(--muted)}
.vazio{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:24px;color:var(--ink-2)}
.fallback textarea{width:100%;min-height:90px;margin-top:6px;font:13px/1.45 var(--sans);border:1px solid var(--line-2);border-radius:8px;padding:8px;background:var(--surface);color:var(--ink)}
.toast{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:var(--ink);color:var(--bg);border-radius:12px;padding:11px 16px;font-size:14px;max-width:calc(100vw - 32px);box-shadow:0 6px 24px rgba(0,0,0,.2);opacity:0;pointer-events:none;transition:opacity .2s}
.toast.on{opacity:1}
@media (max-width:860px){
  .tab,.tab tbody{display:block;border:0;background:none;overflow:visible}
  .tab thead{display:none}
  .tab tr{display:block;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-bottom:12px}
  .tab td{display:block;border:0;padding:6px 0}
  .tab td[data-rotulo]::before{content:attr(data-rotulo);display:block;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);font-weight:650;margin-bottom:2px}
  .tab td.pessoa{padding-top:0}
  .conta{margin-left:0;flex-basis:100%}
}
`;

function linha(p, origemPorId) {
  const origens = p.origens.map((id) => origemPorId[id]);
  const contatos = (p.contatos || []).map((c) => {
    const valor = c.tipo === 'email' ? `<a href="mailto:${esc(c.valor)}">${esc(c.valor)}</a>`
      : c.tipo === 'telefone' ? esc(c.valor)
      : `<a href="${esc(c.valor)}" target="_blank" rel="noopener noreferrer">${esc(c.valor.replace(/^https?:\/\//, ''))}</a>`;
    return `<span>${esc(TIPO_CONTATO[c.tipo])}: ${valor} <span class="fonte">(${esc(FONTES[c.fonte].rotulo)})</span></span>`;
  }).join('');
  const comentarios = (p.comentarios || []).map((c, k) => `<a href="${esc(c)}" target="_blank" rel="noopener noreferrer">ver o comentário${p.comentarios.length > 1 ? ` ${k + 1}` : ''}</a>`).join(' · ');
  const chips = [REDE[p.rede], p.empresa ? 'página de empresa' : null, p.grau ? `${p.grau} grau` : null].filter(Boolean).map((t) => `<span class="chip">${esc(t)}</span>`).join('');
  return `<tr data-interesse="${p.interesse}" data-origens="${esc(p.origens.join(' '))}" data-nome="${esc(p.nome.toLowerCase())}" data-dia="${esc(p.dia || '')}" data-ordem="${ORDEM[p.interesse]}" data-origem="${esc(origens[0].conta.toLowerCase())}">
<td class="pessoa"><span class="nm">${esc(p.nome)}</span>${p.titulo ? `<span class="sub">${esc(p.titulo)}</span>` : ''}<div class="chips">${chips}</div></td>
<td data-rotulo="Interesse"><span class="int ${p.interesse}">${ROTULO_INTERESSE[p.interesse]}</span></td>
<td data-rotulo="Por quê">${esc(p.motivo)}</td>
<td data-rotulo="Como abrir a conversa"><p class="abertura">${esc(p.abertura)}</p><button type="button" class="copiar" data-copiar="${esc(p.abertura)}">Copiar</button></td>
<td data-rotulo="Contato"><div class="links"><a href="${esc(p.perfil)}" target="_blank" rel="noopener noreferrer">Abrir o perfil no ${REDE[p.rede]} ↗</a>${contatos}</div></td>
<td data-rotulo="De onde veio"><div class="links">${origens.map((o) => `<span>${esc(o.conta)} <span class="fonte">(${o.tipo === 'proprio' ? 'seu post' : 'concorrente'}, ${REDE[o.rede]})</span></span>`).join('')}${comentarios ? `<span>${comentarios}</span>` : ''}</div></td>
<td data-rotulo="Dia">${esc(fmtDia(p.dia))}</td>
</tr>`;
}

// O que roda no navegador: filtro por interesse e por origem, ordenação pelos cabeçalhos e Copiar.
function navegador() {
  const corpo = document.querySelector('tbody');
  if (!corpo) return;
  const linhas = [...corpo.querySelectorAll('tr')];
  const conta = document.getElementById('conta');
  let interesse = 'todos';
  let origem = 'todas';
  const aplicar = () => {
    let n = 0;
    linhas.forEach((tr) => {
      const ok = (interesse === 'todos' || tr.dataset.interesse === interesse) && (origem === 'todas' || tr.dataset.origens.split(' ').includes(origem));
      tr.hidden = !ok;
      if (ok) n += 1;
    });
    conta.textContent = 'Mostrando ' + n + ' de ' + linhas.length;
  };
  document.querySelectorAll('[data-filtro]').forEach((b) => b.addEventListener('click', () => {
    interesse = b.dataset.filtro;
    document.querySelectorAll('[data-filtro]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    aplicar();
  }));
  document.getElementById('origem').addEventListener('change', (e) => { origem = e.target.value; aplicar(); });
  document.querySelectorAll('th[data-chave] button').forEach((b) => b.addEventListener('click', () => {
    const th = b.parentElement;
    const chave = th.dataset.chave;
    const sobe = th.getAttribute('aria-sort') !== 'ascending';
    document.querySelectorAll('th[data-chave]').forEach((x) => x.removeAttribute('aria-sort'));
    th.setAttribute('aria-sort', sobe ? 'ascending' : 'descending');
    const val = (tr) => tr.dataset[chave] || '';
    linhas.sort((a, z) => (sobe ? 1 : -1) * val(a).localeCompare(val(z), 'pt-BR', { numeric: true })).forEach((tr) => corpo.appendChild(tr));
  }));

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);
  let espera;
  const avisar = (msg) => { toast.textContent = msg; toast.classList.add('on'); clearTimeout(espera); espera = setTimeout(() => toast.classList.remove('on'), 3200); };
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-copiar]');
    if (!btn) return;
    const texto = btn.dataset.copiar;
    const feito = () => {
      btn.classList.add('feito');
      btn.textContent = 'Copiado';
      setTimeout(() => { btn.classList.remove('feito'); btn.textContent = 'Copiar'; }, 2000);
      avisar('Copiei a abertura. Cole na mensagem que você vai escrever na rede.');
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
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      if (ok) { caixa.remove(); feito(); }
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(feito, planoB);
      else planoB();
    } catch (err) { planoB(); }
  });
  aplicar();
}

function pagina(dados) {
  const pessoas = ordenar(dados.pessoas);
  const origemPorId = Object.fromEntries(dados.origens.map((o) => [o.id, o]));
  const conta = (i) => pessoas.filter((p) => p.interesse === i).length;
  const redes = [...new Set(dados.origens.map((o) => REDE[o.rede]))].join(' e ');
  const fora = frasesFora(dados.fora);
  const origens = dados.origens.map((o) => `<li><span class="tag">${o.tipo === 'proprio' ? 'seu post' : 'concorrente'}</span><a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${esc(o.conta)}, ${REDE[o.rede]}${o.dia ? `, ${fmtDia(o.dia)}` : ''}</a>${o.lidos != null ? ` · ${o.lidos} ${o.lidos === 1 ? 'comentário lido' : 'comentários lidos'}` : ''}</li>`).join('');
  const filtros = [['todos', `Todos (${pessoas.length})`], ...INTERESSES.map((i) => [i, `${ROTULO_INTERESSE[i]} (${conta(i)})`])]
    .map(([v, t], k) => `<button type="button" data-filtro="${v}" aria-pressed="${k === 0}">${esc(t)}</button>`).join('');
  const opcoes = ['<option value="todas">Todos os posts</option>', ...dados.origens.map((o) => `<option value="${esc(o.id)}">${esc(o.conta)}, ${REDE[o.rede]}${o.dia ? `, ${fmtDia(o.dia)}` : ''}</option>`)].join('');
  const tabela = pessoas.length
    ? `<div class="barra"><div class="filtros" role="group" aria-label="Interesse">${filtros}</div><label>Post de origem <select id="origem">${opcoes}</select></label><span class="conta" id="conta" aria-live="polite"></span></div>
<table class="tab"><thead><tr><th scope="col" data-chave="nome"><button type="button">Pessoa</button></th><th scope="col" data-chave="ordem" aria-sort="ascending"><button type="button">Interesse</button></th><th scope="col">Por quê</th><th scope="col">Como abrir a conversa</th><th scope="col">Contato</th><th scope="col" data-chave="origem"><button type="button">De onde veio</button></th><th scope="col" data-chave="dia"><button type="button">Dia</button></th></tr></thead>
<tbody>${pessoas.map((p) => linha(p, origemPorId)).join('\n')}</tbody></table>`
    : '<div class="vazio">Ninguém para abordar nesta rodada: os comentários lidos ficaram todos de fora.</div>';
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Prospecção ${esc(fmtDia(dados.data))}</title>
<style>${CSS}</style>
</head>
<body>
<div class="pv">
<header class="topo"><div class="k">Prospecção · ${esc(fmtDia(dados.data))} · ${esc(redes)}</div>
<h1>Quem comentou: ${pessoas.length} ${pessoas.length === 1 ? 'pessoa' : 'pessoas'} para abordar</h1>
<p>Dados públicos lidos na rede, nos posts abaixo, para contato comercial individual. O texto dos comentários não foi guardado: fica a leitura e o link.</p>
<ul class="origens">${origens}</ul>
${fora ? `<p class="fora">Ficaram de fora ${esc(fora)}.</p>` : ''}
<p class="regra">Aborde pela própria rede, uma pessoa por vez, dizendo onde viu o comentário. Se preferir, peça no chat e o assistente manda a mensagem que você aprovar. Telefone de perfil não é para WhatsApp frio. Quem pedir para não ser contatado sai da lista: diga no chat.</p></header>
<main>${tabela}</main>
</div>
<script>(${navegador.toString()})();</script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ registro em texto */

function registro(dados) {
  const pessoas = ordenar(dados.pessoas);
  const origemPorId = Object.fromEntries(dados.origens.map((o) => [o.id, o]));
  const linhas = [`# Prospecção ${dados.data}`, '',
    'Dados públicos lidos na rede para contato comercial individual. O texto dos comentários não foi guardado.',
    'Gerado pelo relatorio.js a partir do relatorio.json desta pasta; a página é o relatorio.html.', '', '## Posts lidos', ''];
  dados.origens.forEach((o) => linhas.push(`- ${o.id} · ${o.tipo === 'proprio' ? 'seu post' : 'concorrente'} · ${o.conta} · ${o.rede}${o.dia ? ` · ${o.dia}` : ''} · ${o.url}${o.lidos != null ? ` · ${o.lidos} lidos` : ''}`));
  const fora = frasesFora(dados.fora);
  if (fora) linhas.push('', `Ficaram de fora ${fora}.`);
  for (const i of INTERESSES) {
    const grupo = pessoas.filter((p) => p.interesse === i);
    if (!grupo.length) continue;
    linhas.push('', `## ${ROTULO_INTERESSE[i]} (${grupo.length})`, '');
    grupo.forEach((p) => {
      linhas.push(`### ${p.nome}${p.titulo ? ` · ${p.titulo}` : ''}`, '');
      linhas.push(`- Perfil: ${p.perfil} (${p.rede}${p.grau ? `, ${p.grau}` : ''}${p.empresa ? ', página de empresa' : ''})`);
      linhas.push(`- De onde: ${p.origens.map((id) => origemPorId[id].conta).join(', ')}${(p.comentarios || []).length ? ` · ${p.comentarios.join(' · ')}` : ''}${p.dia ? ` · ${p.dia}` : ''}`);
      linhas.push(`- Por quê: ${p.motivo}`, `- Abertura: ${p.abertura}`);
      (p.contatos || []).forEach((c) => linhas.push(`- ${TIPO_CONTATO[c.tipo]}: ${c.valor} (${FONTES[c.fonte].rotulo})`));
      linhas.push('');
    });
  }
  return linhas.join('\n').replace(/\n+$/, '\n');
}

/* ------------------------------------------------------------------ main */

function falhar(erros) {
  process.stderr.write('Não gerei o relatório:\n' + erros.map((e) => '  - ' + e).join('\n') + '\n');
  process.exit(2);
}

function main() {
  const args = process.argv.slice(2);
  if (args.length !== 1 || args[0].startsWith('--')) falhar(['uso: node scripts/relatorio.js <DADOS>/prospeccao/<AAAA-MM-DD>-<nome>/relatorio.json']);
  const entrada = path.resolve(args[0]);
  let dados;
  try {
    dados = JSON.parse(fs.readFileSync(entrada, 'utf8').replace(/^﻿/, ''));
  } catch (e) {
    falhar([`não li ${entrada}: ${e.message}`]);
  }
  const pasta = path.dirname(entrada);
  const suprimidos = lerSuprimidos(path.join(pasta, '..', 'suprimidos.md'));
  const erros = [...suprimidos.problemas.map((p) => p.detalhe), ...validar(dados, new Set(suprimidos.links))];
  if (erros.length) falhar(erros);

  const html = path.join(pasta, 'relatorio.html');
  const md = path.join(pasta, 'relatorio.md');
  fs.writeFileSync(html, pagina(dados));
  fs.writeFileSync(md, registro(dados));
  const porInteresse = Object.fromEntries(INTERESSES.map((i) => [i, dados.pessoas.filter((p) => p.interesse === i).length]));
  const porOrigem = Object.fromEntries(dados.origens.map((o) => [o.id, dados.pessoas.filter((p) => p.origens.includes(o.id)).length]));
  process.stdout.write(JSON.stringify({ ok: true, html, md, pessoas: dados.pessoas.length, por_interesse: porInteresse, por_origem: porOrigem }, null, 2) + '\n');
}

if (require.main === module) main();

module.exports = { validar, pagina, registro };
