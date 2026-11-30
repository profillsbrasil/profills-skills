# Acompanhar

O comercial quer passar a acompanhar os concorrentes. Monte a lista com ele e faça a primeira leitura do que eles postam.

**Quando usar**: "quero ficar de olho nos concorrentes", "por onde eu começo" com a pasta pronta e a lista vazia, ou outro playbook que parou porque a lista não tinha empresa.

**Antes, confira** (em silêncio, lendo os arquivos):

- `DADOS` na versão atual (passo 0 do `SKILL.md`). Senão, `preparar.md` primeiro.
- Quantas empresas `DADOS/refs/INDEX.md` tem. Sem nenhuma, é a primeira run da lista; com empresas, a lista só escolhe a rodada.
- Se ele mencionou uma planilha de concorrentes. Com planilha, a lista começa por ela.

1. **Lista**: invoque a `acompanhar` para o passo lista dela, que monta a lista e a rodada. Sem empresa, ela conduz a primeira run: o nicho dele, as candidatas e a escolha. Concluído quando `DADOS/selection.md` existe com as empresas e as redes da rodada.
2. **Coleta**: invoque a `acompanhar` para o passo coleta dela. Ela avisa o tamanho da rodada, pede o "pode ir", prepara o navegador, lê as páginas e termina no dashboard, com a pergunta do que não copiar de cada empresa. Concluído quando o dashboard existe, ou quando ele deixou a coleta para depois. Nesse caso, pare aqui.
3. **Volta ao playbook de origem**: se outro playbook mandou para cá, volte ao passo dele que esperava a lista. Senão, siga para a resposta.

**Resposta:** abre pelo dashboard das empresas (o link ou o caminho) ou, se a coleta ficou para depois, pela lista pronta e pelo que falta para coletar. Depois, quantas empresas e quais redes entraram, pelo nome, e o que mais salta da leitura em uma frase. Escolha recomendada, com o porquê: transformar o que salta num post (`criar-post.md`) ou, com a lista já rodando, deixar a rotina da semana para o próximo começo de semana (`rotina-semanal.md`).
