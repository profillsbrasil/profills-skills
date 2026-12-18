#!/usr/bin/env node
// plano.test.js — o evals/plano.js escolhe só os casos que o diff toca e não repete o baseline que já rodou.
// Uso: node evals/plano.test.js   (sem dependência; clona o repo numa pasta temporária)

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'plano-'));
const repo = path.join(tmp, 'repo');
const ws = path.join(tmp, 'ws');
const sh = (cmd, ...args) => execFileSync(cmd, args, { cwd: repo, encoding: 'utf8' });
execFileSync('git', ['clone', '-q', '--no-hardlinks', path.join(__dirname, '..'), repo]);
fs.copyFileSync(path.join(__dirname, 'plano.js'), path.join(repo, 'evals', 'plano.js'));
sh('git', 'add', 'evals/plano.js');
sh('git', '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'plano', '--allow-empty');
sh('git', 'branch', 'base');

const plano = (...extra) => JSON.parse(sh('node', 'evals/plano.js', '--baseline', 'base', '--ws', ws, ...extra));
const casos = (p) => p.evals.map((e) => e.skill + '#' + e.id);

// Roda o workflow evals-profills com agentes de mentira: o preparar roda o comando do prompt no clone; os outros só contam.
const fonteWorkflow = fs.readFileSync(path.join(__dirname, '..', '.claude', 'workflows', 'evals-profills.js'), 'utf8').replace(/^export /m, '');
const repoWorkflow = fonteWorkflow.match(/const REPO = '([^']+)'/)[1];
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
async function workflow(args) {
  const agentes = [];
  let planoDoPreparar;
  const agent = async (prompt, opts) => {
    agentes.push(opts.label);
    if (opts.label !== 'preparar') return null;
    const cmd = prompt.split('\n').pop().split(repoWorkflow).join(repo);
    planoDoPreparar = JSON.parse(execFileSync('bash', ['-c', cmd], { cwd: repo, encoding: 'utf8' }));
    return planoDoPreparar;
  };
  const rodar = new AsyncFunction('args', 'agent', 'phase', 'log', 'pipeline', 'parallel', fonteWorkflow);
  const saida = await rodar({ ws, baseline: 'base', ...args }, agent, () => {}, () => {}, null, null);
  return { saida, agentes, plano: planoDoPreparar };
}
const evalsPautas = path.join(repo, 'evals', 'pautas', 'evals.json');
const mudarCaso = (id, campo, valor) => {
  const j = JSON.parse(fs.readFileSync(evalsPautas, 'utf8'));
  j.evals.find((e) => e.id === id)[campo] = valor;
  fs.writeFileSync(evalsPautas, JSON.stringify(j, null, 2));
};

