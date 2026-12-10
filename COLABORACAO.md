# Raiz: trabalho conjunto entre Claude, ChatGPT e outras IAs

Matheus usa mais de uma IA no mesmo repositório. Uma não lê a memória da outra, então **este arquivo é o único canal entre elas**. Ele é curto de propósito, para custar poucos tokens.

## Como usar (economia de tokens)
1. **Ler este arquivo uma vez, no começo da sessão.** Não reler durante o trabalho, a não ser que Matheus avise que outra IA mexeu no meio.
2. **Não ler o arquivo morto** (`registro/COLABORACAO-ARQUIVO.md`) nem os READMEs de `registro/`, salvo se a tarefa pedir um detalhe do passado.
3. **Escrever só quando um lote entra na main:** uma entrada de 2 ou 3 linhas no Diário, mais a atualização do "Estado atual". Passos intermediários não entram.
4. **O Diário guarda só as 4 entradas mais novas.** Ao acrescentar uma nova, mover a mais velha para o arquivo morto, em lote, sem pressa.
5. O detalhe de cada etapa fica no README da pasta da etapa em `registro/`, que só se lê quando necessário.
6. **Ao encerrar uma sessão** (por cansaço, limite de créditos ou fim do dia), mesmo sem lote pronto: atualizar "Estado atual" e o bloco "Retomada" abaixo, para outra IA continuar. Se houver trabalho no meio, ele fica commitado no ramo; ramo não terminado entra em "Em andamento".

## Regras de trabalho
- **Ninguém trabalha direto na main.** Cada um usa o próprio ramo: Claude `<assunto>`; ChatGPT `chatgpt/<assunto>`; outra IA `<nome-da-ia>/<assunto>`.
- **Na main só entra PR aprovado por Matheus**, que antes vê a prévia em `https://<ramo>.app-raiz.pages.dev` (no nome do ramo, a barra vira hífen).
- **Não mexer em arquivo que o outro usa:** registrar em "Em andamento" o ramo e os arquivos, e apagar a linha ao terminar. Se o arquivo estiver na lista do outro, parar e avisar Matheus.
- **Divisão padrão:**
  - ChatGPT (e outras IAs): gerar figuras e, quando Matheus pedir, código no próprio ramo. O conector do ChatGPT não sobe imagem: Matheus baixa a figura e anexa no chat do Claude, que guarda em `registro/etapa-9-treino-biblioteca/figuras-chatgpt/` (WebP ou PNG, nome do arquivo = exercício sem acento).
  - Claude: conferir figuras, colocar no app (exercises.js, gerar-figuras-chatgpt.py, sw.js), código em geral, prévias e PRs.
  - Supabase: só Claude aplica mudanças, com o SQL guardado em `sql/`. As outras IAs só leem.
- **Dados fictícios para ver o resultado:** ao entregar uma tela nova, Claude coloca dados de exemplo na conta de teste `matheusnoem@gmail.com` (id 74e1d03f-08c5-46b1-bcc3-1d99542b814d) e não precisa apagar depois. Nunca na conta principal.
- **Sem rolagem infinita:** toda lista nova mostra um limite (ex.: 7 itens) e um botão "Ver mais" ou paginação. Matheus pediu em 09/12.

