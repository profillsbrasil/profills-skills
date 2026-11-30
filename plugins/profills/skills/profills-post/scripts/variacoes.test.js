#!/usr/bin/env node
// variacoes.test.js — casos do variacoes.js, rodados pelo terminal como a skill roda.
// Uso: node plugins/profills/skills/profills-post/scripts/variacoes.test.js   (Node >= 18, sem dependência)
// Cada caso grava um variacoes.json numa pasta temporária, roda o script como processo e confere a
// página e o registro que ele gravou ao lado.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { REDES } = require('./checar-formato.js');

const SCRIPT = path.join(__dirname, 'variacoes.js');

const AUTOR = { nome: 'Fábrica Modelo Máquinas', iniciais: 'FM', descricao: 'Máquinas de embalagem para alimentos' };

// Um parágrafo de n caracteres, palavras de 6 letras separadas por espaço, sem quebra de linha.
const corrido = (n) => 'palavr '.repeat(Math.ceil(n / 7)).slice(0, n - 1).trim().padEnd(n - 1, 'x') + '.';

function exemplo() {
  return {
    tema: 'Troca de formato que para a linha de embalagem',
    autor: AUTOR,
    redes: [
      {
        rede: 'linkedin',
        variacoes: [
          { letra: 'A', angulo: 'dado', hook_tipo: 'proof-first', cta: 'pergunta', porque: 'o número assusta',
            texto: corrido(400) + '\n\nQuanto tempo leva a troca aí?' },
          { letra: 'B', angulo: 'contrarian', hook_tipo: 'bold-claim', cta: 'posicionamento', porque: 'puxa debate',
            texto: 'Máquina mais rápida não resolve.\nO gargalo é a troca.\nE a troca é processo.\nQuarta linha que fica atrás do mais.\n\nConcorda?' },
          { letra: 'C', angulo: 'historia-cliente', hook_tipo: 'relatability', cta: 'pergunta', porque: 'cena que gera identificação',
            texto: 'Sexta, 22h, linha parada. Era o pó do café na solda.\n\nQual defeito já enganou você?' },
        ],
      },
      {
        rede: 'instagram',
        autor: { nome: 'fabricamodelo.maquinas', iniciais: 'FM' },
        variacoes: [
          { letra: 'D', angulo: 'insider', hook_tipo: 'curiosity-gap', cta: 'salvamento', porque: 'lista se salva',
            texto: corrido(300) + '\n\nSalva para a reunião.\n\n#embalagem #industria #manutencao',
            midia: { tipo: 'carrossel', descricao: 'Carrossel 4:5 com um número grande por slide',
              slides: [{ titulo: '5 sinais', texto: 'Nenhum aparece no relatório.' }, { titulo: '1. Troca longa', texto: 'Passa de 30 minutos.' }] } },
          { letra: 'E', angulo: 'dado', hook_tipo: 'question', cta: 'pergunta', porque: 'imagem única para quem rola rápido',
            texto: 'Quanto custa a troca?\nDuas linhas aparecem.\nA terceira fica atrás do mais.\n\nResponde aqui.',
            midia: { tipo: 'imagem', descricao: 'Foto do operador com cronômetro' } },
          { letra: 'F', angulo: 'historia-cliente', hook_tipo: 'first-person-confession', cta: 'compartilhamento', porque: 'confissão direta',
            texto: 'Eu culpei a máquina. Era o processo. [2] segundos resolveram.',
            midia: { tipo: 'imagem', descricao: 'Foto da linha de café' } },
        ],
      },
    ],
  };
}

function gerar(dados) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'variacoes-test-'));
  const entrada = path.join(pasta, 'variacoes.json');
  fs.writeFileSync(entrada, JSON.stringify(dados, null, 2));
  const r = spawnSync(process.execPath, [SCRIPT, entrada], { encoding: 'utf8' });
  const ler = (nome) => (fs.existsSync(path.join(pasta, nome)) ? fs.readFileSync(path.join(pasta, nome), 'utf8') : null);
  let json = null;
  try {
    json = JSON.parse(r.stdout);
  } catch (e) {
    json = null;
  }
  return { status: r.status, stderr: r.stderr, json, html: ler('variacoes.html'), md: ler('variacoes.md') };
}

const desfazerHtml = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

// O que o card da letra mostra antes do "…mais"; null quando o texto aparece inteiro.
function visivel(html, letra) {
  const card = html.split(`id="v-${letra}"`)[1].split('</article>')[0];
  const m = card.match(/<span class="visivel">([\s\S]*?)<\/span> <button type="button" class="mais"/);
  return m ? desfazerHtml(m[1]) : null;
}

