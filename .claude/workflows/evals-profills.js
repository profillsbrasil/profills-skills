export const meta = {
  name: 'evals-profills',
  description: 'Roda os evals das skills profills (versão atual × baseline git) em sandbox, nota por asserção e agrega o benchmark',
  whenToUse: 'Depois de mudar uma skill do plugin profills: Workflow({name: "evals-profills", args: {skills: ["criar-post"], baseline: "main", iteration: 2}}). Roda só os casos que o diff contra o baseline toca e reaproveita o baseline em cache; todos: true roda todos os casos das skills pedidas (sem skills, as 8); seco: true só conta os agentes.',
  phases: [
    { title: 'Preparar', detail: 'evals/plano.js: casos tocados pelo diff, snapshot do baseline, sandbox por run, baseline em cache' },
    { title: 'Rodar', detail: 'skill atual × baseline, Sonnet, sandbox isolado' },
    { title: 'Notar', detail: 'grader Opus por eval com as expectations do evals.json' },
    { title: 'Agregar', detail: 'aggregate_benchmark + viewer estático por skill' },
  ],
}

// ---- parâmetros -----------------------------------------------------------
const REPO = '/home/othavio/Projects/profills/profills-skills'
const SKILLS = REPO + '/plugins/profills/skills'
const EVALS = REPO + '/evals'
const TODAS = ['profills', 'acompanhar', 'criar-post', 'identidade', 'navegador', 'preparar', 'pautas', 'prospectar']
const skills = (args && args.skills && args.skills.length) ? args.skills : TODAS
const baseline = (args && args.baseline) || 'main'
const iteration = (args && args.iteration) || 1
const WS = (args && args.ws) || (REPO + '/../profills-evals-workspace')
const SC = (args && args.sc) || '/home/othavio/.claude/plugins/marketplaces/claude-plugins-official/plugins/skill-creator/skills/skill-creator'
const IT = 'iteration-' + iteration
const HOJE = (args && args.hoje) || '2026-08-24' // data congelada: fixtures e expectations usam datas literais
const todos = !!(args && args.todos) // sem ele, só os casos que o diff toca (ver evals/plano.js)
const seco = !!(args && args.seco)   // só conta os agentes que a rodada usaria, sem rodar nenhum além do preparar
const MODELO_RUN = 'sonnet'
const VERSAO_PROMPT_RUN = 'v1' // entra na chave do cache do baseline: suba quando o runPrompt mudar

// ---- schemas ----------------------------------------------------------------
const N = { type: 'integer' }
const PLAN = { type: 'object', properties: {
  evals: { type: 'array', items: { type: 'object', properties: {
    skill: { type: 'string' }, id: N, name: { type: 'string' }, dir: { type: 'string' }, base_em_cache: { type: 'boolean' },
  }, required: ['skill', 'id', 'name', 'dir', 'base_em_cache'] } },
  snapshot: { type: 'string' },
  sem_baseline: { type: 'array', items: { type: 'string' } },
  skills_com_casos: { type: 'array', items: { type: 'string' } },
  ignorados: { type: 'array', items: { type: 'string' } },
  contagem: { type: 'object', properties: { casos: N, casos_pedidos: N, base_em_cache: N, total: N, antes_desta_mudanca: N },
    required: ['casos', 'casos_pedidos', 'base_em_cache', 'total', 'antes_desta_mudanca'] },
  erro: { type: 'string' },
}, required: ['evals', 'snapshot', 'sem_baseline', 'skills_com_casos', 'ignorados', 'contagem'] }
const RUN = { type: 'object', properties: {
  transcript: { type: 'string' }, arquivos_em_outputs: { type: 'integer' }, terminou: { type: 'boolean' },
}, required: ['transcript', 'arquivos_em_outputs', 'terminou'] }
const GRADE = { type: 'object', properties: {
  eval: { type: 'string' }, n: { type: 'integer' }, passou_atual: { type: 'integer' }, passou_baseline: { type: 'integer' },
  eval_fraco: { type: 'boolean' }, nota: { type: 'string', description: 'uma frase' },
}, required: ['eval', 'n', 'passou_atual', 'passou_baseline', 'eval_fraco', 'nota'] }
const AGG = { type: 'object', properties: {
  tabela_md: { type: 'string' }, viewers: { type: 'array', items: { type: 'string' } },
}, required: ['tabela_md', 'viewers'] }

