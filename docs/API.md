# API do Raiz (v2)

API para agentes autorizados pelo Matheus lerem e editarem o que pode ser
marcado no dia: **tarefas, hábitos, estudos, treino, compromissos e metas**.
Não é uma API só do Kafka: cada agente tem a sua própria chave, com um
rótulo (ex.: `kafka`, `claude`, `chatgpt`), e dá para revogar a chave de
um agente sem derrubar os outros.

Uma chave pertence a uma só conta. A função opera sempre com o `user_id`
da chave e **nunca aceita `user_id` vindo do pedido**. Com a chave do
Kafka, o agente só vê a conta principal do Matheus
(matheus9130@gmail.com), nunca a conta de teste e nunca a conta de outra
pessoa. Se outra pessoa criar uma conta no Raiz, ela precisa da própria
chave para que um agente veja os dados dela.

Base (depois do deploy, feito pelo Claude):

```
https://<projeto>.supabase.co/functions/v1/raiz-api
```

## O que mudou da v1 para a v2

- `GET /v1/day` agora agrega tudo do dia: tarefas, hábitos, eventos da
  agenda, treino do dia (com os exercícios), estudos e revisões do dia e
  metas com data.
- Novos endpoints: `GET /v1/habits`, `POST /v1/habits/:id/done`,
  `POST /v1/habits/:id/progress`, `GET /v1/goals` e `GET /v1/study`.
- A sequência do hábito (`streak`) agora é recalculada dentro da função,
  com a mesma regra do front-end, então marcar um hábito pela API já
  deixa a sequência certa sem precisar abrir o app.
- Correção: o treino do dia agora usa o dia da semana da data pedida, e
  não o de hoje (na v1, pedir outro dia mostrava o treino de hoje).
- Nada da v1 quebrou: todos os endpoints da v1 continuam iguais. O
  campo `next` do dia continua sendo só a próxima tarefa; o novo campo
  `next_any` é o próximo compromisso de qualquer tipo.

## Autenticação: uma chave por agente

- Header em toda chamada: `Authorization: Bearer <chave do agente>`
- A função calcula o SHA-256 da chave e procura o hash na tabela
  `public.api_keys`. Só o hash fica guardado; **o valor da chave nunca vai
  para chat, arquivo, código, memória ou log**.
- A linha da chave diz quem está chamando (`label`), qual é o escopo e a
  qual conta a chave pertence (`user_id`). Na v2, o valor de escopo
  `tasks` já cobre tarefas, hábitos, metas e leitura de estudos e do dia.
  Não foi criado valor novo de escopo e nenhuma chave precisa mudar.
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
| GET | `/v1/day?date=2026-12-11` | O "Seu dia" completo: tarefas, hábitos, eventos da agenda (só leitura), treino do dia com exercícios (só leitura), estudos e revisões do dia (só leitura), metas com data e o próximo compromisso. |
| GET | `/v1/tasks?date=...&from=...&to=...&done=...` | Lista tarefas. Padrão: hoje. `from`/`to` aceitam até 31 dias. `done` filtra `true`/`false`. Limite de 100 por chamada. |
| POST | `/v1/tasks` | Cria tarefa. |
| PATCH | `/v1/tasks/:id` | Edita, conclui, desmarca ou reagenda uma tarefa. |
| GET | `/v1/habits?date=2026-12-11` | Hábitos do dia, com `done_today`, `progress_today`, `streak` e `week_count`. |
| POST | `/v1/habits/:id/done` | Marca ou desmarca um hábito num dia. |
| POST | `/v1/habits/:id/progress` | Soma (ou tira) quantidade no progresso do dia de um hábito por quantidade. |
| GET | `/v1/goals?status=todo` | Metas com etapas, progresso, prazo e coluna do quadro. `status` filtra `todo`, `doing` ou `done`. |
| GET | `/v1/study?date=2026-12-11` | Estudos do dia, só leitura: minutos, sessões, revisões, estudos agendados e matérias com minutos da semana. |

Não há DELETE no v2, e não se cria, edita nem apaga hábito ou meta pela API.

### GET /v1/day

```http
GET /v1/day?date=2026-12-11
Authorization: Bearer <chave>
```

