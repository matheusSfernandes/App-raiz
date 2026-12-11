-- API do Raiz v1: chaves por agente. PARA O CLAUDE APLICAR no Supabase.
-- Nao foi aplicado por quem escreveu este PR (regra do COLABORACAO.md).
-- Cada agente tem a sua propria chave, com rotulo. So o hash SHA-256
-- hexadecimal da chave fica guardado; o valor da chave nunca entra aqui,
-- nunca vai para chat, arquivo ou codigo. Gerar a chave fora do repo,
-- calcular o hash e inserir so o hash (ver docs/API.md).
-- Revogar e so preencher revoked_at na linha do agente: os outros seguem.
-- Sem policy de acesso direto: nenhuma role le a tabela pelo PostgREST.
-- So a Edge Function raiz-api, com service_role, consulta key_hash.
create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  key_hash text not null unique,
  scope text not null default 'tasks' check (scope in ('tasks', '*')),
  user_id uuid not null references auth.users(id) on delete cascade,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists api_keys_key_hash_idx on public.api_keys(key_hash);
create index if not exists api_keys_user_idx on public.api_keys(user_id);
alter table public.api_keys enable row level security;
-- Nenhuma policy: revoke implicito. Se uma policy for criada por engano
-- no futuro, a tabela passa a ser legivel e os hashes vazam. Nao criar.

-- Exemplo de insercao (O CLAUDE preenche key_hash e user_id na hora de
-- aplicar; nao commitar valores reais neste arquivo):
-- insert into public.api_keys (label, key_hash, scope, user_id)
-- values ('kafka', '<sha256 hex da chave>', 'tasks', '<uuid da conta do Matheus>');
--
-- Revogar a chave de um agente:
-- update public.api_keys set revoked_at = now() where label = 'kafka';
--
-- Voltar atras (desfazer a revogacao):
-- update public.api_keys set revoked_at = null where label = 'kafka';

-- 11/12: o rotulo deixou de ser unico entre todas as linhas. Uma chave revogada
-- mantem o rotulo, e uma nova chave do mesmo agente pode reusa-lo. So uma chave
-- ativa por rotulo (aplicado pelo Claude).
alter table public.api_keys drop constraint if exists api_keys_label_key;
create unique index if not exists api_keys_label_active_uniq on public.api_keys (label) where revoked_at is null;
