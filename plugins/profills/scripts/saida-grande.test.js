#!/usr/bin/env node
// saida-grande.test.js — o JSON dos scripts chega inteiro por pipe, mesmo acima de 64 KB.
// Uso: node plugins/profills/scripts/saida-grande.test.js   (Node >= 22.13, sem dependência)
// Num pipe o stdout do Node é assíncrono: o script que chama process.exit logo depois do write perde o que
// não coube no buffer do pipe, 64 KB no Linux. Cada caso monta uma pasta que faz o script responder mais que
// isso, lê a saída só depois de o pipe encher e confere que o JSON chega inteiro. Também confere que nenhum
// script do plugin chama process.exit com outro código que não o 2 do erro de uso, que só escreve no stderr.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const PLUGIN = path.join(__dirname, '..');
const SKILLS = path.join(PLUGIN, 'skills');
const N = 3000;
// Bem acima do buffer do pipe somado ao que o processo pai lê adiantado: o corte aparece por volta dos 180 KB.
const MINIMO = 400 * 1024;

const slug = (i) => `empresa-${String(i).padStart(3, '0')}`;

// N empresas com a pesquisa vencida e a seleção com todas; coletas no layout da versão 2
// (catalog/raw/<slug>/), que o migrar.js planeja mover; uma coleta com N posts de engajamento ilegível.
function montarDados() {
  const dados = fs.mkdtempSync(path.join(os.tmpdir(), 'saida-grande-'));
  fs.mkdirSync(path.join(dados, 'refs'));
  const linhas = [];
  const selecao = [];
  for (let i = 0; i < N; i++) {
    const s = slug(i);
    linhas.push(`- [Empresa ${i}](${s}.md) — \`${s}\` · id — · setor envase · país BR · prioridade Alta · linkedin sim · instagram — · pesquisa 2020-01-01`);
    selecao.push(`- [Empresa ${i}](refs/${s}.md) — \`${s}\` · id — · envase · BR · linkedin \`${s}\``);
    fs.writeFileSync(path.join(dados, 'refs', `${s}.md`), `# Empresa ${i}\n`);
    const antiga = path.join(dados, 'catalog', 'raw', s, '2026-07-14');
    fs.mkdirSync(antiga, { recursive: true });
    fs.writeFileSync(path.join(antiga, 'posts.json'), '[]');
  }
  fs.writeFileSync(path.join(dados, 'refs', 'INDEX.md'), ['# Índice de referências — empresas do LinkedIn', '', '## Empresas', '', ...linhas, ''].join('\n'));
  fs.writeFileSync(path.join(dados, 'selection.md'), ['# Seleção ativa — 2026-08-24', '', ...selecao, ''].join('\n'));
  const coleta = path.join(dados, 'catalog', 'raw', 'linkedin', slug(0), '2026-08-24');
  fs.mkdirSync(coleta, { recursive: true });
  const posts = Array.from({ length: N }, (_, i) => ({ post_id: `urn:li:activity:${i}`, data: '2026-08-20', formato: 'imagem', engajamento: { likes: 'ilegível', comentarios: 0, reposts: 0 } }));
  fs.writeFileSync(path.join(coleta, 'posts.json'), JSON.stringify(posts));
  fs.writeFileSync(path.join(coleta, 'meta.json'), JSON.stringify({ slug: slug(0), status: 'ok', concluida: true, seguidores: 100, janela_dias: 7 }));
  return { dados, coleta };
}

