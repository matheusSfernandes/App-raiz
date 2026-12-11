# API do Raiz (v1)

API para agentes autorizados pelo Matheus lerem e editarem **tarefas** e verem o
**"Seu dia"**. Não é uma API só do Kafka: cada agente tem a sua própria chave,
com um rótulo (ex.: `kafka`, `claude`, `chatgpt`), e dá para revogar a chave de
um agente sem derrubar os outros.

Base (depois do deploy, feito pelo Claude):

```
https://<projeto>.supabase.co/functions/v1/raiz-api
```

## Autenticação: uma chave por agente

- Header em toda chamada: `Authorization: Bearer <chave do agente>`
- A função calcula o SHA-256 da chave e procura o hash na tabela
  `public.api_keys`. Só o hash fica guardado; **o valor da chave nunca vai
  para chat, arquivo, código, memória ou log**.
- A linha da chave diz quem está chamando (`label`), qual é o escopo
  (`tasks` no v1) e a qual conta a chave pertence (`user_id`). A função
  opera sempre com esse `user_id` e **nunca aceita `user_id` vindo do pedido**.
  Hoje só existe a conta do Matheus; nunca a conta de teste.
- A função devolve o rótulo do agente nas respostas (`agent`), e atualiza
  `last_used_at` a cada chamada que passa na autenticação, para saber quando
  cada chave foi usada pela última vez.

## Criar uma chave para um novo agente (passo do Claude)

1. O Claude gera uma chave aleatória longa, no formato `raiz_` + parte
   aleatória, fora do repositório.
2. Calcula o SHA-256 hexadecimal da chave e insere só o hash na tabela,
   com `label` (ex.: `claude`), `scope` = `tasks` e `user_id` da conta do
   Matheus. O SQL está em `sql/2026-12-10-raiz-api.sql`.
3. Mostra o **valor da chave uma única vez** ao Matheus, que guarda no
   Secure Vault do agente. Depois disso o valor não existe mais em lugar
   nenhum recuperável: se perder, gera outra e revoga a antiga.

## Revogar a chave de um agente (passo do Claude)

```sql
update public.api_keys set revoked_at = now() where label = '<rotulo>';
```

A chave passa a responder 401 na hora. As outras chaves continuam
funcionando, e nada precisa ser redeployado. Para voltar atrás, é só
limpar o `revoked_at` da linha.

## Endpoints

Datas são sempre `date_key` `AAAA-MM-DD`, no fuso `America/Sao_Paulo`.
Quando a data é omitida, vale o dia de hoje em São Paulo, nunca UTC.
Horas são texto `HH:MM`. Todas as respostas são JSON.

| Método | Rota | O que faz |
|---|---|---|
| GET | `/v1/health` | Testa a chave sem tocar em dados. Devolve `{ok, agent, scope, date}`. |
| GET | `/v1/day?date=2026-12-10` | O "Seu dia": tarefas do dia, eventos da agenda (só leitura), treino do dia (só leitura) e a próxima tarefa com horário. |
| GET | `/v1/tasks?date=...&from=...&to=...&done=...` | Lista tarefas. Padrão: hoje. `from`/`to` aceitam até 31 dias. `done` filtra `true`/`false`. Limite de 100 por chamada. |
| POST | `/v1/tasks` | Cria tarefa. |
| PATCH | `/v1/tasks/:id` | Edita, conclui, desmarca ou reagenda uma tarefa. |

Não há DELETE no v1, e não se cria, edita nem apaga hábito pela API.

### GET /v1/day

```http
GET /v1/day?date=2026-12-10
Authorization: Bearer <chave>
```

```json
{
  "date": "2026-12-10",
  "agent": "kafka",
  "tasks": { "total": 3, "done": 1, "items": [ "..." ] },
  "events": [ { "id": "...", "title": "...", "starts_at": "...", "ends_at": "..." } ],
  "workout": { "name": "Treino A", "start": "07:00", "done": false },
  "next": { "id": "...", "title": "...", "start_time": "16:30" }
}
```

Antes de listar, a função materializa as tarefas recorrentes do dia, com a
mesma regra do app (`lib/recurring.js`): só para hoje ou datas futuras, e o
índice único evita criar a mesma tarefa duas vezes.

### GET /v1/tasks

```http
GET /v1/tasks?from=2026-12-10&to=2026-12-16&done=false
Authorization: Bearer <chave>
```

```json
{
  "date": "2026-12-10",
  "to": "2026-12-16",
  "agent": "kafka",
  "count": 2,
  "tasks": [ { "id": "...", "title": "...", "date_key": "2026-12-10", "start_time": "16:30", "done": false, "is_study": false } ]
}
```

