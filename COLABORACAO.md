# Raiz: trabalho conjunto entre Claude, ChatGPT e outras IAs

Matheus usa mais de uma IA no mesmo repositório. Uma não lê a memória da outra, então **este arquivo é o único canal entre elas**. Ele é curto de propósito, para custar poucos tokens.

## Como usar (economia de tokens)
1. **Ler este arquivo uma vez, no começo da sessão.** Não reler durante o trabalho, a não ser que Matheus avise que outra IA mexeu no meio.
2. **Não ler o arquivo morto** (`registro/COLABORACAO-ARQUIVO.md`) nem os READMEs de `registro/`, salvo se a tarefa pedir um detalhe do passado.
3. **Escrever só quando um lote entra na main:** uma entrada de 2 ou 3 linhas no Diário, mais a atualização do "Estado atual". Passos intermediários não entram.
4. **O Diário guarda só as 4 entradas mais novas.** Ao acrescentar uma nova, mover a mais velha para o arquivo morto, em lote, sem pressa.
5. O detalhe de cada etapa fica no README da pasta da etapa em `registro/`, que só se lê quando necessário.
6. **Economia de tokens (Matheus pediu em 11/12):** fazer só o que foi pedido. Não rodar verificação, conferência ou teste extra que Matheus não pediu e que não seja necessário; se ele disser que já conferiu, não conferir de novo. Se ele pedir, fazer. Dúvida pequena: decidir e seguir, sem pergunta. Não reler arquivos já lidos, não listar o repositório inteiro, ler só o trecho que a tarefa precisa. Resposta final curta.
7. **Ao encerrar uma sessão** (por cansaço, limite de créditos ou fim do dia), mesmo sem lote pronto: atualizar "Estado atual" e o bloco "Retomada" abaixo, para outra IA continuar. Se houver trabalho no meio, ele fica commitado no ramo; ramo não terminado entra em "Em andamento".

## Regras de trabalho
- **Ninguém trabalha direto na main.** Cada um usa o próprio ramo: Claude `<assunto>`; ChatGPT `chatgpt/<assunto>`; outra IA `<nome-da-ia>/<assunto>`.
- **Na main só entra PR aprovado por Matheus**, que antes vê a prévia em `https://<ramo>.app-raiz.pages.dev` (no nome do ramo, a barra vira hífen).
- **Não mexer em arquivo que o outro usa:** registrar em "Em andamento" o ramo e os arquivos, e apagar a linha ao terminar. Se o arquivo estiver na lista do outro, parar e avisar Matheus.
- **Divisão padrão:**
  - ChatGPT (e outras IAs): gerar figuras e, quando Matheus pedir, código no próprio ramo. O conector do ChatGPT não sobe imagem: Matheus baixa a figura e anexa no chat do Claude, que guarda em `registro/etapa-9-treino-biblioteca/figuras-chatgpt/` (WebP ou PNG, nome do arquivo = exercício sem acento).
  - Claude: conferir figuras, colocar no app (exercises.js, gerar-figuras-chatgpt.py, sw.js), código em geral, prévias e PRs.
  - Supabase e outras ferramentas (Cloudflare, GitHub, etc.): **qualquer IA pode mexer, desde que Matheus autorize de forma clara naquele pedido** (regra de 11/12). Sem autorização explícita, só leitura. Quem mexer guarda o SQL em `sql/` (quando houver) e registra no Diário o que foi feito (o quê, onde, resultado), para as outras IAs continuarem. Nunca escrever chave, senha ou token em arquivo ou commit.
- **Dados fictícios para ver o resultado:** ao entregar uma tela nova, Claude coloca dados de exemplo na conta de teste `matheusnoem@gmail.com` (id 74e1d03f-08c5-46b1-bcc3-1d99542b814d) e não precisa apagar depois. Nunca na conta principal.
- **Sem rolagem infinita:** toda lista nova mostra um limite (ex.: 7 itens) e um botão "Ver mais" ou paginação. Matheus pediu em 09/12.

