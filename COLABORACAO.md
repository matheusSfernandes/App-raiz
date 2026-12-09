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

## Estado atual (09/12/2026)
- **Treino, biblioteca:** 66 exercícios no app. As 23 variações da lista de 07/12 e as 4 da lista original de Matheus estão na main (PRs #9 a #13 e #15). Lista de figuras concluída.
- **ABCDE (09/12):** o modelo e a conta principal de Matheus (matheus9130) usam as variações que ele faz: francês e testa na polia (A e E), rosca scott na máquina (B e E), remada baixa aberta (B). A conta matheusnoem@gmail.com não foi alterada.
- **Ideias guardadas:** mergulho-paralelas com o vermelho melhor posicionado (hoje na parte de trás do ombro).

## Retomada (para qualquer IA continuar)
Matheus cola isto na IA que for continuar: *"Continuação do Raiz. Leia COLABORACAO.md no repositório matheusSfernandes/App-raiz, siga o Estado atual e a seção Retomada. Não trabalhe na main."*
- **Próximo passo:** Matheus gera no ChatGPT 13 figuras (refazer `mergulho-paralelas` e 12 novas) e anexa. Conferir, colocar no app em ramo próprio com prévia e PR. Prompts por lote em `registro/etapa-9-treino-biblioteca/PROMPT-NOVAS-FIGURAS.md`.
- **Quem não tem o Claude:** pode gerar figuras e conferir pelo prompt acima; mudanças no banco (Supabase) só o Claude aplica.
- **Regras de Matheus:** figuras em traço preto sobre fundo branco, mesma pessoa, só o músculo principal em vermelho #D64541; no portal da ABS nunca alterar nada; sem travessões nos textos.

## Em andamento
| Quem | Ramo | Arquivos | Desde |
|---|---|---|---|

## Diário
Formato: `### DD/MM · Quem · ramo`, 2 a 3 linhas.

### 09/12 · Claude · treino-abcde-variacoes
- PR #16 na main: ABCDE com as variações na polia, na máquina e remada baixa aberta; conta principal de Matheus atualizada pelo SQL `sql/2026-12-09-abcde-variacoes-conta-matheus.sql` (histórico de cargas renomeado junto).

### 09/12 · Claude · treino-variacoes-6
- Lote 5 juntado na main (PR #15): tríceps francês e testa na polia, rosca scott na máquina e remada baixa aberta. 66 exercícios. ABCDE intacto.

### 09/12 · Claude · colaboracao-enxuto
- COLABORACAO.md enxuto: regras de economia, "Estado atual" no topo, diário com as 4 entradas mais novas. Histórico antigo movido para `registro/COLABORACAO-ARQUIVO.md`.

