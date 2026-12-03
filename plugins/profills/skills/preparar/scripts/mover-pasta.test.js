#!/usr/bin/env node
// mover-pasta.test.js — casos da mudança da pasta de dados de ~/Profills LinkedIn/ para ~/Profills/profills-agente/.
// Uso: node plugins/profills/skills/preparar/scripts/mover-pasta.test.js   (Node >= 18, sem dependência)
// Cada caso monta uma pasta pessoal temporária, roda mover-pasta.js como processo e confere a saída e o disco.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const MOVER = path.join(__dirname, 'mover-pasta.js');
const { causaDoErro } = require(MOVER);

function montarHome({ antiga, nova } = {}) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'mover-pasta-test-'));
  const escrever = (raiz, arquivos) => {
    for (const [rel, texto] of Object.entries(arquivos)) {
      fs.mkdirSync(path.dirname(path.join(raiz, rel)), { recursive: true });
      fs.writeFileSync(path.join(raiz, rel), texto);
    }
  };
  if (antiga) escrever(path.join(home, 'Profills LinkedIn'), antiga);
  if (nova) escrever(path.join(home, 'Profills', 'profills-agente'), nova);
  return home;
}

const ANTIGA = (home) => path.join(home, 'Profills LinkedIn');
const NOVA = (home) => path.join(home, 'Profills', 'profills-agente');

function rodar(home, { aplicar = false, cwd = os.tmpdir() } = {}) {
  const args = [MOVER, '--home', home, ...(aplicar ? ['--aplicar'] : [])];
  const r = spawnSync(process.execPath, args, { encoding: 'utf8', cwd });
  let json = null;
  try {
    json = JSON.parse(r.stdout);
  } catch (e) {
    json = null;
  }
  return { status: r.status, json, stderr: r.stderr };
}

// Conteúdo de cada arquivo da pasta, pelo caminho relativo: o que o comercial perderia se algo sumisse.
function conteudo(pasta) {
  const mapa = {};
  const andar = (dir) => {
    for (const nome of fs.readdirSync(dir)) {
      const p = path.join(dir, nome);
      if (fs.statSync(p).isDirectory()) andar(p);
      else mapa[path.relative(pasta, p)] = fs.readFileSync(p, 'utf8');
    }
  };
  andar(pasta);
  return mapa;
}

const PASTA_ANTIGA = {
  '.profills.json': '{"versao_dados": 5, "atualizado_em": "2026-11-20"}\n',
  'voz.md': '# Voz\n\nquem escreve: eu\n',
  'refs/INDEX.md': '# Índice\n',
  'catalog/raw/linkedin/alfa/2026-11-20/posts.json': '[]\n',
  '.backup/2026-11-01/refs/INDEX.md': '# antigo\n',
  'AGENTS.md': 'notas\n',
  'CLAUDE.md': '@AGENTS.md\n',
};

