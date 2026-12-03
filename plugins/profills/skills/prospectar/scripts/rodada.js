#!/usr/bin/env node
// rodada.js — o que a prospectar precisa saber antes de abrir uma página (Node >= 22.13, sem dependência).
// Lê DADOS/prospeccao/fontes.md (as contas do comercial) e suprimidos.md (quem não aparece mais), escolhe nos
// posts já coletados dos concorrentes os de mais comentários (pelo banco derivado DADOS/indice.db, que o
// banco.js do plugin atualiza antes), diz quantas páginas a rodada ainda pode abrir hoje e lista os relatórios
// com mais de RETENCAO_DIAS dias. Não navega, não apaga nada e só grava o banco derivado.
// Uso:     node scripts/rodada.js <DADOS> [--dias 30] [--hoje AAAA-MM-DD]
// Exemplo: node scripts/rodada.js "$HOME/Profills/profills-agente"
//          → {"fontes":{...},"suprimidos":{...},"concorrentes":[{"empresa":"Alfa Envase","rede":"linkedin","url":…,"comentarios":14}],"limites":{...},"antigos":[],"ok":true}
// Saída: JSON em stdout. Exit 0 = ok · 1 = Node antigo, fontes.md ou suprimidos.md com linha ilegível (campo
// problemas) · 2 = erro de uso.

const fs = require('fs');
const path = require('path');
const banco = require(path.join(__dirname, '..', '..', '..', 'scripts', 'banco.js'));
const { PAGINAS_POR_CONTA, LIMITE_PAGINAS_POR_RODADA } = require(path.join(__dirname, '..', '..', 'acompanhar', 'scripts', 'indice.js'));
const { POSTS_POR_RODADA, PERFIS_POR_RODADA, RETENCAO_DIAS, REDES, normalizarPerfil, lerSuprimidos, lerFontes, pastaDaProspeccao } = require('./prospeccao.js');

const USO = 'Uso: node scripts/rodada.js <DADOS> [--dias 30] [--hoje AAAA-MM-DD]';

function morrer(mensagem) {
  process.stderr.write(mensagem + '\n');
  process.exit(2);
}