(async () => { try {
  // Sem mudança nenhuma, a rodada padrão não tem caso; --todos tem todos.
  const parado = plano('--seco');
  assert.deepStrictEqual(casos(parado), []);
  assert.strictEqual(parado.contagem.total, 1);
  const todos = plano('--seco', '--todos', '--skills', 'pautas');
  assert.strictEqual(todos.evals.length, todos.contagem.casos_pedidos);
  assert.ok(todos.evals.length > 2);

  // O workflow sem caso tocado para no preparar; o seco também, e a chave do cache usa a data e o modelo da rodada.
  const vazio = await workflow({});
  assert.deepStrictEqual(vazio.agentes, ['preparar']);
  assert.deepStrictEqual(vazio.saida.casos, []);
  const seco = await workflow({ seco: true, todos: true, skills: ['pautas'], hoje: '2026-01-01' });
  assert.deepStrictEqual(seco.agentes, ['preparar']);
  assert.deepStrictEqual(seco.saida.contagem, todos.contagem);
  const chaves = (p) => p.evals.map((e) => e.chave);
  assert.deepStrictEqual(chaves(seco.plano), chaves(plano('--seco', '--todos', '--skills', 'pautas', '--hoje', '2026-01-01', '--modelo', 'sonnet')));
  assert.notDeepStrictEqual(chaves(seco.plano), chaves(todos));

  // Prompt de um caso mudado: só ele, com o baseline para rodar.
  mudarCaso(2, 'prompt', 'pedido novo');
  const um = plano('--skills', 'pautas,criar-post');
  assert.deepStrictEqual(casos(um), ['pautas#2']);
  assert.strictEqual(um.contagem.base, 1);
  assert.strictEqual(um.contagem.total, 1 + 1 + 1 + 1 + 1);
  const dir = um.evals[0].dir;
  assert.ok(fs.existsSync(path.join(dir, 'baseline', 'repo', '.git')), 'sandbox do baseline montado');
  assert.ok(fs.existsSync(path.join(dir, 'atual', 'repo', 'linkedin-data')), 'sandbox atual montado');

  // Baseline que não terminou não vai para o cache.
  assert.deepStrictEqual(plano('--skills', 'pautas', '--seco').evals.map((e) => e.base_em_cache), [false]);
  assert.deepStrictEqual(JSON.parse(sh('node', 'evals/plano.js', 'guardar', '--ws', ws)).guardados, []);

  // Transcript com a resposta final não basta: o agente pode ter sido cortado antes de copiar os arquivos.
  fs.writeFileSync(path.join(dir, 'baseline', 'outputs', 'transcript.md'), 'passos\n## Resposta final\nfeito\n');
  assert.deepStrictEqual(JSON.parse(sh('node', 'evals/plano.js', 'guardar', '--ws', ws)).guardados, []);

  // O agente do baseline devolveu terminou: a rodada seguinte, sem mudança nova, não o roda de novo e copia a saída dele.
  assert.deepStrictEqual(JSON.parse(sh('node', 'evals/plano.js', 'guardar', '--ws', ws, '--iteracao', '1', '--terminou', 'pautas#2')).guardados, ['pautas#2']);
  const segunda = plano('--skills', 'pautas', '--iteracao', '2');
  assert.deepStrictEqual(casos(segunda), ['pautas#2']);
  assert.strictEqual(segunda.contagem.base, 0);
  assert.strictEqual(segunda.contagem.total, 1 + 1 + 0 + 1 + 1);
  assert.strictEqual(fs.readFileSync(path.join(segunda.evals[0].dir, 'baseline', 'outputs', 'transcript.md'), 'utf8'), 'passos\n## Resposta final\nfeito\n');
  assert.ok(!fs.existsSync(path.join(segunda.evals[0].dir, 'baseline', 'repo')), 'sem sandbox para baseline em cache');

  // Expectation mudada: o caso roda e é notado de novo, o baseline segue do cache.
  mudarCaso(2, 'expectations', ['outra']);
  assert.deepStrictEqual(plano('--skills', 'pautas', '--seco').evals.map((e) => [e.id, e.base_em_cache]), [[2, true]]);

  // Fixture do caso mudada: a chave muda e o baseline roda.
  const fixture = path.join(repo, 'evals', 'pautas', 'files', '2', 'novo.txt');
  fs.mkdirSync(path.dirname(fixture), { recursive: true });
  fs.writeFileSync(fixture, 'x');
  const comFixture = plano('--skills', 'pautas', '--seco');
  assert.deepStrictEqual(comFixture.evals.map((e) => [e.id, e.base_em_cache]), [[2, false]]);
  fs.rmSync(fixture);

  // Fixture comum: todo caso que a lista; arquivo da skill: todos os casos dela.
  fs.appendFileSync(path.join(repo, 'evals', 'pautas', 'files', 'base', 'linkedin-data', 'voz.md'), '\n');
  const pautas = JSON.parse(fs.readFileSync(evalsPautas, 'utf8')).evals;
  const comBase = pautas.filter((e) => (e.files || []).includes('evals/pautas/files/base')).map((e) => 'pautas#' + e.id);
  assert.deepStrictEqual(casos(plano('--skills', 'pautas', '--seco')).sort(), [...new Set([...comBase, 'pautas#2'])].sort());
  sh('git', 'checkout', '-q', '--', 'evals/pautas');
  fs.appendFileSync(path.join(repo, 'plugins', 'profills', 'skills', 'pautas', 'SKILL.md'), '\n');
  const skill = plano('--skills', 'pautas,criar-post', '--seco');
  assert.deepStrictEqual(casos(skill), pautas.map((e) => 'pautas#' + e.id));

  // Mudança fora de skill, eval e dados não toca caso.
  sh('git', 'checkout', '-q', '--', 'plugins');
  fs.appendFileSync(path.join(repo, 'README.md'), '\n');
  const fora = plano('--seco');
  assert.deepStrictEqual(casos(fora), []);
  assert.deepStrictEqual(fora.ignorados, ['README.md']);
  console.log('plano.test.js: ok');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
} })().catch((e) => { console.error(e); process.exit(1); });