const casos = [
  ['só a antiga: sem --aplicar diz a_mover e não muda nada', () => {
    const home = montarHome({ antiga: PASTA_ANTIGA });
    const r = rodar(home);
    assert.strictEqual(r.status, 0, r.stderr);
    assert.strictEqual(r.json.situacao, 'a_mover');
    assert.strictEqual(r.json.dados, ANTIGA(home), 'por enquanto vale a antiga');
    assert.strictEqual(r.json.aplicado, false);
    assert.ok(!fs.existsSync(path.join(home, 'Profills')), 'nem a pasta Profills nasce na simulação');
    assert.deepStrictEqual(conteudo(ANTIGA(home)), PASTA_ANTIGA);
  }],

  ['só a antiga: --aplicar move tudo, com os ocultos, e a antiga some', () => {
    const home = montarHome({ antiga: PASTA_ANTIGA });
    const r = rodar(home, { aplicar: true });
    assert.strictEqual(r.status, 0, r.stderr);
    assert.strictEqual(r.json.situacao, 'movida');
    assert.strictEqual(r.json.aplicado, true);
    assert.strictEqual(r.json.dados, NOVA(home));
    assert.ok(!fs.existsSync(ANTIGA(home)), 'a antiga não fica para trás');
    assert.deepStrictEqual(conteudo(NOVA(home)), PASTA_ANTIGA, 'cada arquivo chegou igual');
  }],

  ['rodar de novo depois de mover dá no_lugar e não mexe em nada', () => {
    const home = montarHome({ antiga: PASTA_ANTIGA });
    rodar(home, { aplicar: true });
    const r = rodar(home, { aplicar: true });
    assert.strictEqual(r.status, 0, r.stderr);
    assert.strictEqual(r.json.situacao, 'no_lugar');
    assert.strictEqual(r.json.aplicado, false);
    assert.strictEqual(r.json.dados, NOVA(home));
    assert.deepStrictEqual(conteudo(NOVA(home)), PASTA_ANTIGA);
  }],

  ['a pasta Profills já existe com outra coisa dentro: move ao lado dela sem tocar no resto', () => {
    const home = montarHome({ antiga: PASTA_ANTIGA });
    const vizinha = path.join(home, 'Profills', 'profills-secretaria');
    fs.mkdirSync(vizinha, { recursive: true });
    fs.writeFileSync(path.join(vizinha, 'x.txt'), 'outro produto\n');
    const r = rodar(home, { aplicar: true });
    assert.strictEqual(r.json.situacao, 'movida');
    assert.deepStrictEqual(conteudo(NOVA(home)), PASTA_ANTIGA);
    assert.strictEqual(fs.readFileSync(path.join(vizinha, 'x.txt'), 'utf8'), 'outro produto\n');
  }],

  ['as duas existem: não junta, não sobrescreve e segue com a nova', () => {
    const nova = { 'voz.md': '# Voz nova\n', '.profills.json': '{"versao_dados": 5}\n' };
    const home = montarHome({ antiga: PASTA_ANTIGA, nova });
    const r = rodar(home, { aplicar: true });
    assert.strictEqual(r.status, 0, r.stderr);
    assert.strictEqual(r.json.situacao, 'as_duas');
    assert.strictEqual(r.json.aplicado, false);
    assert.strictEqual(r.json.dados, NOVA(home));
    assert.deepStrictEqual(conteudo(ANTIGA(home)), PASTA_ANTIGA, 'a antiga fica como estava');
    assert.deepStrictEqual(conteudo(NOVA(home)), nova, 'a nova fica como estava');
  }],

  ['a nova existe vazia e a antiga também: não move para dentro dela', () => {
    const home = montarHome({ antiga: PASTA_ANTIGA });
    fs.mkdirSync(NOVA(home), { recursive: true });
    const r = rodar(home, { aplicar: true });
    assert.strictEqual(r.json.situacao, 'as_duas');
    assert.deepStrictEqual(conteudo(NOVA(home)), {}, 'nada entrou na nova');
    assert.deepStrictEqual(conteudo(ANTIGA(home)), PASTA_ANTIGA);
  }],

  ['só a nova: no_lugar', () => {
    const home = montarHome({ nova: { 'voz.md': 'v\n' } });
    const r = rodar(home, { aplicar: true });
    assert.strictEqual(r.status, 0);
    assert.strictEqual(r.json.situacao, 'no_lugar');
    assert.strictEqual(r.json.dados, NOVA(home));
  }],

  ['nenhuma das duas: nenhuma, sem criar pasta', () => {
    const home = montarHome();
    const r = rodar(home, { aplicar: true });
    assert.strictEqual(r.status, 0);
    assert.strictEqual(r.json.situacao, 'nenhuma');
    assert.strictEqual(r.json.dados, NOVA(home), 'a pasta a criar é a nova');
    assert.deepStrictEqual(fs.readdirSync(home), [], 'a preparar cria a pasta depois; este script não');
  }],

  ['diretório atual dentro da antiga: aberto_dentro, sem mover', () => {
    const home = montarHome({ antiga: PASTA_ANTIGA });
    for (const cwd of [ANTIGA(home), path.join(ANTIGA(home), 'refs')]) {
      const r = rodar(home, { aplicar: true, cwd });
      assert.strictEqual(r.status, 1, `exit 1 com cwd ${cwd}`);
      assert.strictEqual(r.json.situacao, 'aberto_dentro');
      assert.strictEqual(r.json.ok, false);
      assert.strictEqual(r.json.dados, ANTIGA(home));
      assert.ok(!fs.existsSync(NOVA(home)), 'não moveu');
    }
    const r = rodar(home, { aplicar: true, cwd: home });
    assert.strictEqual(r.json.situacao, 'movida', 'aberto na pasta pessoal, move');
  }],

  ['pasta pessoal sem permissão de escrita: a antiga fica inteira, e a nova rodada termina', () => {
    if (process.getuid && process.getuid() === 0) return 'pulado: root ignora a permissão';
    if (process.platform === 'win32') return 'pulado: chmod não tira a escrita no Windows';
    const home = montarHome({ antiga: PASTA_ANTIGA });
    fs.mkdirSync(path.join(home, 'Profills'));
    fs.chmodSync(home, 0o555);
    let r;
    try {
      r = rodar(home, { aplicar: true });
    } finally {
      fs.chmodSync(home, 0o755);
    }
    assert.strictEqual(r.status, 1);
    assert.strictEqual(r.json.ok, false);
    assert.strictEqual(r.json.situacao, 'a_mover');
    assert.strictEqual(r.json.causa, 'sem_permissao');
    assert.ok(r.json.erro.includes(ANTIGA(home)) && r.json.erro.includes(NOVA(home)), r.json.erro);
    assert.strictEqual(r.json.dados, ANTIGA(home));
    assert.deepStrictEqual(conteudo(ANTIGA(home)), PASTA_ANTIGA, 'nada se perdeu');
    assert.ok(!fs.existsSync(NOVA(home)));
    const deNovo = rodar(home, { aplicar: true });
    assert.strictEqual(deNovo.json.situacao, 'movida');
    assert.deepStrictEqual(conteudo(NOVA(home)), PASTA_ANTIGA);
  }],

  ['causa do erro: arquivo aberto no Windows é em_uso, permissão no Linux é sem_permissao', () => {
    for (const codigo of ['EPERM', 'EACCES', 'EBUSY']) assert.strictEqual(causaDoErro(codigo, 'win32'), 'em_uso', codigo);
    assert.strictEqual(causaDoErro('EBUSY', 'linux'), 'em_uso');
    assert.strictEqual(causaDoErro('EACCES', 'linux'), 'sem_permissao');
    assert.strictEqual(causaDoErro('EPERM', 'darwin'), 'sem_permissao');
    assert.strictEqual(causaDoErro('EXDEV', 'win32'), 'outro_disco');
    assert.strictEqual(causaDoErro('ENOSPC', 'linux'), 'disco_cheio');
    assert.strictEqual(causaDoErro('EIO', 'linux'), 'outra');
  }],

  ['argumento errado sai com 2', () => {
    const r = spawnSync(process.execPath, [MOVER, '--sei-la'], { encoding: 'utf8' });
    assert.strictEqual(r.status, 2);
    const s = spawnSync(process.execPath, [MOVER, '--home', path.join(os.tmpdir(), 'nao-existe-mover-pasta')], { encoding: 'utf8' });
    assert.strictEqual(s.status, 2);
  }],
];

let falhas = 0;
for (const [nome, caso] of casos) {
  try {
    const nota = caso();
    console.log(`ok     ${nome}${nota ? ` (${nota})` : ''}`);
  } catch (e) {
    falhas++;
    console.log(`FALHA  ${nome}: ${e.message.split('\n')[0]}`);
  }
}
console.log(`${casos.length - falhas}/${casos.length} casos passaram`);
process.exit(falhas ? 1 : 0);
