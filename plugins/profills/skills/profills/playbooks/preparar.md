# Preparar

Antes de qualquer conteúdo, a máquina e a pasta de dados ficam prontas. Este é o primeiro playbook sempre que `DADOS` falta ou é de uma versão antiga, qualquer que seja o pedido.

**Quando usar**: o passo 0 do `SKILL.md` achou `DADOS` ausente ou antiga; "por onde eu começo" numa máquina nova; "acabei de instalar, e agora?".

**Antes, confira** (em silêncio):

- Se o pedido original era outro playbook (rotina, post, pautas), guarde qual. O passo 2 volta a ele.

1. **Preparar**: invoque a `preparar` e passe o pedido do comercial. Ela age conforme quem chama:
   - pedido de começar do zero ("por onde eu começo" numa máquina nova, "instala") é o comercial chamando a `preparar`: ela faz o diagnóstico inteiro e mostra a tabela;
   - pasta que faltou no meio de outro playbook é outra skill chamando: ela resolve só a pasta e devolve o controle.

   Concluído quando `DADOS` existe na versão atual, ou quando a `preparar` deixou uma pendência que só o comercial destrava (o Node, o Git). Com pendência, pare e feche pelo contrato abaixo.
2. **Volte ao pedido original**: se o comercial tinha pedido outro playbook, siga-o agora a partir do passo 1 dele. Senão, siga para a resposta.

**Resposta:** abre pelo que ficou pronto (a pasta de dados, com o caminho no formato do sistema dele) e pelo que ficou pendente, com o comando ou o passo que só ele faz. Escolha recomendada, a primeira desta lista que casar com o estado:

- com pendência: a ação que destrava;
- sem `DADOS/voz.md`: a conversa da identidade (`identidade`), porque é ela que faz os posts soarem como ele;
- com a identidade gravada: começar a acompanhar os concorrentes (`acompanhar.md`).
