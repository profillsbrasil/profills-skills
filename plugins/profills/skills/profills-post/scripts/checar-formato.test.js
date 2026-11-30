#!/usr/bin/env node
// checar-formato.test.js — casos do checar-formato.js, rodados pelo terminal como a skill roda.
// Uso: node plugins/profills/skills/profills-post/scripts/checar-formato.test.js   (Node >= 18, sem dependência)
// Cada caso grava um rascunho (e um voz.md quando precisa) numa pasta temporária, roda o script como processo e confere o JSON.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const SCRIPT = path.join(__dirname, 'checar-formato.js');

function frase(n) {
  const base = 'Linha de texto do post sobre a caixa de envase e a rotina da fábrica ';
  return base.repeat(Math.ceil(n / base.length) + 1).slice(0, n - 1).replace(/ $/, 'a') + '.';
}

function voz({ banidas = [], permitidos = null }) {
  const linhas = ['# Voz', '', '## Palavras banidas', '', ...banidas.map((t) => `- "${t}" (2026-11-10)`), ''];
  if (permitidos) linhas.push('## Termos permitidos', '', ...permitidos.map((t) => `- "${t}"`), '');
  linhas.push('## Isso não sou eu', '', '- abertura motivacional', '');
  return linhas.join('\n');
}

function rodar(conteudoDoArquivo, extras = []) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'checar-formato-test-'));
  const rascunho = path.join(pasta, 'rascunho.md');
  fs.writeFileSync(rascunho, conteudoDoArquivo);
  const r = spawnSync(process.execPath, [SCRIPT, rascunho, ...extras], { encoding: 'utf8' });
  let json = null;
  try {
    json = JSON.parse(r.stdout);
  } catch (e) {
    json = null;
  }
  return { status: r.status, json, stderr: r.stderr };
}

// Texto de n caracteres em parágrafos curtos, com a primeira linha curta como hook.
function post(n) {
  const linhas = [frase(80)];
  while (linhas.join('\n\n').length + 2 + 120 < n) linhas.push(frase(120));
  const falta = n - linhas.join('\n\n').length - 2;
  if (falta > 0) linhas.push(frase(falta));
  const texto = linhas.join('\n\n');
  assert.strictEqual(texto.length, n, `o post de teste tem ${n} chars`);
  return texto;
}

function checar(texto, vozMd, cabecalho = 'tema: teste') {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'checar-formato-test-'));
  const rascunho = path.join(pasta, 'rascunho.md');
  fs.writeFileSync(rascunho, `${cabecalho}\n---\n${texto}\n`);
  const args = [SCRIPT, rascunho];
  if (vozMd !== undefined) {
    fs.writeFileSync(path.join(pasta, 'voz.md'), vozMd);
    args.push('--voz', path.join(pasta, 'voz.md'));
  }
  const r = spawnSync(process.execPath, args, { encoding: 'utf8' });
  let json = null;
  try {
    json = JSON.parse(r.stdout);
  } catch (e) {
    json = null;
  }
  assert.ok(json, `checar-formato.js não devolveu JSON: ${r.stderr.slice(0, 300)}`);
  return { status: r.status, json };
}

function postSemLinhaEmBranco(tituloChars) {
  const linhas = [frase(tituloChars)];
  while (linhas.join('\n').length + 151 < 1300) linhas.push(frase(150));
  linhas.push(frase(1300 - linhas.join('\n').length - 1));
  const texto = linhas.join('\n');
  assert.strictEqual(texto.length, 1300, 'o post de teste tem 1300 chars');
  assert.ok(!/\n\s*\n/.test(texto), 'o post de teste não tem linha em branco');
  return texto;
}

const banidas = (texto, opcoes) => checar(texto, voz(opcoes)).json.palavras_banidas_encontradas;