## Estado atual (11/12/2026)
- **Treino, biblioteca:** 79 exercícios no app, todos com figura. Listas de 07/12 e 09/12 concluídas (inclui mergulho nas paralelas refeito).
- **ABCDE (09/12):** o modelo e a conta principal de Matheus (matheus9130) usam as variações que ele faz: francês e testa na polia (A e E), rosca scott na máquina (B e E), remada baixa aberta (B). A conta matheusnoem@gmail.com não foi alterada.
- **Revisão de figuras (09/12):** os 6 do Lote A foram corrigidos e estão na main (mergulho nas paralelas, abdutora, agachamento sumô, leg press, cadeira flexora, remada baixa aberta). Faltam, como detalhe e sem urgência, os do Lote B em `registro/etapa-9-treino-biblioteca/PROMPT-CORRECAO-VERMELHO.md`: búlgaro, afundo, stiff, tríceps coice, crucifixo inverso com halteres e supino inclinado (opcionais: supino inclinado com halteres e fly inclinado). Levantamento terra: a da main tem o vermelho certo mas roupa estranha; pedir de costas, com regata e bermuda. Mergulho nas paralelas: na miniatura o vermelho pode parecer ombro.
- **Ideias do Evolua Já (análise em `claude/analise-evolua-ja.md` no projeto do Claude):** na main: 1 (sequência com folga: já existia), 2 (diário com 3 coisas boas e plano se X, então Y), 3 (sono no Diário), 4 (hábitos para largar, seção na página de Hábitos), 5 (evolução por áreas em Conquistas, abaixo do cartão de nível), 6 (lembrete gentil às 21h, só se nada foi registrado; chave no Perfil; função `send-reminders` versão 5 publicada) e 7 (estudos com revisão em 1, 7 e 30 dias; o menu Foco passou a se chamar Estudos). O diário também lembra se os detalhes ficaram abertos ou fechados (neste aparelho). 8 (finanças: cartão com fatura, parcelado e saldo atual e projetado, aba Cartões) também está na main. Falta só a 9, lazer como área e conquista: **Matheus adiou para o futuro** (10/12), sem implementar. Estudos (10/12): tela com abas Hoje, Cronômetro, Matérias e Histórico; matérias com meta semanal; anotação na sessão; sequência de dias; gráfico por semana; área e 8 conquistas de Estudos; estudo agendado com data e hora opcional aparece no Seu dia, junto com os hábitos de hoje. Ideias de estudo ainda não feitas: prova ou entrega com data e contagem regressiva; flashcards com repetição espaçada.
- **Ideias guardadas:** cardio e antebraço abaixo. Cardio e antebraço (rosca de punho, rosca inversa) ainda não existem na biblioteca.
- **API do Raiz (Kafka, PR #36 na main; no ar desde 11/12):** v1 só tarefas e Seu dia, para Kafka e outros agentes que Matheus quiser no futuro. Endpoints GET /v1/health, /v1/day, /v1/tasks, POST /v1/tasks e PATCH /v1/tasks/:id, em `supabase/functions/raiz-api/index.ts`; contrato em `docs/API.md`; tabela `public.api_keys` em `sql/2026-12-10-raiz-api.sql`, uma chave por agente, hash SHA-256, revogação individual. **Aplicado em 11/12:** tabela criada, função `raiz-api` publicada (sem verificação de JWT, a função valida a própria chave), chave `kafka` (escopo tasks, conta principal) gerada e entregue ao Matheus uma única vez (a primeira foi revogada em 11/12 e substituída; versão 2 da função corrige o POST /v1/tasks). Nenhuma outra chave existe. O teste ponta a ponta com a chave ainda falta (ver Retomada).

## Retomada (para qualquer IA continuar)
Matheus cola isto na IA que for continuar: *"Continuação do Raiz. Leia COLABORACAO.md no repositório matheusSfernandes/App-raiz, siga o Estado atual e a seção Retomada. Não trabalhe na main."*
- **Próximo passo:** corrigir, se Matheus quiser, as figuras do Lote B acima (conferir uma a uma, ramo próprio, prévia). Senão, Matheus decide o próximo assunto (checklist do Raiz; Etapa 7, preparar para vender).
- **API do Raiz (Kafka):** no ar, falta só o teste ponta a ponta com a chave (health, criar tarefa de teste, concluir, listar o dia, conferir no app e apagar a tarefa pelo app). O ambiente do Claude não alcança o host do Supabase, então o teste precisa rodar em outro lugar. Nova chave para outro agente só quando Matheus pedir.
- **Quem não tem o Claude:** pode gerar figuras e conferir pelo prompt acima; mudanças no banco (Supabase) qualquer IA aplica se Matheus autorizar, e registra no Diário.
- **Regras de Matheus:** figuras em traço preto sobre fundo branco, mesma pessoa, só o músculo principal em vermelho #D64541; no portal da ABS nunca alterar nada; sem travessões nos textos.

## Em andamento
| Quem | Ramo | Arquivos | Desde |
|---|---|---|---|

## Diário
Formato: `### DD/MM · Quem · ramo`, 2 a 3 linhas.

### 11/12 · Claude · api-raiz (correcoes)
- Chave `kafka` antiga revogada (tinha sido colada no chat) e chave nova gerada, mesmo escopo e conta; só o hash está no banco. Rótulo agora é único só entre chaves ativas (`sql/2026-12-10-raiz-api.sql`). Erro 500 no POST /v1/tasks: `tasks.horizon` é NOT NULL (padrão 'entrada') e a função enviava null; corrigido e função na versão 2. Teste ponta a ponta com a chave nova ainda falta (o ambiente do Claude não alcança o host do Supabase).

### 11/12 · Claude · api-raiz (deploy)
- SQL `sql/2026-12-10-raiz-api.sql` aplicado (tabela `public.api_keys`, RLS sem política). Chave `kafka`, escopo tasks, conta principal: só o hash SHA-256 foi gravado; o valor foi mostrado uma única vez ao Matheus. Função `raiz-api` publicada (versão 1, ACTIVE, verify_jwt desligado). Ajuste no roteador: ignora o prefixo `/raiz-api` do caminho e procura `/v1`.
- **Falta:** teste ponta a ponta com a chave. O ambiente do Claude não alcança o host do Supabase, então ainda não foi feito. Matheus roda os comandos de teste (ou libera o host) e apaga a tarefa de teste pelo app.

### 10/12 · Kafka · kafka/api-raiz
- PR #36 aberta, não mergeada: API v1 só tarefas e Seu dia (GET /v1/health, /v1/day, /v1/tasks, POST /v1/tasks, PATCH /v1/tasks/:id). Chave por agente em `public.api_keys`, hash SHA-256, revogação individual. Arquivos: `supabase/functions/raiz-api/index.ts`, `docs/API.md`, `sql/2026-12-10-raiz-api.sql` (não aplicado).
- PR aprovada e mergeada na main (merge feaab0a). Aplicação no Supabase registrada na entrada de 11/12 abaixo.

### 09/12 · Claude · evolua-4 a evolua-7
- PRs #28 a #31 na main: hábitos para largar, evolução por áreas, lembrete das 21h e estudos com revisão. SQL em `sql/2026-12-09-*.sql`; dados de exemplo na conta de teste matheusnoem. Menu Foco renomeado para Estudos.
