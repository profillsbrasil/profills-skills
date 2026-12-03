#!/usr/bin/env node
// boletim.js — a conta do boletim da pautas (Node >= 22.13, sem dependência).
// Lê o índice (pelo indice.js da acompanhar) e a seleção da rodada. A unidade de exame é a conta, uma
// empresa numa rede: a página no LinkedIn ou o perfil no Instagram. As coletas dela vêm do banco derivado
// DADOS/indice.db (o banco.js do plugin), que o script atualiza de catalog/raw/<rede>/<conta>/<data>/ antes
// de ler: o que cada pasta diz é a regra do coleta.js. De cada empresa da seleção entram as contas que a
// linha dela lista; de cada conta saem o balde de cobertura, os posts novos (contra a coleta anterior da
// mesma conta) e a cadência das duas coletas (posts_por_semana do metricas.js da acompanhar). A empresa leva
// a cobertura agregada das contas e a soma dos posts novos; engajamento de redes diferentes nunca se soma.
// Só grava o banco derivado: rodar duas vezes no mesmo estado dá a mesma saída.
// Uso:     node scripts/boletim.js <DADOS> [--hoje AAAA-MM-DD]
// Exemplo: node scripts/boletim.js "$HOME/Profills/profills-agente" --hoje 2026-08-24
//          → {"acao":"boletim","rodada":{"data":"2026-08-24","faltam_coletar":[]},"empresas":[{"nome":…,"cobertura":…,"contas":[…]}],"cobertura":{...},"ok":true}
//          rodada.situacao diz o que fazer com a seleção: de_hoje, anterior_por_terminar, anterior_sem_boletim, anterior_com_boletim.
// Saída: JSON em stdout. Exit 0 = ok · 1 = Node antigo, índice, seleção ou coleta com data depois de hoje impedem o boletim (campo problemas) · 2 = erro de uso.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { STATUS_SEM_POSTS, dataValida } = require(path.join(__dirname, '..', '..', '..', 'scripts', 'coleta.js'));
const banco = require(path.join(__dirname, '..', '..', '..', 'scripts', 'banco.js'));
const { examinar: examinarIndice } = require(path.join(__dirname, '..', '..', 'acompanhar', 'scripts', 'indice.js'));

const METRICAS = path.join(__dirname, '..', '..', 'acompanhar', 'scripts', 'metricas.js');

// Cada empresa do índice cai em exatamente um balde, nesta ordem de precedência. Cada conta examinada
// cai num dos três primeiros; a empresa leva o primeiro que alguma conta dela tem.
const BALDES = ['com_novidade', 'sem_novidade', 'indisponivel', 'sem_rede', 'fora_desta_rodada'];
const NA_RODADA = BALDES.slice(0, 3);
const REDE_POR_EXTENSO = { linkedin: 'LinkedIn', instagram: 'Instagram' };
const mesmaConta = (a, b) => a.rede === b.rede && a.conta === b.conta;
const chave = (c) => `${c.rede}/${c.conta}`;

function morrer(mensagem) {
  process.stderr.write(mensagem + '\n');
  process.exit(2);
}

function hojeISO() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// O indice.js da acompanhar, carregado aqui: a mesma saída que ele imprime. Pasta refs que não é pasta, ou
// índice que nem o script consegue ler, é null.
function lerIndice(refs, hoje) {
  if (fs.existsSync(refs) && !fs.statSync(refs).isDirectory()) return null;
  try {
    return examinarIndice(refs, hoje);
  } catch (e) {
    return null;
  }
}

