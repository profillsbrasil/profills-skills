#!/usr/bin/env node
// plano.js — o passo Preparar do workflow evals-profills, sem modelo no meio: escolhe os casos, monta os sandboxes
// e diz quais execuções do baseline já estão no cache. Também é o modo seco (--seco), que só conta os agentes.
//
// Uso:
//   node evals/plano.js [--skills a,b] [--baseline main] [--iteracao N] [--ws <pasta>] [--hoje AAAA-MM-DD]
//                       [--modelo sonnet] [--versao-prompt v1] [--todos] [--seco]
//   node evals/plano.js guardar --ws <pasta> [--iteracao N --terminou skill#id,...]
//       (marca como terminadas as execuções do baseline listadas, as que o agente devolveu com terminou: true,
//        e copia para o cache as marcadas)
//
// Casos: por padrão, só os que o diff toca, do merge-base com o baseline até a árvore de trabalho (inclusive
// arquivo novo fora do git). Mudou a pasta da skill: todos os casos dela. Mudou plugins/profills fora de skills/,
// ou linkedin-data/: todos. Mudou um caso no evals.json (prompt, files, expected_output, expectations): esse caso.
// Mudou um arquivo de fixture: os casos cujo files contém a pasta. --todos roda todos os casos pedidos.
// Uma skill que muda o que outra invoca não toca os casos da outra: peça essa outra em --skills com --todos.
//
// Cache do baseline em <ws>/cache-base/<chave>/outputs/, fora do git. A chave é o sha256 da árvore git de
// plugins/profills no baseline (ou de skills/, no layout antigo), do caso (prompt e files), do conteúdo das
// fixtures e da linkedin-data copiadas para o sandbox, do modelo, da data congelada, da versão do prompt de
// execução e de a skill existir ou não no baseline. Expectation mudada não muda a chave: o grader nota de novo.
// Imprime o plano em JSON e, fora do modo seco, o grava em <ws>/plano-iteration-<N>.json.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const REPO = path.resolve(__dirname, '..');
const TODAS = ['profills', 'acompanhar', 'criar-post', 'identidade', 'navegador', 'preparar', 'pautas', 'prospectar'];

function uso(msg) {
  process.stderr.write(msg + '\n');
  process.exit(2);
}

function lerArgs(argv) {
  const a = { comando: 'plano', skills: TODAS, baseline: 'main', iteracao: 1, ws: path.join(REPO, '..', 'profills-evals-workspace'),
    hoje: '2026-08-24', modelo: 'sonnet', versaoPrompt: 'v1', todos: false, seco: false, terminou: [] };
  const resto = [...argv];
  if (resto[0] === 'guardar') { a.comando = 'guardar'; resto.shift(); }
  while (resto.length) {
    const k = resto.shift();
    if (k === '--todos') { a.todos = true; continue; }
    if (k === '--seco') { a.seco = true; continue; }
    const v = resto.shift();
    if (v === undefined) uso('falta o valor de ' + k);
    if (k === '--skills') a.skills = v.split(',').filter(Boolean);
    else if (k === '--baseline') a.baseline = v;
    else if (k === '--iteracao') a.iteracao = Number(v);
    else if (k === '--ws') a.ws = path.resolve(v);
    else if (k === '--hoje') a.hoje = v;
    else if (k === '--modelo') a.modelo = v;
    else if (k === '--versao-prompt') a.versaoPrompt = v;
    else if (k === '--terminou') a.terminou = v.split(',').filter(Boolean);
    else uso('opção desconhecida ' + k);
  }
  return a;
}