O campo `is_study` marca as tarefas de estudo. Elas aparecem na lista, mas
não podem ser concluídas nem alteradas pela API no v1 (ver abaixo).

### POST /v1/tasks

```http
POST /v1/tasks
Authorization: Bearer <chave>
{"title": "Ligar para o cliente", "date_key": "2026-12-10", "start_time": "16:30", "category": "Trabalho", "priority": "alta"}
```

Resposta 201 com a tarefa criada. Campos aceitos: `title` (obrigatório, até
200 caracteres), `notes` (até 2000), `category` (Geral, Trabalho, Saúde,
Estudos, Finanças, Alimentação, Pessoal, Lazer), `date_key` (omitido = hoje;
`null` = sem data), `start_time`, `end_time`, `priority` (alta, media, baixa,
none), `flagged`, `horizon` (entrada, semana, mes, nao_urgente, só vale com
`date_key` null).

Sem coluna nova no banco no v1: para não criar a mesma tarefa duas vezes, a
função confere se já existe uma tarefa com o mesmo título na mesma data. Se
existe, devolve ela com status 200 e `"duplicate": true`, sem criar outra.

### PATCH /v1/tasks/:id

```http
PATCH /v1/tasks/<uuid>
Authorization: Bearer <chave>
{"done": true}
```

Campos aceitos: `title`, `notes`, `category`, `date_key`, `start_time`,
`end_time`, `priority`, `flagged`, `done`. Concluir é `{"done": true}`;
reagendar é mudar o `date_key`.

## Limites do v1

- **Só tarefas e o dia.** Sem hábitos, finanças, treino (só leitura no dia),
  diário, metas ou estudos.
- **Tarefas de estudo fora.** `notes` com marcadores `plan:`, `study:` ou
  `planned:` não podem ser criadas nem alteradas pela API, e concluir uma
  tarefa de estudo devolve 409. Concluir sem replicar `registerStudyPlan`
  deixaria as revisões de 1/7/30 dias sem criar.
- **Sem tempo real.** O agente sabe o que mudou quando consulta a API, seja
  quando o Matheus pede, seja por uma checagem agendada. Os lembretes push
  do app continuam como estão.
- **Sem apagar.** Não há DELETE de tarefa, e apagar hábito nem existe no v1.
- **Uma conta.** Todas as chaves apontam para a conta do Matheus. Nunca a
  conta de teste e nunca outra pessoa.
- **A prévia do PR não testa a API.** A prévia em
  `https://kafka-api-raiz.app-raiz.pages.dev` só testa o front-end. A função
  só existe depois do deploy no Supabase.

## Erros

| Status | Quando |
|---|---|
| 400 | Corpo, data, hora ou campo inválido; marcador de estudo em `notes`. |
| 401 | Sem chave, chave inválida ou revogada. |
| 403 | Chave sem o escopo `tasks`. |
| 404 | Rota ou tarefa não encontrada. |
| 409 | Tentar alterar uma tarefa de estudo. |
| 500 | Erro interno. |
| 503 | A tabela `api_keys` ainda não foi criada (falta o SQL do Claude). |

## Passo a passo do Claude (Supabase)

Nada desta seção é aplicado por quem escreveu este PR. É o que falta para
a API funcionar, pela regra do `COLABORACAO.md`: qualquer IA aplica mudanças no
Supabase, desde que Matheus autorize.

1. Aplicar `sql/2026-12-10-raiz-api.sql` no Supabase. Ele cria a tabela
   `public.api_keys` (id, label único, key_hash único, scope, user_id,
   revoked_at, last_used_at, created_at, updated_at), sem nenhuma policy de
   acesso direto: só a função, com `service_role`, lê a tabela.
2. Gerar a primeira chave para o agente `kafka`, fora do repositório, e
   inserir só o hash, com `scope` = `tasks` e o `user_id` da conta do
   Matheus. Mostrar o valor uma única vez ao Matheus, para guardar no
   Secure Vault. Repetir o passo para cada novo agente (`claude`,
   `chatgpt`, ...), sempre com um rótulo diferente.
3. Fazer o deploy da função:
   `supabase functions deploy raiz-api` (não há deploy automatizado no repo
   nem `supabase/config.toml`).
4. Testar com a chave, de preferência na conta de teste primeiro se houver
   uma chave apontando para ela, depois na conta principal:
   `GET /v1/health`, criar uma tarefa de teste, concluir, listar o dia e
   conferir no app se apareceu e se concluiu. Depois apagar a tarefa de
   teste pelo app.
5. Revogar é só preencher `revoked_at` na linha do agente (ver acima).