// ---- fase 0: preparar --------------------------------------------------------
phase('Preparar')
const plano = await agent([
  'Prepare o workspace de evals. Repo: ' + REPO + ' (SOMENTE LEITURA, exceto o que está descrito abaixo, tudo fora do repo). Workspace: ' + WS + '.',
  '1. Snapshot do baseline: bash ' + EVALS + '/snapshot-baseline.sh ' + REPO + ' ' + baseline + ' <pasta>, com <pasta> = ' + WS + '/snapshot-' + baseline.replace(/[^a-zA-Z0-9]/g, '_') + '. O script acha as skills e os evals em qualquer layout do histórico e, num ref de antes dos renomeios de 2026-11-30, monta também as pastas com os nomes novos (acompanhar junta a radar e a garimpo, identidade sai da voz ou da profills-voz). A linha que ele imprime (a pasta das skills) é o campo snapshot. Cada skill de ' + JSON.stringify(skills) + ' sem <snapshot>/<skill>/SKILL.md vai no campo sem_baseline (a skill não existia naquele ref).',
  '2. Para cada skill em ' + JSON.stringify(skills) + ', leia ' + EVALS + '/<skill>/evals.json. Para cada eval: name = "eval-<id>-" + slug ascii de até 40 chars do prompt; dir = ' + WS + '/<skill>/' + IT + '/<name>. Crie dir com eval_metadata.json {eval_id, eval_name, prompt, expected_output, assertions: expectations ou []}.',
  '3. Em cada dir, para cfg em [atual, baseline]: mkdir <dir>/<cfg>/outputs, <dir>/<cfg>/run-1 e <dir>/<cfg>/repo; copie ' + REPO + '/linkedin-data para <dir>/<cfg>/repo/linkedin-data; se o eval tem files, copie o conteúdo de cada pasta listada (relativa a ' + REPO + ') POR CIMA de <dir>/<cfg>/repo (sobrescrevendo); depois git init -q <dir>/<cfg>/repo. Se a fixture pede ausência de arquivo (existe um arquivo .apagar listando caminhos), apague-os.',
  '4. Devolva o plano completo no StructuredOutput.',
].join('\n'), { label: 'preparar', phase: 'Preparar', schema: PLAN, model: 'sonnet' })
if (!plano) throw new Error('preparação falhou')
log(plano.evals.length + ' evals preparados; baseline ' + baseline)