const git = (...args) => execFileSync('git', ['-C', REPO, ...args], { encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
const gitTalvez = (...args) => { try { return git(...args); } catch { return null; } };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

// Conteúdo de um arquivo ou pasta (caminho relativo e bytes de cada arquivo, em ordem), ou '-' se não existe.
function hashConteudo(abs) {
  if (!fs.existsSync(abs)) return '-';
  const h = crypto.createHash('sha256');
  const andar = (p, rel) => {
    if (fs.statSync(p).isDirectory()) for (const n of fs.readdirSync(p).sort()) andar(path.join(p, n), rel + '/' + n);
    else h.update(rel + '\0' + sha(fs.readFileSync(p)) + '\n');
  };
  andar(abs, '');
  return h.digest('hex');
}

const slug = (prompt) => prompt.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '');

const lerEvals = (texto) => (texto ? JSON.parse(texto).evals : []);
const dentro = (p, pasta) => p.startsWith(pasta.replace(/\/?$/, '/'));

// Casos que o diff toca: Map "skill#id" -> caminho que tocou.
function casosTocados(a, casos) {
  const base = git('merge-base', a.baseline, 'HEAD');
  const mudados = [...new Set([
    ...git('diff', '--name-only', base).split('\n'),
    ...git('ls-files', '--others', '--exclude-standard').split('\n'),
  ].filter(Boolean))].sort();
  const tocados = new Map();
  const ignorados = [];
  for (const p of mudados) {
    let m, alvo;
    if ((m = p.match(/^plugins\/profills\/skills\/([^/]+)\//))) {
      alvo = casos.filter((c) => c.skill === m[1]);
    } else if (p.startsWith('plugins/profills/') || p.startsWith('linkedin-data/')) {
      alvo = casos;
    } else if ((m = p.match(/^evals\/([^/]+)\/evals\.json$/))) {
      const antigos = new Map(lerEvals(gitTalvez('show', base + ':' + p)).map((e) => [e.id, e]));
      const campos = (e) => JSON.stringify(e && [e.prompt, e.files || [], e.expected_output, e.expectations || []]);
      alvo = casos.filter((c) => c.skill === m[1] && campos(c.caso) !== campos(antigos.get(c.id)));
    } else if (p.startsWith('evals/')) {
      alvo = casos.filter((c) => (c.caso.files || []).some((f) => dentro(p, f)));
    } else alvo = [];
    if (!alvo.length) ignorados.push(p);
    for (const c of alvo) if (!tocados.has(c.skill + '#' + c.id)) tocados.set(c.skill + '#' + c.id, p);
  }
  return { tocados, mudados, ignorados };
}

function montarSandbox(runDir, caso) {
  for (const sub of ['outputs', 'run-1', 'repo']) fs.mkdirSync(path.join(runDir, sub), { recursive: true });
  const repo = path.join(runDir, 'repo');
  fs.cpSync(path.join(REPO, 'linkedin-data'), path.join(repo, 'linkedin-data'), { recursive: true });
  for (const f of caso.files || []) fs.cpSync(path.join(REPO, f), repo, { recursive: true, force: true });
  const apagar = path.join(repo, '.apagar');
  if (fs.existsSync(apagar)) {
    for (const linha of fs.readFileSync(apagar, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean)) {
      fs.rmSync(path.join(repo, linha), { recursive: true, force: true });
    }
    fs.rmSync(apagar);
  }
  execFileSync('git', ['init', '-q', repo]);
}

// Execução do baseline que terminou: o agente devolveu terminou: true e o workflow a marcou pelo guardar --terminou.
// O transcript sozinho não basta: ele é gravado antes da cópia dos arquivos para outputs/.
const marcador = (e) => path.join(e.dir, 'baseline', '.terminou');

function guardar(a) {
  const guardados = [];
  if (!fs.existsSync(a.ws)) return guardados;
  const planoDaIteracao = path.join(a.ws, 'plano-iteration-' + a.iteracao + '.json');
  if (a.terminou.length && fs.existsSync(planoDaIteracao)) {
    for (const e of JSON.parse(fs.readFileSync(planoDaIteracao, 'utf8')).evals) {
      if (a.terminou.includes(e.skill + '#' + e.id)) fs.writeFileSync(marcador(e), '');
    }
  }
  for (const n of fs.readdirSync(a.ws).filter((n) => /^plano-.*\.json$/.test(n))) {
    for (const e of JSON.parse(fs.readFileSync(path.join(a.ws, n), 'utf8')).evals) {
      const destino = path.join(a.ws, 'cache-base', e.chave, 'outputs');
      const origem = path.join(e.dir, 'baseline', 'outputs');
      if (e.base_em_cache || fs.existsSync(destino) || !fs.existsSync(marcador(e))) continue;
      const tmp = destino + '.tmp-' + process.pid;
      fs.rmSync(tmp, { recursive: true, force: true });
      fs.cpSync(origem, tmp, { recursive: true });
      fs.renameSync(tmp, destino);
      guardados.push(e.skill + '#' + e.id);
    }
  }
  return guardados;
}

function planejar(a) {
  const it = 'iteration-' + a.iteracao;
  // Antes de apagar as pastas desta iteração, guarda o baseline que a rodada anterior deixou pronto.
  const guardados = a.seco ? [] : guardar(a);
  fs.mkdirSync(a.ws, { recursive: true });
  const snapDir = path.join(a.ws, 'snapshot-' + a.baseline.replace(/[^a-zA-Z0-9]/g, '_'));
  const snapshot = execFileSync('bash', [path.join(REPO, 'evals', 'snapshot-baseline.sh'), REPO, a.baseline, snapDir], { encoding: 'utf8' })
    .trim().split('\n').pop();
  const semBaseline = a.skills.filter((s) => !fs.existsSync(path.join(snapshot, s, 'SKILL.md')));
  const arvore = gitTalvez('rev-parse', a.baseline + ':plugins/profills') || gitTalvez('rev-parse', a.baseline + ':skills') || uso('baseline sem skills: ' + a.baseline);
  const dados = hashConteudo(path.join(REPO, 'linkedin-data'));

  const casos = a.skills.flatMap((skill) =>
    lerEvals(fs.readFileSync(path.join(REPO, 'evals', skill, 'evals.json'), 'utf8')).map((caso) => ({ skill, id: caso.id, caso })));
  const sel = a.todos
    ? { tocados: new Map(casos.map((c) => [c.skill + '#' + c.id, '--todos'])), mudados: [], ignorados: [] }
    : casosTocados(a, casos);

  const evals = casos.filter((c) => sel.tocados.has(c.skill + '#' + c.id)).map(({ skill, id, caso }) => {
    const name = 'eval-' + id + '-' + slug(caso.prompt);
    const chave = sha(JSON.stringify({
      arvore, modelo: a.modelo, hoje: a.hoje, versao: a.versaoPrompt, sem_baseline: semBaseline.includes(skill), dados,
      caso: { prompt: caso.prompt, files: caso.files || [] },
      fixtures: (caso.files || []).map((f) => hashConteudo(path.join(REPO, f))),
    }));
    const cache = path.join(a.ws, 'cache-base', chave, 'outputs');
    return { skill, id, name, dir: path.join(a.ws, skill, it, name), chave, base_em_cache: fs.existsSync(cache),
      motivo: sel.tocados.get(skill + '#' + id), caso, cache };
  });

  if (!a.seco) {
    for (const e of evals) {
      fs.rmSync(e.dir, { recursive: true, force: true });
      fs.mkdirSync(e.dir, { recursive: true });
      fs.writeFileSync(path.join(e.dir, 'eval_metadata.json'), JSON.stringify({ eval_id: e.id, eval_name: e.name, prompt: e.caso.prompt,
        expected_output: e.caso.expected_output, assertions: e.caso.expectations || [] }, null, 2));
      montarSandbox(path.join(e.dir, 'atual'), e.caso);
      if (e.base_em_cache) {
        fs.mkdirSync(path.join(e.dir, 'baseline', 'run-1'), { recursive: true });
        fs.cpSync(e.cache, path.join(e.dir, 'baseline', 'outputs'), { recursive: true });
      } else montarSandbox(path.join(e.dir, 'baseline'), e.caso);
    }
  }

  const n = evals.length;
  const base = evals.filter((e) => !e.base_em_cache).length;
  const contagem = { casos: n, casos_pedidos: casos.length, preparar: 1, atual: n, base, base_em_cache: n - base, grade: n, agregar: n ? 1 : 0 };
  contagem.total = contagem.preparar + contagem.atual + contagem.base + contagem.grade + contagem.agregar;
  contagem.antes_desta_mudanca = 1 + 3 * casos.length + 1;
  const saida = {
    iteracao: it, baseline: a.baseline, snapshot, sem_baseline: semBaseline, seco: a.seco, todos: a.todos,
    skills_com_casos: [...new Set(evals.map((e) => e.skill))],
    evals: evals.map(({ caso, cache, ...e }) => e),
    mudados: sel.mudados, ignorados: sel.ignorados, guardados_agora: guardados, contagem,
  };
  if (!a.seco) fs.writeFileSync(path.join(a.ws, 'plano-' + it + '.json'), JSON.stringify(saida, null, 2));
  return saida;
}

const a = lerArgs(process.argv.slice(2));
const saida = a.comando === 'guardar' ? { guardados: guardar(a) } : planejar(a);
process.stdout.write(JSON.stringify(saida, null, 2) + '\n');
