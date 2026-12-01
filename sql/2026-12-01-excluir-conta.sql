-- 2026-12-01 · Etapa 7 · Excluir conta pelo app (LGPD)
-- Aplicado pelo conector do Supabase (migração excluir_conta).
-- A pessoa logada chama sb.rpc('delete_my_account') em Perfil > Seus dados > Excluir conta.
-- Todas as tabelas do app têm user_id (ou id, em profiles) com ON DELETE CASCADE para auth.users,
-- então apagar o usuário apaga junto hábitos, tarefas, finanças, treino, metas, diário e push.
-- Testado em 01/12 com uma conta temporária: usuário, perfil e hábito apagados.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Sem sessão';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
