# Etapa 8 · Método Fluxo, passo 4: Metas em quadro (03/12/2026)

Antes: Metas era uma lista única (em aberto pelo prazo) com as concluídas recolhidas em "Ver concluídas".

Depois:
- Alternância **Lista | Quadro** no topo de Metas; a escolha fica guardada no aparelho. A Lista continua igual.
- **Quadro** com 3 colunas e contador: Não iniciadas, Em andamento e Concluídas. Lado a lado no computador; no celular as colunas deslizam para o lado.
- Regra das colunas: Concluídas = `done_at`; Em andamento = `started_at` preenchido ou alguma etapa feita; o resto em Não iniciadas.
- Marcar a primeira etapa preenche `started_at` e leva a meta sozinha para Em andamento.
- Tocar na meta abre as etapas e o "Mover para" com as outras colunas (sem arrastar, que falha no celular). Meta com etapa feita não volta para Não iniciadas. Mover para Concluídas solta os confetes.
- Banco: coluna `goals.started_at` (`sql/2026-12-03-metas-quadro.sql`). Lógica em `src/lib/goals.js` (`GOAL_STAGES`, `goalStage`, `stageFields`).

Imagens: `1-antes-metas-so-lista.jpg`, `2-depois-quadro-em-andamento.jpg` e `3-depois-movida-para-concluidas.jpg` (meta de teste, já apagada).
