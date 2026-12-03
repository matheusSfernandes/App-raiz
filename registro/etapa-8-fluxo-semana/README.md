# Etapa 8 · Método Fluxo, passo 2: tela Semana (03/12/2026)

Antes: Rotina > Tarefas tinha Por data, Listas e Recorrentes; para planejar a semana era preciso abrir dia por dia.

Depois:
- Nova aba **Semana** em Rotina > Tarefas (componente `SemanaPanel.jsx`): os 7 dias a partir de hoje e, embaixo, as 4 listas (Entrada, Esta semana, Este mês, Não urgente). Setas navegam de 7 em 7 dias.
- Tocar numa tarefa abre "Mover para": qualquer dia da semana mostrada ou qualquer lista (recorrentes só mudam de dia).
- "+ Nova" em cada dia e em cada lista cria a tarefa só com o título (Enter salva).
- Marcar como feita direto no dia. No computador os dias ficam em colunas; no celular, um embaixo do outro.
- Sem mudança de banco. Listas passaram para `src/lib/horizons.js`, usadas pela Rotina e pela Semana.

Imagens: `1-antes-rotina-sem-semana.jpg`, `2-depois-mover-para.jpg` e `3-depois-tarefa-em-amanha.jpg` (tarefa de teste, já apagada).