const casos = [
  ['hook: título curto, sem linha em branco, 1300 chars no total: hook é a primeira linha e o post passa', () => {
    const { status, json } = checar(postSemLinhaEmBranco(120));
    assert.strictEqual(json.hook_chars, 120);
    assert.strictEqual(json.hook_cabe, true);
    assert.deepStrictEqual(json.falhas, []);
    assert.strictEqual(json.ok, true);
    assert.strictEqual(status, 0, 'exit 0');
  }],
  ['hook: título de 200 chars sem linha em branco cabe no corte de 210 e o post passa', () => {
    const { status, json } = checar(postSemLinhaEmBranco(200));
    assert.strictEqual(json.hook_chars, 200);
    assert.strictEqual(json.hook_cabe, true);
    assert.strictEqual(json.paragrafo_longo, false);
    assert.deepStrictEqual(json.falhas, []);
    assert.strictEqual(status, 0, 'exit 0');
  }],
  ['hook: primeiro parágrafo de 200 chars numa linha, com linha em branco depois, também passa', () => {
    const { json } = checar([frase(200), '', frase(150), frase(150)].join('\n'));
    assert.strictEqual(json.hook_chars, 200);
    assert.strictEqual(json.paragrafo_longo, false);
    assert.deepStrictEqual(json.falhas, []);
  }],
  ['parágrafo longo: linha de 190 chars fora do hook continua reprovada', () => {
    const { status, json } = checar([frase(120), frase(190), frase(150)].join('\n'));
    assert.deepStrictEqual(json.linhas_longas, [{ linha: 2, chars: 190 }]);
    assert.strictEqual(json.paragrafo_longo, true);
    assert.strictEqual(status, 1, 'exit 1');
  }],
  ['hook: primeira linha acima de 210 chars continua reprovada', () => {
    const { status, json } = checar(postSemLinhaEmBranco(230));
    assert.strictEqual(json.hook_chars, 230);
    assert.strictEqual(json.hook_cabe, false);
    assert.deepStrictEqual(json.falhas, ['hook com 230 chars, acima do corte de 210 no LinkedIn']);
    assert.strictEqual(status, 1, 'exit 1');
  }],
  ['hook: com linha em branco, o hook continua sendo o primeiro parágrafo inteiro', () => {
    const texto = [frase(120), frase(120), '', frase(150), frase(150)].join('\n');
    const { json } = checar(texto);
    assert.strictEqual(json.hook_chars, 241);
    assert.strictEqual(json.hook_cabe, false);
  }],
  ['banidas: "resolução" não dispara "solução"', () => {
    assert.deepStrictEqual(banidas('A resolução do problema veio da linha.', { banidas: ['solução'] }), []);
  }],
  ['banidas: o plural "soluções" dispara "solução", também em maiúscula', () => {
    assert.deepStrictEqual(banidas('Temos soluções para a linha.', { banidas: ['solução'] }), ['solução']);
    assert.deepStrictEqual(banidas('SOLUÇÕES PARA A LINHA.', { banidas: ['solução'] }), ['solução']);
    assert.deepStrictEqual(banidas('Uma solução, e só.', { banidas: ['solução'] }), ['solução']);
  }],
  ['banidas: "top" não casa dentro de "topo"', () => {
    assert.deepStrictEqual(banidas('O topo da caixa.', { banidas: ['top'] }), []);
  }],
  ['banidas: termo de mais de uma palavra continua funcionando', () => {
    assert.deepStrictEqual(banidas('Uma solução robusta para o envase.', { banidas: ['solução robusta'] }), ['solução robusta']);
    assert.deepStrictEqual(banidas('Uma solução que é robusta.', { banidas: ['solução robusta'] }), []);
  }],
  ['banidas: com "gable top" permitido, "a caixa gable top" passa', () => {
    assert.deepStrictEqual(banidas('a caixa gable top', { banidas: ['top'], permitidos: ['gable top'] }), []);
    assert.deepStrictEqual(banidas('A caixa Gable Top chegou.', { banidas: ['top'], permitidos: ['gable top'] }), []);
  }],
  ['banidas: com "gable top" permitido, "produto top de linha" é reprovado', () => {
    const { status, json } = checar('produto top de linha', voz({ banidas: ['top'], permitidos: ['gable top'] }));
    assert.deepStrictEqual(json.palavras_banidas_encontradas, ['top']);
    assert.ok(json.falhas.includes('palavra banida do voz.md no texto: top'), json.falhas.join(' | '));
    assert.strictEqual(status, 1, 'exit 1');
  }],
  ['banidas: texto com o termo permitido e o banido solto reprova', () => {
    const texto = 'A caixa gable top chegou.\n\nÉ um produto top de linha.';
    assert.deepStrictEqual(banidas(texto, { banidas: ['top'], permitidos: ['gable top'] }), ['top']);
  }],
  ['banidas: o exemplo do gable top passa com o permitido e reprova sem ele', () => {
    const texto = 'A caixa gable top chegou.\n\nA resolução do problema veio da linha.';
    assert.deepStrictEqual(banidas(texto, { banidas: ['top', 'solução'], permitidos: ['gable top'] }), []);
    assert.deepStrictEqual(banidas(texto, { banidas: ['top', 'solução'] }), ['top']);
  }],
  ['links: o domínio solto noutra frase aparece junto da URL que o contém', () => {
    const texto = 'Veja www.profills.com.br/dosadoras para a linha.\n\nO site é profills.com.br, sem segredo.';
    assert.deepStrictEqual(checar(texto).json.links, ['www.profills.com.br/dosadoras', 'profills.com.br']);
  }],
  ['links: um link só aparece uma vez', () => {
    assert.deepStrictEqual(checar('Veja https://profills.com.br/x hoje.').json.links, ['https://profills.com.br/x']);
  }],
  ['tamanho: post curto passa sem aviso nem campo de mínimo', () => {
    const { status, json } = checar('Troquei o bico e a perda caiu.\n\nFoi só isso.');
    assert.strictEqual(json.ok, true);
    assert.deepStrictEqual(json.avisos, []);
    assert.ok(!('corpo_curto' in json) && !('corpo_min' in json.limites), 'sem mínimo na saída');
    assert.strictEqual(status, 0, 'exit 0');
  }],
  ['tamanho: LinkedIn de 1.900 chars passa, porque só o teto reprova', () => {
    const { json } = checar(post(1900));
    assert.strictEqual(json.acima_do_teto, false);
    assert.deepStrictEqual(json.falhas, []);
  }],
  ['tamanho: LinkedIn acima do teto reprova com o número e o teto', () => {
    const { status, json } = checar(post(2050));
    assert.strictEqual(json.acima_do_teto, true);
    assert.deepStrictEqual(json.falhas, ['corpo_chars 2050 passa do teto de 2000 no LinkedIn']);
    assert.strictEqual(status, 1, 'exit 1');
  }],
  ['rede: draft sem o campo é LinkedIn', () => {
    const { json } = checar('Texto curto.');
    assert.strictEqual(json.rede, 'linkedin');
    assert.strictEqual(json.limites.hook_max, 210);
  }],
  ['rede: "Rede: Instagram" no contexto troca os limites, também no meio de uma linha com ·', () => {
    assert.strictEqual(checar('Legenda curta.', undefined, 'Rede: Instagram').json.limites.hook_max, 125);
    assert.strictEqual(checar('Legenda curta.', undefined, 'Tema: x · rede: instagram · 2026-11-30').json.rede, 'instagram');
  }],
  ['rede: --rede vale para o .txt sem contexto', () => {
    const { json } = rodar('Legenda curta.\n', ['--rede', 'instagram']);
    assert.strictEqual(json.rede, 'instagram');
  }],
  ['rede: contexto e --rede diferentes, ou rede desconhecida, são erro de uso (exit 2)', () => {
    assert.strictEqual(rodar('Rede: linkedin\n---\nTexto.\n', ['--rede', 'instagram']).status, 2);
    assert.strictEqual(rodar('Rede: tiktok\n---\nTexto.\n').status, 2);
    assert.strictEqual(rodar('Texto.\n', ['--rede', 'tiktok']).status, 2);
  }],
  ['instagram: hook acima de 125 reprova, e o mesmo hook passa no LinkedIn', () => {
    const texto = [frase(150), '', frase(100)].join('\n');
    const ig = checar(texto, undefined, 'Rede: instagram').json;
    assert.deepStrictEqual(ig.falhas, ['hook com 150 chars, acima do corte de 125 no Instagram']);
    assert.strictEqual(checar(texto).json.ok, true);
  }],
  ['instagram: legenda de 2.150 chars passa e de 2.250 reprova no teto de 2.200', () => {
    assert.strictEqual(checar(post(2150), undefined, 'Rede: instagram').json.ok, true);
    assert.deepStrictEqual(checar(post(2250), undefined, 'Rede: instagram').json.falhas, ['corpo_chars 2250 passa do teto de 2200 no Instagram']);
  }],
  ['instagram: 6 hashtags reprovam, 5 passam; no LinkedIn hashtag não tem limite', () => {
    const cinco = 'Legenda curta.\n\n#embalagem #industria #cafe #qualidade #manutencao';
    assert.strictEqual(checar(cinco, undefined, 'Rede: instagram').json.ok, true);
    const seis = cinco + ' #alimentos';
    const ig = checar(seis, undefined, 'Rede: instagram').json;
    assert.strictEqual(ig.hashtags, 6);
    assert.deepStrictEqual(ig.falhas, ['6 hashtags, acima do máximo de 5 no Instagram']);
    assert.strictEqual(checar(seis).json.ok, true);
  }],
  ['instagram: link na legenda reprova com o motivo da rede', () => {
    const { json } = checar('Veja https://exemplo.com.br/x hoje.', undefined, 'Rede: instagram');
    assert.deepStrictEqual(json.falhas, ['link no corpo (https://exemplo.com.br/x) — link na legenda não é clicável: vai na bio ou no story']);
  }],
];

let falhou = 0;
for (const [nome, caso] of casos) {
  try {
    caso();
    console.log(`ok   ${nome}`);
  } catch (erro) {
    falhou += 1;
    console.log(`FAIL ${nome}\n     ${erro.message.split('\n').join('\n     ')}`);
  }
}
console.log(`\n${casos.length - falhou}/${casos.length} casos passaram`);
process.exit(falhou ? 1 : 0);
