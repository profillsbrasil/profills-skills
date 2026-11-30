#!/usr/bin/env node
// rodada.test.js: o rodada.js sobre a pasta fictícia da base dos evals da pautas (evals/pautas/files/base),
// com fontes.md, suprimidos.md e pastas de rodada montadas aqui. Uso: node .../rodada.test.js (Node >= 22.13).

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const SCRIPT = path.join(__dirname, 'rodada.js');
const BASE = path.join(__dirname, '..', '..', '..', '..', '..', 'evals', 'pautas', 'files', 'base', 'linkedin-data');

function montar({ fontes, suprimidos, rodadas = [] } = {}) {
  const dados = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rodada-test-')), 'linkedin-data');
  fs.cpSync(BASE, dados, { recursive: true });
  const pasta = path.join(dados, 'prospeccao');
  fs.mkdirSync(pasta, { recursive: true });
  if (fontes !== undefined) fs.writeFileSync(path.join(pasta, 'fontes.md'), fontes);
  if (suprimidos !== undefined) fs.writeFileSync(path.join(pasta, 'suprimidos.md'), suprimidos);
  rodadas.forEach((n) => fs.mkdirSync(path.join(pasta, n)));
  return dados;
}

function rodar(dados, ...args) {
  const r = spawnSync(process.execPath, [SCRIPT, dados, '--hoje', '2026-08-24', ...args], { encoding: 'utf8' });
  return { status: r.status, json: JSON.parse(r.stdout), stderr: r.stderr };
}

const casos = [
  ['concorrentes pelos comentários da coleta mais recente de cada post, sem repetir post', () => {
    const { status, json } = rodar(montar());
    assert.strictEqual(status, 0);
    const c = json.concorrentes;
    assert.deepStrictEqual(c.slice(0, 2).map((p) => [p.empresa, p.comentarios]), [['Nordic Fill Systems', 27], ['Alfa Envase', 18]]);
    assert.strictEqual(new Set(c.map((p) => p.url)).size, c.length, 'cada post uma vez');
    assert.ok(c.every((p) => p.comentarios > 0 && p.coleta >= '2026-07-25'), 'só post com comentário, dentro dos 30 dias');
    assert.deepStrictEqual(json.fontes, { arquivo: path.join(json.dados, 'prospeccao', 'fontes.md'), existe: false, contas: [], empresa: [] });
  }],

  ['a coleta de hoje conta no limite de páginas', () => {
    const { json } = rodar(montar());
    assert.deepStrictEqual(json.limites, { posts: 10, perfis: 5, paginas_livres_hoje: 27, paginas_da_coleta_hoje: 9, limite_paginas: 36 });
  }],

  ['conta do próprio comercial não é concorrente, e fontes e suprimidos saem lidos', () => {
    const dados = montar({
      fontes: '# Minhas contas\n\n- linkedin pessoal: https://www.linkedin.com/in/Vendedor-Exemplo?trk=x\n- linkedin empresa: https://www.linkedin.com/company/alfa-envase/\n- empresa: Alfa Envase, Alfa\n',
      suprimidos: '# Não listar mais\n\n- https://www.instagram.com/Eva_Suprimida\n- linkedin.com/in/joao-exemplo/\n',
    });
    const { status, json } = rodar(dados);
    assert.strictEqual(status, 0);
    assert.ok(!json.concorrentes.some((p) => p.slug === 'alfa-envase'), 'posts da própria empresa ficam fora');
    assert.deepStrictEqual(json.fontes.contas, [
      { rede: 'linkedin', tipo: 'pessoal', link: 'https://www.linkedin.com/in/vendedor-exemplo/' },
      { rede: 'linkedin', tipo: 'empresa', link: 'https://www.linkedin.com/company/alfa-envase/' },
    ]);
    assert.deepStrictEqual(json.fontes.empresa, ['Alfa Envase', 'Alfa']);
    assert.deepStrictEqual(json.suprimidos.links, ['https://www.instagram.com/eva_suprimida/', 'https://www.linkedin.com/in/joao-exemplo/']);
  }],

  ['linha ilegível no suprimidos.md ou no fontes.md é problema', () => {
    const { status, json } = rodar(montar({ suprimidos: '- Eva, que pediu para sair\n', fontes: '- linkedin empresa: https://www.linkedin.com/in/vendedor/\n' }));
    assert.strictEqual(status, 1);
    assert.deepStrictEqual(json.problemas.map((p) => p.tipo).sort(), ['fonte_ilegivel', 'suprimido_ilegivel']);
  }],

  ['relatório com mais de 90 dias é listado para apagar, e nada é apagado', () => {
    const dados = montar({ rodadas: ['2026-05-01-concorrentes', '2026-06-01-meus-posts', 'notas'] });
    const { json } = rodar(dados);
    assert.deepStrictEqual(json.antigos, [{ pasta: path.join(dados, 'prospeccao', '2026-05-01-concorrentes'), data: '2026-05-01' }]);
    assert.ok(fs.existsSync(path.join(dados, 'prospeccao', '2026-05-01-concorrentes')));
  }],
];

let falhas = 0;
for (const [nome, fn] of casos) {
  try {
    fn();
    console.log(`ok     ${nome}`);
  } catch (e) {
    falhas += 1;
    console.log(`FALHA  ${nome}: ${e.message.split('\n')[0]}`);
  }
}
console.log(`${casos.length - falhas}/${casos.length} casos passaram`);
process.exit(falhas ? 1 : 0);