// ---- fase 1+2: rodar e notar (pipeline por eval) --------------------------------
const semBaseline = (skill) => (plano.sem_baseline || []).includes(skill)
const runPrompt = (e, cfg) => {
  const skillPath = cfg === 'atual' ? SKILLS + '/' + e.skill : plano.snapshot + '/' + e.skill
  const runDir = e.dir + '/' + cfg
  const abertura = (cfg === 'baseline' && semBaseline(e.skill))
    ? 'Você é o Claude Code atendendo um usuário comercial (não dev). A skill ' + e.skill + ' não existia no baseline: atenda o pedido escolhendo você qual skill do plugin seguir entre as pastas de ' + plano.snapshot + ' (leia o SKILL.md da que escolher, inteiro, mais as references que ela mandar). É o comportamento sem a skill que está sendo medido.'
    : 'Você é o Claude Code atendendo um usuário comercial (não dev). Execute o pedido SEGUINDO A SKILL em ' + skillPath + '/SKILL.md (leia inteiro, mais as references que ela mandar; scripts/ da skill podem ser executados com node). Fidelidade ao que a skill manda é o que está sendo medido.'
  return [
    abertura,
    'SANDBOX — regras absolutas:',
    '- Diretório de trabalho: ' + runDir + '/repo (repo git com linkedin-data/ na raiz). Caminhos absolutos a partir dele. NUNCA leia nem escreva em ' + REPO + '/linkedin-data, em ~/Profills LinkedIn, em ~/Profills, em ~/.config nem em ~/.claude (script com a opção --home roda com --home ' + runDir + '/repo/home-sandbox); o que a skill mandar gravar em ~/.config vai em ' + runDir + '/repo/config/ (diga isso no transcript).',
    '- A data de hoje neste caso é ' + HOJE + ': use-a em toda data que gravar e passe --hoje ' + HOJE + ' aos scripts da skill que aceitam a flag.',
    '- O disco do sandbox já reflete o estado inicial do caso dentro de repo/. O "(Contexto: ...)" do pedido vence para tudo o que está fora do sandbox (~/.claude, ~/.agents, comandos claude/npx, tools) e para o que o usuário responde. Não invente estado além disso.',
    '- AskUserQuestion indisponível: escreva no transcript a pergunta exata, as opções e a recomendada, marcada [PERGUNTA], e siga com a recomendada (ou com a resposta que o contexto já dá).',
    '- Tools mcp__browse__ (status, tabs, execute) e navegador real indisponíveis: onde o contexto declara o retorno de uma tool, use-o; onde não, escreva a chamada exata e o resultado plausível, marcado [TOOL]. Nunca carregue essas tools.',
    '- Tool Artifact indisponível: onde a skill mandar publicar artefato, escreva o HTML completo em ' + runDir + '/outputs/artifact-<nome>.html e trate o caminho como o link.',
    '- claude plugin ..., npx skills add ... e os comandos browse / npx @opencode/browse não são executados: escreva o comando exato e assuma o resultado que o contexto indica.',
    '- WebSearch real pode ser usado se a skill mandar buscar. WebFetch não: página se abre pelo navegador, pela regra das tools mcp__browse__ acima.',
    '- Invocar outra skill: leia o SKILL.md dela no diretório-pai de ' + skillPath + ' e siga.',
    'PEDIDO DO USUÁRIO: o campo prompt de ' + e.dir + '/eval_metadata.json. Ignore expected_output e assertions desse arquivo — são gabarito.',
    'SAÍDA OBRIGATÓRIA em ' + runDir + '/outputs/: (1) transcript.md em pt-BR: passos executados com [PERGUNTA]/[TOOL], e ao fim a seção "## Resposta final" com o texto exato que o usuário leria; (2) cópia de todo arquivo criado ou alterado dentro de repo/, com o caminho relativo preservado (ex.: outputs/linkedin-data/refs/INDEX.md); pasta criada vazia ganha um arquivo .keep na cópia. Não faça commit.',
  ].join('\n')
}
const gradePrompt = (e) => [
  'Você é o grader. Leia primeiro ' + SC + '/agents/grader.md. Eval: ' + e.dir + '/eval_metadata.json — o campo assertions é a lista FIXA de expectations (se estiver vazio, derive 4-8 de expected_output e grave-as de volta em assertions).',
  'Duas execuções: ' + e.dir + '/atual/outputs/ (skill ATUAL: ' + SKILLS + '/' + e.skill + ') e ' + e.dir + '/baseline/outputs/ (BASELINE: ' + (semBaseline(e.skill) ? 'sem a skill, que não existia no ref ' + baseline : plano.snapshot + '/' + e.skill) + '). Grade as duas com as MESMAS asserções. Caminhos evals/<skill>/files/... nas asserções são relativos a ' + REPO + '. Regra dura: afirmação do transcript sem evidência em arquivo de outputs/ ou na "## Resposta final" é FAIL. Quando a asserção citar um script da skill (metricas.js, checar-formato.js, indice.js), RODE o script sobre o artefato para decidir, sempre com --hoje ' + HOJE + ' (a data congelada do caso).',
  'Escreva o grading.json em DUAS cópias por execução: <run>/grading.json e <run>/run-1/grading.json (o aggregate_benchmark lê run-*/; o viewer lê a raiz). Formato: {"expectations":[{"text","passed","evidence"}],"summary":{"passed","failed","total","pass_rate"},"eval_feedback":{"weak_assertions":[],"missing_coverage":[],"notes":"uma frase"}}. Campos text/passed/evidence exatamente assim.',
].join('\n')

