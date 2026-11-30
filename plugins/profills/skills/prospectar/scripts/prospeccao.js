// prospeccao.js: o que o rodada.js e o relatorio.js leem igual (Node >= 18, sem dependência). Não é script de
// linha de comando: é a forma dos links de perfil, a leitura de prospeccao/fontes.md e de prospeccao/suprimidos.md
// e os limites da rodada.

const fs = require('fs');
const path = require('path');

// Uma rodada lê poucos posts e abre poucos perfis. Cada post e cada perfil é uma página, e a soma entra no
// limite de páginas por sessão da coleta (LIMITE_PAGINAS_POR_RODADA do indice.js da acompanhar).
const POSTS_POR_RODADA = 10;
const PERFIS_POR_RODADA = 5;
// Relatório de rodada com mais dias que isto é oferecido para apagar ao abrir a rodada seguinte.
const RETENCAO_DIAS = 90;

const REDES = ['linkedin', 'instagram'];

// O link de um perfil na forma única que o relatório e a supressão comparam: https, www, barra no fim, sem
// query, minúsculo. LinkedIn: /in/<slug>/ (pessoa) ou /company/<slug>/ (página). Instagram: /<handle>/.
function normalizarPerfil(link) {
  const t = String(link || '').trim();
  let m = t.match(/^(?:https?:\/\/)?(?:[a-z]{2,3}\.|www\.)?linkedin\.com\/(in|company)\/([^/?#\s]+)\/?(?:[?#].*)?$/i);
  if (m) return { rede: 'linkedin', link: `https://www.linkedin.com/${m[1].toLowerCase()}/${m[2].toLowerCase()}/` };
  m = t.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._]+)\/?(?:[?#].*)?$/i);
  if (m && !['p', 'reel', 'reels', 'explore', 'stories', 'accounts'].includes(m[1].toLowerCase())) {
    return { rede: 'instagram', link: `https://www.instagram.com/${m[1].toLowerCase()}/` };
  }
  return null;
}

const lerTexto = (caminho) => fs.readFileSync(caminho, 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');
const itens = (texto) => texto.split('\n').map((l, i) => ({ linha: i + 1, texto: l.trim() })).filter((l) => /^[-*] /.test(l.texto));

// DADOS/prospeccao/suprimidos.md: um link de perfil por item de lista, e nada mais.
function lerSuprimidos(arquivo) {
  if (!fs.existsSync(arquivo)) return { arquivo, existe: false, links: [], problemas: [] };
  const links = [];
  const problemas = [];
  for (const { linha, texto } of itens(lerTexto(arquivo))) {
    const p = normalizarPerfil(texto.slice(2).trim());
    if (p) links.push(p.link);
    else problemas.push({ tipo: 'suprimido_ilegivel', linha, detalhe: `a linha ${linha} do suprimidos.md não é um link de perfil do LinkedIn ou do Instagram: corrija ou apague` });
  }
  return { arquivo, existe: true, links: [...new Set(links)], problemas };
}

// DADOS/prospeccao/fontes.md: as contas do comercial, cujos posts são os "próprios", e o nome da empresa dele.
//   - linkedin pessoal: https://www.linkedin.com/in/<slug>/
//   - linkedin empresa: https://www.linkedin.com/company/<slug>/
//   - instagram pessoal: https://www.instagram.com/<handle>/
//   - instagram empresa: https://www.instagram.com/<handle>/
//   - empresa: Nome da empresa, outro nome
function lerFontes(arquivo) {
  if (!fs.existsSync(arquivo)) return { arquivo, existe: false, contas: [], empresa: [], problemas: [] };
  const contas = [];
  const empresa = [];
  const problemas = [];
  for (const { linha, texto } of itens(lerTexto(arquivo))) {
    const m = texto.slice(2).match(/^(linkedin|instagram) (pessoal|empresa):\s*(\S+)\s*$/i);
    const e = texto.slice(2).match(/^empresa:\s*(.+)$/i);
    if (e) {
      empresa.push(...e[1].split(',').map((n) => n.trim()).filter(Boolean));
      continue;
    }
    const p = m && normalizarPerfil(m[3]);
    if (!p || p.rede !== m[1].toLowerCase()) {
      problemas.push({ tipo: 'fonte_ilegivel', linha, detalhe: `a linha ${linha} do fontes.md não segue "- <linkedin|instagram> <pessoal|empresa>: <link do perfil>" nem "- empresa: <nome>"` });
      continue;
    }
    if (p.rede === 'linkedin' && (m[2].toLowerCase() === 'empresa') !== p.link.includes('/company/')) {
      problemas.push({ tipo: 'fonte_ilegivel', linha, detalhe: `a linha ${linha} do fontes.md diz ${m[2]}, mas o link é de ${p.link.includes('/company/') ? 'página de empresa' : 'perfil pessoal'}` });
      continue;
    }
    contas.push({ rede: p.rede, tipo: m[2].toLowerCase(), link: p.link });
  }
  return { arquivo, existe: true, contas, empresa: [...new Set(empresa)], problemas };
}

const pastaDaProspeccao = (dados) => path.join(dados, 'prospeccao');

module.exports = { POSTS_POR_RODADA, PERFIS_POR_RODADA, RETENCAO_DIAS, REDES, normalizarPerfil, lerSuprimidos, lerFontes, pastaDaProspeccao };
