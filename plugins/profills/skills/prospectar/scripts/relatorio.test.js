#!/usr/bin/env node
// relatorio.test.js: o relatorio.js recusa o que a prospecção não guarda e gera a página e o registro de um
// relatório fictício. Uso: node plugins/profills/skills/prospectar/scripts/relatorio.test.js (Node >= 18).

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const SCRIPT = path.join(__dirname, 'relatorio.js');
const EXEMPLO = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'relatorio-exemplo.json'), 'utf8'));
const copia = () => JSON.parse(JSON.stringify(EXEMPLO));

// DADOS/prospeccao/<data>-<nome>/relatorio.json numa pasta temporária, com o suprimidos.md ao lado da rodada.
function montar(dados, suprimidos) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'relatorio-test-'));
  const pasta = path.join(raiz, 'prospeccao', '2026-08-24-rodada');
  fs.mkdirSync(pasta, { recursive: true });
  if (suprimidos !== undefined) fs.writeFileSync(path.join(raiz, 'prospeccao', 'suprimidos.md'), suprimidos);
  const arquivo = path.join(pasta, 'relatorio.json');
  fs.writeFileSync(arquivo, JSON.stringify(dados, null, 2));
  return { pasta, arquivo };
}

function gerar(dados, suprimidos) {
  const { pasta, arquivo } = montar(dados, suprimidos);
  const r = spawnSync(process.execPath, [SCRIPT, arquivo], { encoding: 'utf8' });
  return { ...r, pasta };
}

function recusa(dados, trecho, suprimidos) {
  const r = gerar(dados, suprimidos);
  assert.strictEqual(r.status, 2, `devia recusar (${trecho}); saiu ${r.status}: ${r.stdout}`);
  assert.ok(r.stderr.includes(trecho), `erro sem "${trecho}": ${r.stderr}`);
  assert.ok(!fs.existsSync(path.join(r.pasta, 'relatorio.html')), 'recusado não grava página');
}

const casos = [
  ['gera a página e o registro do exemplo', () => {
    const r = gerar(copia(), '# Não listar mais\n\n- https://www.linkedin.com/in/outra-pessoa-exemplo/\n');
    assert.strictEqual(r.status, 0, r.stderr);
    const saida = JSON.parse(r.stdout);
    assert.deepStrictEqual([saida.pessoas, saida.por_interesse, saida.por_origem], [4, { quente: 2, morno: 1, frio: 1 }, { a: 1, b: 2, c: 2 }]);
    const html = fs.readFileSync(saida.html, 'utf8');
    const md = fs.readFileSync(saida.md, 'utf8');
    assert.ok(html.includes('Dados públicos lidos na rede, nos posts abaixo, para contato comercial individual'), 'frase de origem no cabeçalho');
    assert.ok(html.includes('Telefone de perfil não é para WhatsApp frio'), 'regra da abordagem');
    assert.ok(html.includes('href="https://www.linkedin.com/in/ana-ficticia-exemplo/" target="_blank" rel="noopener noreferrer"'), 'perfil abre em outra aba');
    assert.strictEqual((html.match(/data-copiar=/g) || []).length, 4, 'um Copiar por pessoa');
    assert.ok(html.indexOf('Ana Fictícia') < html.indexOf('Bruno Teste') && html.indexOf('Bruno Teste') < html.indexOf('carla.exemplo'), 'quente, morno, frio');
    assert.ok(html.includes('botão Contato do perfil profissional'), 'diz de onde veio o e-mail');
    assert.ok(!/<form|<input(?! )|fetch\(|localStorage/.test(html), 'a página não grava nem envia nada');
    assert.ok(md.includes('## Quente (2)') && md.includes('- Perfil: https://www.instagram.com/carla.exemplo/ (instagram)'));
    assert.ok(md.includes('Ficaram de fora 19 comentários: 2 do autor do post, 1 seu, 1 de quem você pediu'));
  }],

  ['texto do comentário não se guarda', () => {
    const d = copia();
    d.pessoas[0].texto = 'quanto custa?';
    recusa(d, 'o texto do comentário não se guarda');
  }],

  ['campo fora do formato é recusado', () => {
    const d = copia();
    d.pessoas[1].telefone_achado = '11 99999-0000';
    recusa(d, 'campo que o relatório não tem');
  }],

  ['quem está no suprimidos.md não entra', () => {
    recusa(copia(), 'está no suprimidos.md', '- https://www.linkedin.com/in/Bruno-Teste-Exemplo\n');
  }],

  ['contato só de quente', () => {
    const d = copia();
    d.pessoas[1].contatos = [{ tipo: 'site', valor: 'https://gama-exemplo.com.br', fonte: 'perfil_linkedin' }];
    recusa(d, 'o perfil só se abre para quem é quente');
  }],

  ['e-mail e telefone só do botão Contato do Instagram', () => {
    const d = copia();
    d.pessoas[0].contatos = [{ tipo: 'email', valor: 'ana@delta-exemplo.com.br', fonte: 'perfil_linkedin' }];
    recusa(d, 'não vem de perfil_linkedin');
  }],

  ['no máximo 5 pessoas com contato', () => {
    const d = copia();
    for (let k = 0; k < 5; k += 1) {
      d.pessoas.push({ ...d.pessoas[0], nome: `Pessoa ${k}`, perfil: `https://www.linkedin.com/in/pessoa-exemplo-${k}/` });
    }
    recusa(d, 'a rodada abre no máximo 5 perfis');
  }],

  ['link com o _ do bloco de leitura é recusado', () => {
    const d = copia();
    d.pessoas[0].perfil = 'https://www.linkedin.com/in/ana-1234_5678/';
    d.pessoas[0].comentarios = ['https://www.linkedin.com/feed/update/urn:li:ugcPost:7360_0000/?commentUrn=x'];
    recusa(d, 'tire o _ e o espaço que o bloco de leitura põe');
  }],

  ['origem que não existe é recusada', () => {
    const d = copia();
    d.pessoas[2].origens = ['z'];
    recusa(d, 'cita "z", que não está em origens');
  }],

  ['rodada sem ninguém gera a página vazia', () => {
    const d = copia();
    d.pessoas = [];
    const r = gerar(d);
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(fs.readFileSync(path.join(r.pasta, 'relatorio.html'), 'utf8').includes('Ninguém para abordar nesta rodada'));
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