// Linha da seleção: - [Nome](refs/<slug>.md) — `<slug>` · id <id|—> · <setor> · <país> · linkedin `<slug>` · instagram `<handle>`,
// com só as redes a coletar nesta rodada. Linha sem nenhum campo de rede é do formato anterior.
function lerSelecao(arquivo) {
  if (!fs.existsSync(arquivo)) return null;
  const texto = fs.readFileSync(arquivo, 'utf8').replace(/^﻿/, '');
  const cabecalho = texto.match(/^#\s+Seleção ativa\s+[—–-]\s+(\d{4}-\d{2}-\d{2})\s*$/m);
  const empresas = [];
  for (const m of texto.matchAll(/^\s*-\s+\[[^\]]+\]\([^)]*\)\s+[—–-]\s+`([^`]+)`(.*)$/gm)) {
    const contas = [...m[2].matchAll(/·\s*(linkedin|instagram)\s+`([^`]+)`/g)].map((r) => ({ rede: r[1], conta: r[2].trim() }));
    empresas.push({ slug: m[1], contas });
  }
  return { data: cabecalho && dataValida(cabecalho[1]) ? cabecalho[1] : null, empresas, slugs: empresas.map((e) => e.slug) };
}

// Uma coleta da conta, como o banco a guarda: a pasta de data com o que o coleta.js leu de posts.json e
// meta.json. A coleta grava o meta.json com "concluida": false ao abrir a página e com true ao terminar.
// Pasta sem meta.json é coleta de 2026-07, de antes do meta.json, ou coleta que parou antes de começar;
// quem decide entre as duas é a data da rodada, em examinarConta. meta.json ilegível conta como
// terminado, para o erro aparecer em vez de mandar a conta de volta à coleta. `comparavel` diz se ela
// retrata a página no dia (serve de anterior).
function coletaDoBanco(dados, l) {
  const c = {
    data: l.data,
    pasta: path.join(dados, l.pasta),
    estado: !l.tem_meta ? 'sem_meta' : l.concluida === 0 ? 'interrompida' : 'concluida',
    status: l.status,
    nota: l.nota || null,
    janela_dias: l.janela_dias,
    posts: l.posts === null ? null : JSON.parse(l.posts),
    erro: l.erro,
  };
  c.comparavel = !c.erro && c.estado !== 'interrompida' && (c.status === 'ok' || STATUS_SEM_POSTS.has(c.status));
  return c;
}

// As coletas das contas que a rodada examina, da mais antiga para a mais nova, pela chave rede/conta.
// O banco é atualizado dos arquivos antes da leitura.
function lerColetas(dados, contas) {
  const db = banco.abrirAtualizado(dados);
  try {
    const q = db.prepare(`SELECT co.data, co.pasta, co.status, co.tem_meta, co.concluida, co.erro, co.nota, co.janela_dias, co.posts
      FROM coleta co JOIN conta ct ON ct.id = co.conta_id WHERE ct.rede = ? AND ct.handle = ? ORDER BY co.data`);
    return new Map(contas.map((c) => [chave(c), q.all(c.rede, c.conta).map((l) => coletaDoBanco(dados, l))]));
  } finally {
    db.close();
  }
}

