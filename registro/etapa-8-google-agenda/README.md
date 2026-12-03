# Etapa 8 · Google Agenda pelo link iCal, parte 1: Google → Raiz (03/12/2026)

Antes: o Seu dia e a Semana mostravam só as tarefas do Raiz.

Depois:
- **Perfil > Agenda > Google Agenda:** colar o "Endereço secreto no formato iCal", com passo a passo. Mostra o status (atualizada há X min, quantos eventos ou o erro), "Sincronizar agora", "Trocar link" e "Desligar". O link fica guardado no banco sem nenhuma permissão de leitura pelo app: nunca volta para o navegador nem pode ser visto por outro usuário.
- **Seu dia (Início):** eventos com horário entram na faixa de horários em azul, com ícone de agenda e sem caixa de marcar; eventos de dia inteiro aparecem como etiquetas no topo do cartão. O resumo do cartão recolhido também considera o próximo evento.
- **Semana (Rotina):** eventos no topo de cada dia, em azul, com horário ou "Dia todo". Não dá para mover nem marcar.
- **Atualização:** a cada 15 minutos (o banco baixa a agenda e a função `sync-calendar` grava os eventos de 7 dias para trás a 60 dias para frente).
- Banco: `sql/2026-12-03-google-agenda.sql`. Detalhes em `docs/1-arquitetura-e-banco.md` (5.10 e 7.1).

Aprendizado: o Google responde erro 429 aos downloads feitos pelas Edge Functions do Supabase, mas aceita os feitos pelo próprio banco (`pg_net`). Por isso o download é feito pelo banco.

Imagens: `1-antes-seu-dia-sem-agenda.jpg` (cartão recolhido), `2-depois-seu-dia-com-eventos.jpg`, `3-depois-semana-com-eventos.jpg`, `4-depois-perfil-agenda-ligada.jpg` e `5-depois-perfil-ligar-agenda.jpg`. Eventos de teste (inseridos direto no banco e a agenda pública de feriados) já apagados.
