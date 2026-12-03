#!/usr/bin/env node
// mover-pasta.js — leva a pasta de dados do lugar antigo, ~/Profills LinkedIn/, para o novo,
// ~/Profills/profills-agente/ (Node >= 18, sem dependência). Vale fora de um repo com linkedin-data/ na raiz.
// Sem --aplicar só diz o que achou. Com --aplicar, e só quando existe a antiga e não existe a nova, cria
// ~/Profills e renomeia a antiga para a nova. Renomear dentro da pasta pessoal é uma operação só: a pasta
// fica inteira num dos dois lugares, nunca pela metade, e rodar de novo depois de uma falha termina o
// movimento. Nunca sobrescreve e nunca junta duas pastas.
// Não move quando o diretório atual está dentro da pasta antiga: o assistente aberto nela a prende no
// Windows, e no Linux e no Mac a conversa perderia o diretório.
// Uso:     node scripts/mover-pasta.js [--home <pasta pessoal>] [--aplicar]
// Exemplo: node scripts/mover-pasta.js --aplicar
//          → {"antiga":"/home/ana/Profills LinkedIn","nova":"/home/ana/Profills/profills-agente","situacao":"movida",...}
// Saída: JSON em stdout. situacao ∈ nenhuma | no_lugar | as_duas | a_mover | movida | aberto_dentro.
// dados é a pasta que vale agora. Exit 0 = ok · 1 = não moveu (aberto_dentro, ou o campo erro com a causa) · 2 = erro de uso.

const fs = require('fs');
const os = require('os');
const path = require('path');

const ANTIGA = 'Profills LinkedIn';
const NOVA = path.join('Profills', 'profills-agente');

function morrer(mensagem) {
  process.stderr.write(mensagem + '\n');
  process.exit(2);
}

const ehPasta = (p) => fs.existsSync(p) && fs.statSync(p).isDirectory();

function dentro(pai, caminho) {
  const real = (p) => (fs.existsSync(p) ? fs.realpathSync(p) : p);
  const r = path.relative(real(pai), real(caminho));
  return r === '' || (r.split(path.sep)[0] !== '..' && !path.isAbsolute(r));
}

// No Windows, renomear uma pasta com um arquivo aberto por outro programa dá EPERM, EACCES ou EBUSY.
function causaDoErro(codigo, plataforma = process.platform) {
  if (codigo === 'EBUSY') return 'em_uso';
  if (codigo === 'EPERM' || codigo === 'EACCES') return plataforma === 'win32' ? 'em_uso' : 'sem_permissao';
  if (codigo === 'EROFS') return 'sem_permissao';
  if (codigo === 'ENOSPC') return 'disco_cheio';
  if (codigo === 'EXDEV') return 'outro_disco';
  return 'outra';
}

// A situação sai só do disco: rodar de novo, depois de dar certo ou de falhar no meio, parte do que existe.
function situacao(antiga, nova, cwd) {
  const temAntiga = ehPasta(antiga);
  const temNova = fs.existsSync(nova);
  if (temNova) return temAntiga ? 'as_duas' : 'no_lugar';
  if (!temAntiga) return 'nenhuma';
  return dentro(antiga, cwd) ? 'aberto_dentro' : 'a_mover';
}

function mover(antiga, nova) {
  try {
    fs.mkdirSync(path.dirname(nova), { recursive: true });
    fs.renameSync(antiga, nova);
    return null;
  } catch (e) {
    return { causa: causaDoErro(e.code), erro: `Não deu para mover "${antiga}" para "${nova}": ${e.code || e.message}.` };
  }
}

function principal(argv) {
  const args = argv.slice(2);
  let home = os.homedir();
  let aplicarAgora = false;
  const uso = 'Uso: node scripts/mover-pasta.js [--home <pasta pessoal>] [--aplicar]';
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--aplicar') aplicarAgora = true;
    else if (a === '--home') {
      home = args[++i];
      if (!home) morrer(`--home precisa de uma pasta. ${uso}`);
    } else morrer(`Argumento desconhecido: ${a}. ${uso}`);
  }
  home = path.resolve(home);
  if (!ehPasta(home)) morrer(`Não é uma pasta: ${home}`);

  const antiga = path.join(home, ANTIGA);
  const nova = path.join(home, NOVA);
  let estado = situacao(antiga, nova, process.cwd());
  let falha = null;
  if (aplicarAgora && estado === 'a_mover') {
    falha = mover(antiga, nova);
    if (!falha) estado = 'movida';
  }
  const naAntiga = estado === 'a_mover' || estado === 'aberto_dentro';
  const ok = estado !== 'aberto_dentro' && !falha;
  const saida = {
    antiga,
    nova,
    situacao: estado,
    dados: naAntiga ? antiga : nova,
    aplicado: estado === 'movida',
    ...(falha || {}),
    ok,
  };
  process.stdout.write(JSON.stringify(saida, null, 2) + '\n');
  process.exitCode = ok ? 0 : 1;
}

if (require.main === module) principal(process.argv);

module.exports = { causaDoErro };