## Estado atual (09/12/2026)
- **Treino, biblioteca:** 79 exercícios no app, todos com figura. Listas de 07/12 e 09/12 concluídas (inclui mergulho nas paralelas refeito).
- **ABCDE (09/12):** o modelo e a conta principal de Matheus (matheus9130) usam as variações que ele faz: francês e testa na polia (A e E), rosca scott na máquina (B e E), remada baixa aberta (B). A conta matheusnoem@gmail.com não foi alterada.
- **Revisão de figuras (09/12):** os 6 do Lote A foram corrigidos e estão na main (mergulho nas paralelas, abdutora, agachamento sumô, leg press, cadeira flexora, remada baixa aberta). Faltam, como detalhe e sem urgência, os do Lote B em `registro/etapa-9-treino-biblioteca/PROMPT-CORRECAO-VERMELHO.md`: búlgaro, afundo, stiff, tríceps coice, crucifixo inverso com halteres e supino inclinado (opcionais: supino inclinado com halteres e fly inclinado). Levantamento terra: a da main tem o vermelho certo mas roupa estranha; pedir de costas, com regata e bermuda. Mergulho nas paralelas: na miniatura o vermelho pode parecer ombro.
- **Ideias do Evolua Já (análise em `claude/analise-evolua-ja.md` no projeto do Claude):** na main: 1 (sequência com folga: já existia), 2 (diário com 3 coisas boas e plano se X, então Y), 3 (sono no Diário), 4 (hábitos para largar, seção na página de Hábitos), 5 (evolução por áreas em Conquistas, abaixo do cartão de nível), 6 (lembrete gentil às 21h, só se nada foi registrado; chave no Perfil; função `send-reminders` versão 5 publicada) e 7 (estudos com revisão em 1, 7 e 30 dias; o menu Foco passou a se chamar Estudos). O diário também lembra se os detalhes ficaram abertos ou fechados (neste aparelho). 8 (finanças: cartão com fatura, parcelado e saldo atual e projetado, aba Cartões) também está na main. Falta só a 9, lazer como área e conquista: **Matheus adiou para o futuro** (10/12), sem implementar. Estudos (10/12): tela com abas Hoje, Cronômetro, Matérias e Histórico; matérias com meta semanal; anotação na sessão; sequência de dias; gráfico por semana; área e 8 conquistas de Estudos; estudo agendado com data e hora opcional aparece no Seu dia, junto com os hábitos de hoje. Ideias de estudo ainda não feitas: prova ou entrega com data e contagem regressiva; flashcards com repetição espaçada.
- **Ideias guardadas:** cardio e antebraço abaixo. Cardio e antebraço (rosca de punho, rosca inversa) ainda não existem na biblioteca.

## Retomada (para qualquer IA continuar)
Matheus cola isto na IA que for continuar: *"Continuação do Raiz. Leia COLABORACAO.md no repositório matheusSfernandes/App-raiz, siga o Estado atual e a seção Retomada. Não trabalhe na main."*
- **Próximo passo:** corrigir, se Matheus quiser, as figuras do Lote B acima (conferir uma a uma, ramo próprio, prévia). Senão, Matheus decide o próximo assunto (checklist do Raiz; Etapa 7, preparar para vender).
- **Quem não tem o Claude:** pode gerar figuras e conferir pelo prompt acima; mudanças no banco (Supabase) só o Claude aplica.
- **Regras de Matheus:** figuras em traço preto sobre fundo branco, mesma pessoa, só o músculo principal em vermelho #D64541; no portal da ABS nunca alterar nada; sem travessões nos textos.

## Em andamento
| Quem | Ramo | Arquivos | Desde |
|---|---|---|---|
| Kafka | kafka/api-raiz | supabase/functions/raiz-api/index.ts, docs/API.md, sql/2026-12-10-raiz-api.sql | 10/12 |

## Diário
Formato: `### DD/MM · Quem · ramo`, 2 a 3 linhas.

### 09/12 · Claude · evolua-4 a evolua-7
- PRs #28 a #31 na main: hábitos para largar, evolução por áreas, lembrete das 21h e estudos com revisão. SQL em `sql/2026-12-09-*.sql`; dados de exemplo na conta de teste matheusnoem. Menu Foco renomeado para Estudos.

### 10/12 · Claude · evolua-8-financas e estudos-completo
- PRs #33 e #34 na main: Finanças com cartão, fatura, parcelas e saldo projetado (`sql/2026-12-10-financas-cartao-parcelado.sql`); Estudos com abas, matérias, anotação, sequência, gráfico, conquistas e Seu dia com hábitos e estudos agendados (`sql/2026-12-10-estudos-materias.sql`). Notas internas `study:`/`plan:`/`planned:` das tarefas ficam escondidas na Rotina. Dados de exemplo na conta matheusnoem.

### 09/12 · Claude · evolua-2-diario-gratidao
- Diário ganhou 3 coisas boas, plano se X, então Y e sono (dormi/acordei, média de 7 noites, regularidade), com botão e cartões novos. SQL em `sql/2026-12-09-diario-*.sql`. Lista do diário no Histórico com Ver mais. Dados de exemplo na conta de teste matheusnoem.

### 09/12 · Claude · treino-figuras-corrigidas-2
- PR #23 na main: figuras corrigidas de abdutora, agachamento sumô, remada baixa aberta, leg press, cadeira flexora e mergulho nas paralelas. Lote B (detalhes) e levantamento terra de costas ficam pendentes, sem urgência.