```json
{
  "date": "2026-12-11",
  "agent": "kafka",
  "tasks": { "total": 3, "done": 1, "items": [ "..." ] },
  "habits": { "total": 4, "done": 2, "items": [ "..." ] },
  "events": [ { "id": "...", "title": "...", "starts_at": "...", "ends_at": "..." } ],
  "workout": { "name": "Treino A", "start": "07:00", "done": false, "exercises": [ { "name": "Supino reto", "sets": 3, "reps": 10 } ] },
  "study": { "minutes_today": 45, "sessions_today": [ "..." ], "reviews": [ "..." ], "plans": [ "..." ] },
  "goals": { "due_today": [ "..." ], "overdue": [ "..." ], "upcoming": [ "..." ], "profile_goal": { "label": "...", "date": "2026-12-31", "days": 20 } },
  "next": { "id": "...", "title": "...", "start_time": "16:30" },
  "next_any": { "type": "habit", "id": "...", "title": "Beber água", "start_time": "15:00" }
}
```

Antes de listar, a função materializa as tarefas recorrentes do dia, com a
mesma regra do app (`lib/recurring.js`): só para hoje ou datas futuras, e o
índice único evita criar a mesma tarefa duas vezes.

### GET /v1/tasks

```http
GET /v1/tasks?from=2026-12-11&to=2026-12-17&done=false
Authorization: Bearer <chave>
```

```json
{
  "date": "2026-12-11",
  "to": "2026-12-17",
  "agent": "kafka",
  "count": 2,
  "tasks": [ { "id": "...", "title": "...", "date_key": "2026-12-11", "start_time": "16:30", "done": false, "is_study": false } ]
}
```

O campo `is_study` marca as tarefas de estudo. Elas aparecem na lista, mas
não podem ser concluídas nem alteradas pela API (ver abaixo).

### POST /v1/tasks

```http
POST /v1/tasks
Authorization: Bearer <chave>
{"title": "Ligar para o cliente", "date_key": "2026-12-11", "start_time": "16:30", "category": "Trabalho", "priority": "alta"}
```

Resposta 201 com a tarefa criada. Campos aceitos: `title` (obrigatório, até
200 caracteres), `notes` (até 2000), `category` (Geral, Trabalho, Saúde,
Estudos, Finanças, Alimentação, Pessoal, Lazer), `date_key` (omitido = hoje;
`null` = sem data), `start_time`, `end_time`, `priority` (alta, media, baixa,
none), `flagged`, `horizon` (entrada, semana, mes, nao_urgente, só vale com
`date_key` null).

Sem coluna nova no banco: para não criar a mesma tarefa duas vezes, a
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

### GET /v1/habits

```http
GET /v1/habits?date=2026-12-11
Authorization: Bearer <chave>
```

```json
{
  "date": "2026-12-11",
  "agent": "kafka",
  "count": 2,
  "habits": [ { "id": "...", "name": "Beber água", "category": "Saúde", "time": "15:00", "days_of_week": [0, 1, 2, 3, 4, 5, 6], "weekly_target": null, "target": 2000, "unit": "ml", "streak": 5, "last_done": "2026-12-10", "done_today": false, "progress_today": 500, "week_count": 3 } ]
}
```

Um hábito vale para o dia quando: de dias fixos, o dia da semana está
programado; flexível (com `weekly_target`), enquanto a meta da semana não
foi batida ou quando já foi feito naquele dia. Nunca antes da criação do
hábito. No dia de hoje a função recalcula `streak` e `last_done` antes de
responder, como o app faz ao abrir.

### POST /v1/habits/:id/done

```http
POST /v1/habits/<uuid>/done
Authorization: Bearer <chave>
{"date_key": "2026-12-11", "done": true}
```

`date_key` omitido vale hoje. Marca o dia em `habit_logs` (ou desmarca,
apagando o registro) e recalcula `streak` e `last_done` na hora, com a
mesma regra do front-end (`lib/habits.js` e `recomputeHabitRow`), incluindo
os dias protegidos por congelamento em `profiles.freeze_log`. Devolve o
hábito com `done_today`, `progress_today`, `streak` e `week_count`.

### POST /v1/habits/:id/progress

```http
POST /v1/habits/<uuid>/progress
Authorization: Bearer <chave>
{"date_key": "2026-12-11", "value": 500}
```

Só para hábito por quantidade (`target` preenchido). `value` é a quantidade
a somar (negativo tira), como no `addHabitProgress` do app. Soma em
`habit_progress` e, ao bater a meta, marca o dia em `habit_logs`; ao baixar
de novo, desmarca. Também recalcula `streak` e `last_done`. Devolve o
hábito atualizado.

### GET /v1/goals

```http
GET /v1/goals?status=doing
Authorization: Bearer <chave>
```

```json
{
  "agent": "kafka",
  "count": 1,
  "goals": [ { "id": "...", "title": "...", "category": "...", "target_date": "2026-12-31", "done_at": null, "started_at": "...", "steps": [ { "id": "...", "title": "...", "done": true } ], "progress": { "total": 3, "done": 1, "pct": 33 }, "deadline": { "text": "faltam 20 dias", "late": false, "days": 20 }, "stage": "doing" } ],
  "profile_goal": { "label": "...", "date": "2026-12-31", "days": 20 }
}
```

