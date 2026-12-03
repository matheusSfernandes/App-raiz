# Etapa 8 · Método Fluxo, passo 1: listas de tarefas (03/12/2026)

Inspiração: app Fluxo Produtivo (método Fluxo). Toda tarefa sem data cai numa lista de horizonte e o dia é montado a partir dela.

Antes: a aba "Sem data" era uma lista única; só dava para reagendar tarefas de outros dias.

Depois:
- A aba virou "Listas", com 4 listas: Entrada (padrão), Esta semana, Este mês e Não urgente. Cada uma mostra quantas tarefas pendentes tem e uma frase explicando para que serve.
- No formulário, quando a tarefa não tem data, aparece o campo "Lista".
- O antigo "Reagendar" virou "Mover": Hoje, Amanhã, qualquer lista ou outra data. Vale também para as tarefas de hoje (menos as recorrentes, que só mudam de data).
- Banco: coluna `horizon` em `tasks` (sql/2026-12-03-tarefas-horizonte.sql). Tarefas antigas sem data foram para a Entrada.

Imagens: `1-antes-sem-data.jpg` e `2-depois-listas-e-mover.jpg` (tarefa de teste, já apagada).

Próximos passos do método: tela Semana, Hoje com faixa de horários, Metas em quadro. Integração com Google Agenda fica como pendência futura.