function cadenciaDe(coleta) {
  if (STATUS_SEM_POSTS.has(coleta.status)) return { data: coleta.data, n_posts: 0, posts_por_semana: 0, janela_dias: coleta.janela_dias, destaque: null };
  const r = spawnSync(process.execPath, [METRICAS, coleta.pasta], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  let m = null;
  try {
    m = JSON.parse(r.stdout);
  } catch (e) {
    m = null;
  }
  return {
    data: coleta.data,
    n_posts: m ? m.n_posts ?? null : null,
    posts_por_semana: m ? m.posts_por_semana ?? null : null,
    janela_dias: m ? m.janela_dias ?? coleta.janela_dias : coleta.janela_dias,
    destaque: m && m.destaque_semana ? m.destaque_semana.post_id || m.destaque_semana.url || null : null,
  };
}

const normalizarUrl = (u) => (typeof u === 'string' && u.trim() ? u.trim().split(/[?#]/)[0].replace(/\/+$/, '') : null);
const idDe = (p) => (typeof p.post_id === 'string' && p.post_id.trim() ? p.post_id.trim() : null);

function postNovo(p, destaque) {
  const idioma = typeof p.idioma === 'string' && p.idioma.trim() ? p.idioma.trim().toLowerCase() : null;
  return {
    post_id: idDe(p),
    data: p.data || null,
    url: p.url || null,
    formato: p.formato || null,
    hook: p.hook || null,
    hook_categoria: p.hook_categoria || null,
    angulo: p.angulo || null,
    idioma,
    estrangeiro: idioma !== null && idioma !== 'pt',
    resumo_pt: p.resumo_pt || null,
    engajamento: p.engajamento ?? null,
    destaque_da_coleta: destaque !== null && (destaque === idDe(p) || destaque === p.url),
  };
}

// O mesmo post pode aparecer duas vezes na mesma coleta (rolagem do feed): vale a primeira vez.
function semRepetidos(coleta, aviso) {
  const ids = new Set();
  const urls = new Set();
  return coleta.posts.filter((p) => {
    const id = idDe(p);
    const url = normalizarUrl(p.url);
    if ((id && ids.has(id)) || (url && urls.has(url))) {
      aviso('post_repetido', `o post ${id || url} aparece mais de uma vez na coleta ${coleta.data}: conta uma vez só`);
      return false;
    }
    if (id) ids.add(id);
    if (url) urls.add(url);
    return true;
  });
}

function postsNovos(atual, anterior, aviso) {
  const ids = new Set();
  const urls = new Set();
  for (const p of anterior ? anterior.posts : []) {
    if (idDe(p)) ids.add(idDe(p));
    if (normalizarUrl(p.url)) urls.add(normalizarUrl(p.url));
  }
  return atual.posts.filter((p) => {
    const id = idDe(p);
    const url = normalizarUrl(p.url);
    if (!id && !url) aviso('post_sem_chave', `um post da coleta ${atual.data} não tem post_id nem url: entra como novo e não tem link`);
    return !(id && ids.has(id)) && !(url && urls.has(url));
  });
}

// Uma conta da seleção (empresa + rede) na rodada: a mesma regra que valia para a empresa quando só havia LinkedIn.
function examinarConta(e, { rede, conta }, rodada, coletas, hoje, avisos) {
  const aviso = (tipo, detalhe) => avisos.push({ tipo, empresa: e.nome, rede, conta, detalhe });
  const base = { rede, conta, cobertura: 'indisponivel', motivo: null, nota: null, coleta_atual: null, coleta_anterior: null, primeira_coleta: null, n_novos: 0, novos: [], cadencia: null };

  // A regra da acompanhar: coletada nesta rodada é a conta com meta.json com "concluida": true numa pasta
  // com data entre a do cabeçalho e hoje. Pasta da rodada sem meta.json, ou com "concluida": false, é coleta
  // interrompida e a coleta a refaz.
  const daConta = coletas.filter((c) => c.data <= hoje);
  const daRodada = daConta.filter((c) => c.data >= rodada.data);
  const completas = daRodada.filter((c) => c.estado === 'concluida');
  const atual = completas[completas.length - 1];
  if (!atual) {
    const anteriores = daConta.filter((c) => c.data < rodada.data);
    let nota = anteriores.length ? `última coleta em ${anteriores[anteriores.length - 1].data}, antes desta rodada` : 'nunca coletada';
    const parou = daRodada[daRodada.length - 1];
    if (parou) {
      nota = parou.estado === 'sem_meta'
        ? `coleta interrompida em ${parou.data}: a pasta não tem meta.json`
        : `coleta interrompida em ${parou.data}: o meta.json não traz "concluida": true`;
    }
    return { ...base, motivo: 'nao_coletada_nesta_rodada', nota };
  }
  if (atual.erro) return { ...base, motivo: 'coleta_com_erro', nota: atual.erro, coleta_atual: { data: atual.data } };
  if (atual.status !== 'ok' && !STATUS_SEM_POSTS.has(atual.status)) {
    return { ...base, motivo: atual.status, nota: atual.nota, coleta_atual: { data: atual.data, status: atual.status } };
  }

  atual.posts = semRepetidos(atual, aviso);
  // Coleta interrompida não serve de base de comparação: posts parciais. Dentro da rodada, sem meta.json também é
  // interrompida; antes dela, pasta sem meta.json é a coleta de 2026-07, que vale.
  const candidatas = daConta.filter((c) => c.data < atual.data && (c.data < rodada.data || completas.includes(c)));
  const anterior = candidatas.findLast((c) => c.comparavel) || null;
  const cadAtual = cadenciaDe(atual);
  const cadAnterior = anterior ? cadenciaDe(anterior) : null;
  const novos = postsNovos(atual, anterior, aviso)
    .map((p) => postNovo(p, cadAtual.destaque))
    .sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  for (const p of novos) {
    if (p.estrangeiro && !p.resumo_pt) aviso('resumo_pt_ausente', `post de ${p.data} em ${p.idioma} sem resumo_pt: leia o texto em ${atual.pasta}/posts.json`);
  }

  let cadencia = null;
  if (cadAnterior) {
    const numeros = typeof cadAtual.posts_por_semana === 'number' && typeof cadAnterior.posts_por_semana === 'number';
    cadencia = {
      anterior: { data: cadAnterior.data, posts_por_semana: cadAnterior.posts_por_semana, n_posts: cadAnterior.n_posts },
      atual: { data: cadAtual.data, posts_por_semana: cadAtual.posts_por_semana, n_posts: cadAtual.n_posts },
      diferenca: numeros ? Math.round((cadAtual.posts_por_semana - cadAnterior.posts_por_semana) * 100) / 100 : null,
      mesma_janela: cadAtual.janela_dias === cadAnterior.janela_dias,
    };
    if (!cadencia.mesma_janela) aviso('janelas_diferentes', `a coleta ${cadAnterior.data} usou janela de ${cadAnterior.janela_dias} dias e a ${cadAtual.data} de ${cadAtual.janela_dias}: a cadência não se compara`);
  }

  return {
    ...base,
    cobertura: novos.length ? 'com_novidade' : 'sem_novidade',
    motivo: atual.status === 'ok' ? null : atual.status,
    nota: atual.nota,
    coleta_atual: { data: atual.data, status: atual.status, pasta: atual.pasta, n_posts: atual.posts.length },
    coleta_anterior: anterior ? { data: anterior.data, status: anterior.status, n_posts: anterior.posts.length } : null,
    primeira_coleta: !anterior,
    n_novos: novos.length,
    novos,
    cadencia,
  };
}

// As contas de uma empresa que esta rodada examina: as da linha dela na seleção que o índice também tem,
// na ordem do índice.
const contasDaRodada = (e, linha) => (linha ? e.contas.filter((c) => linha.contas.some((s) => mesmaConta(s, c))) : []);

function examinarEmpresa(e, linha, rodada, coletas, hoje, avisos) {
  const base = { nome: e.nome, slug: e.slug, prioridade: e.prioridade || 'a definir' };
  if (!e.contas.length) return { ...base, cobertura: 'sem_rede', n_novos: 0, contas: [] };
  const daRodada = contasDaRodada(e, linha);
  if (!daRodada.length) {
    return { ...base, cobertura: 'fora_desta_rodada', n_novos: 0, contas: e.contas.map((c) => ({ rede: c.rede, conta: c.conta, ultimo_catalogo: c.catalogo || null })) };
  }
  const contas = daRodada.map((c) => examinarConta(e, c, rodada, coletas.get(chave(c)), hoje, avisos));
  const cobertura = NA_RODADA.find((b) => contas.some((c) => c.cobertura === b));
  return { ...base, cobertura, n_novos: contas.reduce((s, c) => s + c.n_novos, 0), contas };
}

// Boletins gravados desde o dia da rodada até hoje: um deles é o boletim desta rodada.
function boletinsEntre(dados, de, ate) {
  const pasta = path.join(dados, 'boletins');
  if (!fs.existsSync(pasta)) return [];
  return fs
    .readdirSync(pasta)
    .map((n) => n.replace(/\.md$/, ''))
    .filter((d) => dataValida(d) && d >= de && d <= ate)
    .sort()
    .map((d) => path.join('boletins', `${d}.md`));
}

function principal(argv) {
  const args = argv.slice(2);
  let dados = null;
  let hoje = hojeISO();
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--hoje') {
      hoje = args[++i];
      if (!hoje || !dataValida(hoje)) morrer('Uso: --hoje precisa de uma data AAAA-MM-DD.');
    } else if (args[i].startsWith('--')) morrer(`Opção desconhecida: ${args[i]}. Uso: node scripts/boletim.js <DADOS> [--hoje AAAA-MM-DD]`);
    else if (dados) morrer('Passe uma pasta de dados só. Uso: node scripts/boletim.js <DADOS> [--hoje AAAA-MM-DD]');
    else dados = path.resolve(args[i]);
  }
  if (!dados) morrer('Uso: node scripts/boletim.js <DADOS> [--hoje AAAA-MM-DD]');
  if (!fs.existsSync(dados) || !fs.statSync(dados).isDirectory()) morrer(`A pasta de dados ${dados} não existe.`);

  const saida = {
    acao: 'boletim',
    dados,
    hoje,
    arquivo_boletim: path.join('boletins', `${hoje}.md`),
    boletim_do_dia_existe: fs.existsSync(path.join(dados, 'boletins', `${hoje}.md`)),
    voz_existe: fs.existsSync(path.join(dados, 'voz.md')),
    rodada: null,
    empresas: [],
    cobertura: Object.fromEntries(BALDES.map((b) => [b, []])),
    totais: { empresas: 0, posts_novos: 0 },
    avisos: [],
    problemas: [],
    ok: false,
  };
  const terminar = () => {
    saida.ok = saida.problemas.length === 0;
    process.stdout.write(JSON.stringify(saida, null, 2) + '\n');
    process.exitCode = saida.ok ? 0 : 1;
  };
  if (!banco.nodeSuportado(process.versions.node)) {
    saida.problemas.push({ tipo: 'node_antigo', versao: process.versions.node, minimo: '22.13.0', detalhe: `o Node ${process.versions.node} não tem o SQLite de que o banco das coletas precisa; o boletim pede o Node 22.13 ou mais novo: a preparar conduz a atualização` });
    return terminar();
  }

  const indice = lerIndice(path.join(dados, 'refs'), hoje);
  if (!indice) {
    saida.problemas.push({ tipo: 'indice_ilegivel', detalhe: 'o indice.js da acompanhar não respondeu JSON' });
    return terminar();
  }
  if (!indice.indice_existe || indice.n_empresas === 0) {
    saida.problemas.push({ tipo: 'indice_ausente', detalhe: 'a lista de empresas não existe ou está vazia: a acompanhar cria a lista' });
    return terminar();
  }
  if (!indice.ok) {
    saida.problemas.push({ tipo: 'indice_com_problemas', detalhe: 'o indice.js reprovou o INDEX.md: a acompanhar corrige antes', problemas_indice: indice.problemas });
    return terminar();
  }

  const selecao = lerSelecao(path.join(dados, 'selection.md'));
  if (!selecao || selecao.empresas.length === 0) {
    saida.problemas.push({ tipo: 'selecao_ausente', detalhe: 'selection.md não existe ou não tem empresa: a acompanhar monta a rodada' });
    return terminar();
  }
  const semRedes = selecao.empresas.filter((s) => s.contas.length === 0).map((s) => s.slug);
  if (semRedes.length) {
    saida.problemas.push({ tipo: 'selecao_sem_redes', slugs: semRedes, detalhe: `a seleção é do formato anterior, sem dizer as redes a coletar (${semRedes.map((s) => `\`${s}\``).join(', ')}): a acompanhar remonta a rodada` });
    return terminar();
  }
  if (!selecao.data) {
    saida.problemas.push({ tipo: 'selecao_sem_data', detalhe: 'o cabeçalho do selection.md não traz "# Seleção ativa — AAAA-MM-DD": a acompanhar reescreve a seleção' });
    return terminar();
  }
  if (selecao.data > hoje) {
    saida.problemas.push({ tipo: 'selecao_no_futuro', detalhe: `o cabeçalho do selection.md traz ${selecao.data}, depois de hoje (${hoje}): o relógio da máquina ou uma edição à mão; a acompanhar remonta a rodada com a data de hoje` });
    return terminar();
  }
  const linhaDe = (slug) => selecao.empresas.find((s) => s.slug === slug) || null;
  const porSlug = new Map(indice.empresas.map((e) => [e.slug, e]));
  for (const s of selecao.empresas) {
    const e = porSlug.get(s.slug);
    if (!e) {
      saida.avisos.push({ tipo: 'selecao_fora_do_indice', detalhe: `\`${s.slug}\` está na seleção e não está no índice: fica fora do boletim` });
      continue;
    }
    for (const c of s.contas.filter((c) => !e.contas.some((x) => mesmaConta(x, c)))) {
      saida.avisos.push({ tipo: 'conta_fora_do_indice', empresa: e.nome, rede: c.rede, conta: c.conta, detalhe: `a seleção pede o ${REDE_POR_EXTENSO[c.rede]} \`${c.conta}\` de ${e.nome}, e a lista não traz essa conta para a empresa: ela fica fora do boletim` });
    }
  }

  const coletas = lerColetas(dados, indice.empresas.flatMap((e) => contasDaRodada(e, linhaDe(e.slug))));
  // Pasta com data depois de hoje fica fora da conta, mas a coleta a contaria como coletada: sem esta
  // parada, a conta iria para a coleta, que a daria por feita, e o boletim a mostraria faltando de novo.
  for (const e of indice.empresas) {
    for (const c of contasDaRodada(e, linhaDe(e.slug))) {
      for (const { data } of coletas.get(chave(c)).filter((x) => x.data > hoje)) {
        saida.problemas.push({ tipo: 'coleta_no_futuro', empresa: e.nome, rede: c.rede, conta: c.conta, data, detalhe: `a coleta de ${e.nome} no ${REDE_POR_EXTENSO[c.rede]} está numa pasta de ${data}, depois de hoje (${hoje}): o relógio ou o fuso do computador estava adiantado quando ela foi gravada` });
      }
    }
  }
  if (saida.problemas.length) return terminar();

  for (const e of indice.empresas) {
    const r = examinarEmpresa(e, linhaDe(e.slug), selecao, coletas, hoje, saida.avisos);
    saida.empresas.push(r);
    saida.cobertura[r.cobertura].push({
      nome: r.nome,
      slug: r.slug,
      contas: r.contas.map((c) => ({ rede: c.rede, conta: c.conta, cobertura: c.cobertura || r.cobertura, motivo: c.motivo || null, nota: c.nota || null })),
    });
  }
  const daRodada = saida.empresas.filter((e) => NA_RODADA.includes(e.cobertura));
  const contas = daRodada.flatMap((e) => e.contas.map((c) => ({ nome: e.nome, slug: e.slug, ...c })));
  const faltam = contas.filter((c) => c.motivo === 'nao_coletada_nesta_rodada');
  const boletimDaRodada = boletinsEntre(dados, selecao.data, hoje).pop() || null;
  let situacao = 'de_hoje';
  if (selecao.data < hoje) situacao = faltam.length ? 'anterior_por_terminar' : boletimDaRodada ? 'anterior_com_boletim' : 'anterior_sem_boletim';
  saida.rodada = {
    data: selecao.data,
    situacao,
    n_empresas: daRodada.length,
    n_contas: contas.length,
    coletadas: contas.filter((c) => c.motivo !== 'nao_coletada_nesta_rodada').map((c) => ({ nome: c.nome, rede: c.rede })),
    faltam_coletar: faltam.map((c) => ({ nome: c.nome, slug: c.slug, rede: c.rede, conta: c.conta, nota: c.nota })),
    boletim_da_rodada_existe: boletimDaRodada !== null,
    boletim_da_rodada: boletimDaRodada,
  };
  saida.totais = { empresas: saida.empresas.length, posts_novos: saida.empresas.reduce((s, e) => s + e.n_novos, 0) };
  return terminar();
}

if (require.main === module) principal(process.argv);