const casos = [
  ['gera a página e o registro ao lado do JSON, com uma seção por rede', () => {
    const r = gerar(exemplo());
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(r.json.ok && r.html && r.md, 'html e md gravados');
    assert.ok(r.html.includes('<section class="rede" aria-labelledby="t-linkedin">'));
    assert.ok(r.html.includes('<section class="rede" aria-labelledby="t-instagram">'));
    assert.strictEqual((r.html.match(/<table class="tab">/g) || []).length, 2, 'uma tabela por rede, ao lado dos cards');
    assert.strictEqual((r.html.match(/data-copiar="/g) || []).length, 6, 'Copiar em cada card');
  }],
  ['Copiar copia o texto final de cada variação, inteiro e igual ao do JSON', () => {
    const dados = exemplo();
    const r = gerar(dados);
    const textos = JSON.parse(r.html.match(/<script type="application\/json" id="textos">([\s\S]*?)<\/script>/)[1]);
    for (const bloco of dados.redes) {
      for (const v of bloco.variacoes) {
        assert.strictEqual(textos[v.letra].texto, v.texto.trim(), `texto da ${v.letra}`);
        assert.strictEqual(textos[v.letra].rede, REDES[bloco.rede].rotulo);
      }
    }
  }],
  ['corte: parágrafo corrido corta em palavra inteira até o limite de cada rede', () => {
    const r = gerar(exemplo());
    const a = visivel(r.html, 'A');
    assert.ok(a.length <= REDES.linkedin.hook_max && a.length > REDES.linkedin.hook_max - 8, `LinkedIn mostra ${a.length}`);
    assert.ok(exemplo().redes[0].variacoes[0].texto.startsWith(a + ' '), 'o corte cai num espaço');
    const d = visivel(r.html, 'D');
    assert.ok(d.length <= REDES.instagram.hook_max && d.length > REDES.instagram.hook_max - 8, `Instagram mostra ${d.length}`);
  }],
  ['corte: texto de linhas curtas corta na 3ª linha no LinkedIn e na 2ª no Instagram', () => {
    const r = gerar(exemplo());
    assert.strictEqual(visivel(r.html, 'B'), 'Máquina mais rápida não resolve.\nO gargalo é a troca.\nE a troca é processo.');
    assert.strictEqual(visivel(r.html, 'E'), 'Quanto custa a troca?\nDuas linhas aparecem.');
  }],
  ['corte: post curto aparece inteiro, sem "…mais", sem aviso de tamanho', () => {
    const r = gerar(exemplo());
    assert.strictEqual(visivel(r.html, 'C'), null);
    assert.strictEqual(visivel(r.html, 'F'), null);
    assert.ok(!/curto|faixa|engordar/i.test(desfazerHtml(r.html.split('<main>')[1])), 'nada de mínimo na página');
  }],
  ['corte: não parte um [campo] ao meio', () => {
    const dados = exemplo();
    const texto = corrido(195) + ' [número a confirmar] e o resto do texto que fica atrás.';
    dados.redes[0].variacoes[0].texto = texto;
    const a = visivel(gerar(dados).html, 'A');
    assert.ok(!a.includes('['), `visível: ${a.slice(-30)}`);
  }],
  ['tabela e chips mostram as contagens contra os limites da rede', () => {
    const r = gerar(exemplo());
    assert.ok(r.html.includes('3 de 5 hashtags'), 'hashtags do Instagram');
    assert.ok(r.html.includes(`teto ${REDES.instagram.corpo_teto.toLocaleString('pt-BR')}`));
    assert.ok(r.html.includes('carrossel de 2'));
    const resumo = r.json.redes[1].variacoes.find((v) => v.letra === 'F');
    assert.strictEqual(resumo.campos, 1);
  }],
  ['registro: uma seção por variação com rede, ângulo, hook e família, e a escolhida marcada', () => {
    const dados = exemplo();
    dados.redes[1].escolhida = 'E';
    const r = gerar(dados);
    assert.ok(r.md.includes('## A · linkedin · dado · hook proof-first · família direto ao leitor\n'));
    assert.ok(r.md.includes('## E · instagram · dado · hook question · família direto ao leitor · escolhida\n'));
    assert.ok(r.md.includes('Slide 2: 1. Troca longa / Passa de 30 minutos.'));
    assert.ok(r.md.includes(dados.redes[0].variacoes[1].texto));
    assert.ok(r.html.includes('Você escolheu a E'));
  }],
  ['uma rede só também gera', () => {
    const dados = exemplo();
    dados.redes = [dados.redes[1]];
    dados.redes[0].autor = undefined;
    const r = gerar(dados);
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(!r.html.includes('t-linkedin'));
  }],
  ['entrada inválida: exit 2 com a lista de erros, sem gravar página', () => {
    const dados = exemplo();
    dados.redes[1].variacoes[0].letra = 'A';
    delete dados.redes[1].variacoes[1].midia;
    dados.redes[0].variacoes[2].hook_tipo = 'clickbait';
    dados.redes[1].variacoes[0].midia.slides = dados.redes[1].variacoes[0].midia.slides.slice(0, 1);
    const r = gerar(dados);
    assert.strictEqual(r.status, 2);
    assert.strictEqual(r.html, null);
    for (const trecho of ['letra A repetida', 'midia faltando', 'hook_tipo "clickbait"', 'carrossel tem de 2 a 20']) {
      assert.ok(r.stderr.includes(trecho), `stderr cita ${trecho}: ${r.stderr}`);
    }
  }],
  ['entrada inválida: reel no LinkedIn e escolhida que não existe', () => {
    const dados = exemplo();
    dados.redes[0].variacoes[0].midia = { tipo: 'reel', descricao: 'vídeo' };
    dados.redes[0].escolhida = 'Z';
    const r = gerar(dados);
    assert.strictEqual(r.status, 2);
    assert.ok(r.stderr.includes('"reel" não existe no LinkedIn') && r.stderr.includes('escolhida "Z"'), r.stderr);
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