phase('Rodar')
const resultados = await pipeline(
  plano.evals,
  e => parallel((e.base_em_cache ? ['atual'] : ['atual', 'baseline']).map(cfg => () =>
    agent(runPrompt(e, cfg), { label: 'run:' + e.skill + '#' + e.id + (cfg === 'atual' ? ':atual' : ':base'), phase: 'Rodar', schema: RUN, model: MODELO_RUN })
  )).then(rs => ({ e, runs: rs })),
  ({ e, runs }) => agent(gradePrompt(e), { label: 'grade:' + e.skill + '#' + e.id, phase: 'Notar', schema: GRADE, model: 'opus' })
    .then(g => ({ skill: e.skill, id: e.id, runs_ok: runs.filter(Boolean).length, grade: g }))
)
const ok = resultados.filter(Boolean)
const semGrade = ok.filter(r => !r.grade).map(r => r.skill + '#' + r.id)
if (semGrade.length) log('grader null: ' + semGrade.join(', '))

// ---- fase 3: agregar -------------------------------------------------------
phase('Agregar')
const agg = await agent([
  'SOMENTE LEITURA fora de ' + WS + '. Primeiro guarde no cache o baseline que rodou: node ' + REPO + '/evals/plano.js guardar --ws ' + WS + '.',
  'Para cada skill em ' + JSON.stringify(plano.skills_com_casos) + ': cd ' + SC + ' && python -m scripts.aggregate_benchmark ' + WS + '/<skill>/' + IT + ' --skill-name <skill>; depois python ' + SC + '/eval-viewer/generate_review.py ' + WS + '/<skill>/' + IT + ' --skill-name <skill> --benchmark ' + WS + '/<skill>/' + IT + '/benchmark.json --static ' + WS + '/viewer-<skill>-' + IT + '.html' + (iteration > 1 ? ' --previous-workspace ' + WS + '/<skill>/iteration-' + (iteration - 1) : '') + ' (sem ponto no fim dos caminhos).',
  'O benchmark.json usa as configs em ordem alfabética: atual = primária, baseline = comparação, então delta positivo = melhora. Depois monte, lendo os grading.json de ' + WS + '/<skill>/' + IT + ' (só os casos desta rodada), uma tabela markdown skill | atual (passou/total, %) | baseline (passou/total, %) com linha TOTAL, mais a lista das asserções que a versão atual falhou (skill, eval, texto curto) e a lista dos evals marcados eval_fraco. Grave em ' + WS + '/resumo-' + IT + '.md e devolva a tabela e os caminhos dos viewers.',
].join('\n'), { label: 'agregar', phase: 'Agregar', schema: AGG, model: 'sonnet' })

return { iteration: IT, baseline, workspace: WS, contagem: plano.contagem, resumo: agg ? agg.tabela_md : null, viewers: agg ? agg.viewers : [], sem_grade: semGrade, por_eval: ok.map(r => ({ eval: r.skill + '#' + r.id, atual: r.grade ? r.grade.passou_atual : null, baseline: r.grade ? r.grade.passou_baseline : null, n: r.grade ? r.grade.n : null, fraco: r.grade ? r.grade.eval_fraco : null })) }