const dataValida = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const somaDias = (data, n) => new Date(Date.parse(data + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
function hojeISO() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// As páginas que a coleta já abriu hoje (uma pasta de hoje por conta), que a prospecção soma no mesmo limite.
function paginasDaColetaDeHoje(dados, hoje) {
  let paginas = 0;
  for (const rede of REDES) {
    const raiz = path.join(dados, 'catalog', 'raw', rede);
    if (!fs.existsSync(raiz)) continue;
    for (const conta of fs.readdirSync(raiz)) if (fs.existsSync(path.join(raiz, conta, hoje))) paginas += PAGINAS_POR_CONTA[rede];
  }
  return paginas;
}

// Os posts dos concorrentes com comentário, da coleta mais recente de cada post dentro da janela, mais
// comentados primeiro. Conta que é do próprio comercial (fontes.md) não é concorrente.
function concorrentes(dados, desde, hoje, proprias) {
  const db = banco.abrirAtualizado(dados);
  try {
    const linhas = db.prepare(`
      SELECT e.nome AS empresa, e.slug AS slug, c.rede AS rede, c.handle AS conta, p.url AS url, p.data AS dia,
             m.comentarios AS comentarios, co.data AS coleta
      FROM metrica m
      JOIN coleta co ON co.id = m.coleta_id
      JOIN post p ON p.id = m.post_id
      JOIN conta c ON c.id = p.conta_id
      LEFT JOIN empresa e ON e.id = c.empresa_id
      WHERE co.data BETWEEN ? AND ? AND co.concluida IS NOT 0 AND m.comentarios > 0 AND p.url IS NOT NULL
        AND co.data = (SELECT MAX(c2.data) FROM metrica m2 JOIN coleta c2 ON c2.id = m2.coleta_id
                       WHERE m2.post_id = p.id AND c2.concluida IS NOT 0)
      ORDER BY m.comentarios DESC, p.data DESC, p.url`).all(desde, hoje);
    return linhas
      .map((l) => ({ ...l, empresa: l.empresa || l.conta }))
      .filter((l) => !proprias.has(l.rede === 'linkedin' ? `https://www.linkedin.com/company/${l.conta.toLowerCase()}/` : `https://www.instagram.com/${l.conta.toLowerCase()}/`));
  } finally {
    db.close();
  }
}

// As pastas de rodada (<AAAA-MM-DD>-<nome>) com mais de RETENCAO_DIAS dias.
function antigos(dados, hoje) {
  const pasta = pastaDaProspeccao(dados);
  if (!fs.existsSync(pasta)) return [];
  const limite = somaDias(hoje, -RETENCAO_DIAS);
  return fs.readdirSync(pasta)
    .filter((n) => /^\d{4}-\d{2}-\d{2}-/.test(n) && fs.statSync(path.join(pasta, n)).isDirectory())
    .filter((n) => dataValida(n.slice(0, 10)) && n.slice(0, 10) < limite)
    .sort()
    .map((n) => ({ pasta: path.join(pasta, n), data: n.slice(0, 10) }));
}

function principal(argv) {
  const args = argv.slice(2);
  let dados = null;
  let dias = 30;
  let hoje = hojeISO();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--dias') {
      dias = Number(args[++i]);
      if (!Number.isInteger(dias) || dias < 1) morrer(`--dias precisa de um número inteiro maior que zero. ${USO}`);
    } else if (a === '--hoje') {
      hoje = args[++i];
      if (!hoje || !dataValida(hoje)) morrer(`--hoje precisa de uma data AAAA-MM-DD. ${USO}`);
    } else if (a.startsWith('--')) morrer(`Opção desconhecida: ${a}. ${USO}`);
    else if (dados === null) dados = a;
    else morrer(`Argumento sobrando: ${a}. ${USO}`);
  }
  if (!dados) morrer(USO);
  dados = path.resolve(dados);
  if (!fs.existsSync(dados) || !fs.statSync(dados).isDirectory()) morrer(`A pasta de dados ${dados} não existe.`);

  const pasta = pastaDaProspeccao(dados);
  const fontes = lerFontes(path.join(pasta, 'fontes.md'));
  const suprimidos = lerSuprimidos(path.join(pasta, 'suprimidos.md'));
  const problemas = [...fontes.problemas, ...suprimidos.problemas];
  const usadas = paginasDaColetaDeHoje(dados, hoje);
  const livres = Math.max(0, LIMITE_PAGINAS_POR_RODADA - usadas);
  const saida = {
    dados,
    hoje,
    fontes: { arquivo: fontes.arquivo, existe: fontes.existe, contas: fontes.contas, empresa: fontes.empresa },
    suprimidos: { arquivo: suprimidos.arquivo, existe: suprimidos.existe, links: suprimidos.links },
    janela: { desde: somaDias(hoje, -dias), ate: hoje },
    concorrentes: [],
    limites: {
      posts: Math.min(POSTS_POR_RODADA, livres),
      perfis: PERFIS_POR_RODADA,
      paginas_livres_hoje: livres,
      paginas_da_coleta_hoje: usadas,
      limite_paginas: LIMITE_PAGINAS_POR_RODADA,
    },
    antigos: antigos(dados, hoje),
    problemas,
  };
  const fim = () => {
    saida.ok = saida.problemas.length === 0;
    process.stdout.write(JSON.stringify(saida, null, 2) + '\n');
    process.exitCode = saida.ok ? 0 : 1;
  };
  if (!banco.nodeSuportado(process.versions.node)) {
    saida.problemas.push({ tipo: 'node_antigo', versao: process.versions.node, minimo: '22.13.0', detalhe: `o Node ${process.versions.node} não tem o SQLite do banco das coletas; a preparar conduz a atualização` });
    return fim();
  }
  const proprias = new Set(fontes.contas.map((c) => normalizarPerfil(c.link).link));
  saida.concorrentes = concorrentes(dados, saida.janela.desde, hoje, proprias).slice(0, POSTS_POR_RODADA);
  return fim();
}

principal(process.argv);
