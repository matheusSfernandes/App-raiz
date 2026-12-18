# Conector do Raiz para o Claude (MCP)

O Claude lê e lança tarefas e hábitos do Raiz pelo conector `raiz-mcp`, uma
função do Supabase que repassa tudo para a [API v2](API.md). As regras da
API continuam valendo: a chave só enxerga a conta dona dela, não há como
apagar nada, e tarefas de estudo são só leitura.

Endereço do conector:

```
https://hjpbvfcmhuhhpwvlhewv.supabase.co/functions/v1/raiz-mcp
```

## 1. Gerar a chave do Claude (uma vez, pelo Matheus)

A chave é gerada dentro do banco e aparece **só na tela do Matheus**. Ela
não passa pelo chat nem fica em código. No Supabase, abra **SQL Editor** e
rode:

```sql
with k as (select 'raiz_' || encode(extensions.gen_random_bytes(32), 'hex') as chave),
ins as (
  insert into public.api_keys (label, key_hash, scope, user_id)
  select 'claude', encode(extensions.digest(k.chave, 'sha256'), 'hex'), 'tasks', u.id
  from k, auth.users u
  where u.email = 'matheus9130@gmail.com'
  returning id
)
select k.chave as copie_agora_e_nao_mostre_a_ninguem from k, ins;
```

Copie o valor que aparece. Depois de fechar a aba ele não existe mais em
lugar nenhum. Se perder, revogue (passo 4) e gere outra.

## 2. Adicionar o conector no Claude

1. claude.ai, **Configurações > Conectores** (ou Plugins, conforme a
   versão) **> Adicionar conector personalizado**.
2. Nome: `Raiz`. URL: o endereço acima.
3. Abra **Configurações avançadas**:
   - **OAuth Client ID:** `raiz-claude`
   - **OAuth Client Secret:** cole a chave do passo 1.
4. Adicionar e depois **Conectar**. A janela de login abre e fecha sozinha.

O conector confere a chave na API antes de liberar o acesso. Chave errada
ou revogada dá erro no Conectar.

## 3. O que o Claude pode fazer

| Ferramenta | O que faz |
|---|---|
| `raiz_dia` | Seu dia completo numa data. |
| `raiz_listar_tarefas` | Tarefas de um dia ou de um período (até 31 dias). |
| `raiz_criar_tarefa` | Lança tarefa (com ou sem data). |
| `raiz_editar_tarefa` | Edita, conclui, desmarca ou reagenda tarefa. |
| `raiz_listar_habitos` | Hábitos do dia, com sequência. |
| `raiz_marcar_habito` | Marca ou desmarca hábito num dia. |
| `raiz_progresso_habito` | Soma quantidade em hábito por quantidade. |
| `raiz_metas` | Metas com etapas e prazo. |
| `raiz_estudos` | Estudos do dia (só leitura). |
| `raiz_itens_para_agenda` | Tarefas pendentes com data e prazos de metas, já no formato do Google Agenda. |

## Google Agenda

Peça, por exemplo: *"Passe para o Google Agenda o que tem data no Raiz nesta
semana"*. O Claude usa `raiz_itens_para_agenda` e cria os eventos com o
conector do Google Agenda, depois de mostrar a lista e você confirmar. Cada
evento leva na descrição um marcador (`raiz:tarefa:<id>` ou
`raiz:meta:<id>`). Antes de criar, o Claude procura esse marcador na agenda,
para não duplicar se o pedido se repetir.

- Tarefa com hora vira evento com hora (30 min, se não tiver hora de fim).
  Sem hora, vira evento de dia inteiro.
- Hábitos não vão para a agenda: são diários e já aparecem no Raiz.
- **Atenção:** se o Raiz estiver ligado ao Google Agenda pelo link iCal (Etapa 8),
  o evento criado volta para o "Seu dia" como compromisso, ao lado da
  tarefa. Para não ver em dobro, use uma agenda separada no Google (ex.:
  "Raiz") que não esteja no link iCal, e peça ao Claude para criar os
  eventos nela.
- O caminho é de ida: concluir ou mudar a data no Raiz não muda o evento
  já criado. Peça de novo ao Claude para ajustar.

## 4. Revogar

```sql
update public.api_keys set revoked_at = now() where label = 'claude' and revoked_at is null;
```

O conector para na hora (responde 401 e pede para reconectar). As outras
chaves, como a do Kafka, seguem funcionando.

## Como funciona o login

OAuth mínimo, sem guardar nada: `/authorize` só devolve para o claude.ai ou
o claude.com, com o desafio PKCE dentro do código. `/token` confere o PKCE
e testa o Client Secret na API (`/v1/health`). Se a chave vale, ela vira o
token de acesso. A função está publicada com `verify_jwt` desligado, porque
quem autentica é a própria chave.

Deploy (já feito em 18/12, versão 1): `supabase functions deploy raiz-mcp --no-verify-jwt`.
