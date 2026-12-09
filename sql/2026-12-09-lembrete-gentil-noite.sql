-- Lembrete gentil da noite (ideia 6 da análise do Evolua Já). Coluna aplicada em 09/12/2026.
-- A função send-reminders (supabase/functions/send-reminders) lê notify_evening e, às 21h,
-- avisa só quem não registrou nada no dia. A NOVA VERSÃO DA FUNÇÃO só é publicada quando o PR for aprovado.
alter table public.profiles add column if not exists notify_evening boolean not null default true;