Metas automáticas de treino (`metric` treinos, semanas ou carga) trazem o
progresso calculado dos treinos, como em `lib/goals.js`. `profile_goal` é
a meta em destaque do Perfil (`goal_label` e `goal_date`), separada das
metas com etapas.

### GET /v1/study

```http
GET /v1/study?date=2026-12-11
Authorization: Bearer <chave>
```

```json
{
  "date": "2026-12-11",
  "agent": "kafka",
  "minutes_today": 45,
  "sessions_today": [ { "id": "...", "subject": "Matemática", "minutes": 45, "date_key": "2026-12-11" } ],
  "reviews": [ { "id": "...", "title": "Revisar: Matemática", "date_key": "2026-12-11", "session_id": "...", "review_days": 7 } ],
  "plans": [ { "id": "...", "title": "Estudar: Matemática", "date_key": "2026-12-11", "subject_id": "...", "minutes": 30 } ],
  "subjects": [ { "id": "...", "name": "Matemática", "color": "#C08A2E", "weekly_goal_min": 300, "active": true, "weekly_minutes": 180 } ]
}
```

Revisões e estudos agendados são tarefas com marcadores em `notes`
(`study:<sessao>:<dias>` e `plan:<materia>:<minutos>`), como em
`lib/study.js`. `weekly_minutes` é a soma das sessões da semana
(domingo a sábado) daquela matéria.

## Limites da v2

- **Só leitura e marcação do dia.** Sem finanças, diário e conquistas.
- **Tarefas de estudo fora.** `notes` com marcadores `plan:`, `study:` ou
  `planned:` não podem ser criadas nem alteradas pela API, e concluir uma
  tarefa de estudo devolve 409. Concluir sem replicar `registerStudyPlan`
  deixaria as revisões de 1/7/30 dias sem criar. Revisões aparecem em
  `/v1/study` e no dia, só como leitura.
- **Congelamento de sequência.** A API recalcula a sequência com os dias
  já protegidos por congelamento, mas não consome congelamento novo nem
  zera sequência quebrada: isso continua sendo só o app, ao abrir
  (`checkStreakBreaks`). Se uma sequência quebrar, o app protege ou zera
  na próxima abertura, como antes.
- **Sem tempo real.** O agente sabe o que mudou quando consulta a API, seja
  quando o Matheus pede, seja por uma checagem agendada. Os lembretes push
  do app continuam como estão.
- **Sem apagar.** Não há DELETE de tarefa, e apagar hábito ou meta nem
  existe na v2. Não se cria hábito nem meta pela API.
- **Uma conta por chave.** Todas as chaves apontam para a conta do dono da
  chave. Nunca a conta de teste e nunca outra pessoa.
- **A prévia do PR não testa a API.** A prévia em
  `https://kafka-api-raiz-v2.app-raiz.pages.dev` só testa o front-end. A
  função só existe depois do deploy no Supabase.

## Erros

| Status | Quando |
|---|---|
| 400 | Corpo, data, hora ou campo inválido; marcador de estudo em `notes`; `value` inválido; hábito sem `target` em `/progress`. |
| 401 | Sem chave, chave inválida ou revogada. |
| 403 | Chave sem o escopo `tasks`. |
| 404 | Rota, tarefa, hábito ou meta não encontrada. |
| 409 | Tentar alterar uma tarefa de estudo. |
| 500 | Erro interno. |
| 503 | A tabela `api_keys` ainda não foi criada (falta o SQL do Claude). |

## Passo a passo do Claude (Supabase)

A v2 não precisa de mudança no banco: não há arquivo SQL novo. O que
falta é só publicar a função nova e testar.

1. Fazer o deploy da função:
   `supabase functions deploy raiz-api` (não há deploy automatizado no repo
   nem `supabase/config.toml`). A chave kafka já existe e continua valendo:
   não precisa gerar chave nova.
2. Testar com a chave kafka, na conta principal:
   `GET /v1/health`, `GET /v1/day`, `GET /v1/habits`, marcar um hábito de
   teste com `POST /v1/habits/:id/done` e conferir a sequência no app,
   somar progresso com `POST /v1/habits/:id/progress`, `GET /v1/goals`,
   `GET /v1/study`, criar uma tarefa de teste, concluir e listar o dia.
   Depois desmarcar o hábito de teste e apagar a tarefa de teste pelo app.
3. Se algum teste falhar, olhar o log da função no Supabase
   (`raiz-api ...`) e avisar o Matheus com o erro.