// Roda o script com o stdout num pipe que ninguém lê por 500 ms: o pipe enche e o script tem de esperar
// a leitura em vez de sair. Depois lê tudo até o fim do processo.
function rodarPorPipe(script, args) {
  return new Promise((resolve) => {
    const filho = spawn(process.execPath, [script, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    const partes = [];
    let erro = '';
    filho.stderr.on('data', (c) => (erro += c));
    filho.stdout.on('data', (c) => partes.push(c));
    filho.stdout.pause();
    setTimeout(() => filho.stdout.resume(), 500);
    filho.on('close', (codigo) => resolve({ codigo, saida: Buffer.concat(partes).toString('utf8'), erro }));
  });
}

const casos = [];
const caso = (nome, fn) => casos.push({ nome, fn });

const { dados, coleta } = montarDados();
// O mapa.js lista no JSON cada problema do índice: numa pasta à parte, cada linha sem ficha em refs/.
function montarIndiceSemFichas() {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'saida-grande-mapa-'));
  fs.mkdirSync(path.join(pasta, 'refs'));
  const linhas = Array.from({ length: N }, (_, i) => `- [Empresa ${i}](${slug(i)}.md) — \`${slug(i)}\` · id — · setor envase · país BR · prioridade Alta · linkedin sim · instagram — · pesquisa 2026-08-01`);
  fs.writeFileSync(path.join(pasta, 'refs', 'INDEX.md'), ['# Índice de referências — empresas do LinkedIn', '', '## Empresas', '', ...linhas, ''].join('\n'));
  return pasta;
}
const semFichas = montarIndiceSemFichas();

const SCRIPTS = [
  ['indice.js', path.join(SKILLS, 'acompanhar', 'scripts', 'indice.js'), [path.join(dados, 'refs'), '--hoje', '2026-08-24']],
  ['metricas.js', path.join(SKILLS, 'acompanhar', 'scripts', 'metricas.js'), [coleta]],
  ['boletim.js', path.join(SKILLS, 'pautas', 'scripts', 'boletim.js'), [dados, '--hoje', '2026-08-24']],
  ['migrar.js', path.join(SKILLS, 'preparar', 'scripts', 'migrar.js'), [dados, '--hoje', '2026-08-24']],
  ['mapa.js', path.join(SKILLS, 'preparar', 'scripts', 'mapa.js'), [semFichas, '--hoje', '2026-08-24']],
];
for (const [nome, script, args] of SCRIPTS) {
  caso(`${nome}: saída de mais de 400 KB chega inteira por pipe`, async () => {
    const r = await rodarPorPipe(script, args);
    assert.doesNotThrow(() => JSON.parse(r.saida), `o JSON do ${nome} chegou cortado em ${r.saida.length} bytes (stderr: ${r.erro.slice(0, 200)})`);
    assert.ok(r.saida.length > MINIMO, `a pasta de teste faz o ${nome} responder mais de 400 KB (veio ${r.saida.length} bytes)`);
    assert.ok(r.codigo === 0 || r.codigo === 1, `exit 0 ou 1 (veio ${r.codigo})`);
  });
}

caso('nenhum script do plugin sai com process.exit depois de escrever no stdout', () => {
  const achados = [];
  const andar = (dir) => {
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, d.name);
      if (d.isDirectory()) andar(p);
      else if (/\.(c?js)$/.test(d.name) && !/\.test\.c?js$/.test(d.name)) {
        fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => {
          if (/process\.exit\((?!2\))/.test(l)) achados.push(`${path.relative(PLUGIN, p)}:${i + 1}`);
        });
      }
    }
  };
  andar(PLUGIN);
  assert.deepStrictEqual(achados, [], 'use process.exitCode e deixe o processo terminar; process.exit fica só para o erro de uso (2), no stderr');
});

(async () => {
  let falhas = 0;
  for (const { nome, fn } of casos) {
    try {
      await fn();
      console.log(`ok     ${nome}`);
    } catch (e) {
      falhas++;
      console.log(`FALHOU ${nome}\n       ${e.message.split('\n').join('\n       ')}`);
    }
  }
  for (const p of [dados, semFichas]) fs.rmSync(p, { recursive: true, force: true });
  console.log(`${casos.length - falhas}/${casos.length} casos passaram`);
  process.exitCode = falhas ? 1 : 0;
})();
