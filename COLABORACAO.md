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
- **Treino, biblioteca:** 62 exercícios no app. As 23 variações da lista de 07/12 estão na main (PRs #9 a #13).
- **Em preparo:** 3 figuras novas, `triceps-frances-polia`, `triceps-testa-polia` e `rosca-scott-maquina`, e `remada-baixa-aberta`. O ChatGPT está gerando; depois Claude confere e coloca num ramo com prévia.
- **Decidido por Matheus (09/12):** o modelo ABCDE já é o treino dele e fica como está (nomes genéricos: Tríceps francês, Tríceps testa, Rosca scott, Remada aberta). As figuras novas entram na biblioteca só como variações, com nome próprio (ex.: Tríceps francês na polia), para quem quiser montar o treino assim. Nenhuma troca no ABCDE.
- **Ideias guardadas:** mergulho-paralelas com o vermelho melhor posicionado (hoje na parte de trás do ombro).

## Retomada (para qualquer IA continuar)
Matheus cola isto na IA que for continuar: *"Continuação do Raiz. Leia COLABORACAO.md no repositório matheusSfernandes/App-raiz, siga o Estado atual e a seção Retomada. Não trabalhe na main."*
- **Próximo passo:** Matheus anexa as figuras geradas no ChatGPT (`triceps-frances-polia`, `triceps-testa-polia`, `rosca-scott-maquina`, e `remada-baixa-aberta`, que ele quer como variação). Conferir, colocar no app em ramo próprio com prévia e abrir PR. Prompt de geração e passo a passo em `registro/etapa-9-treino-biblioteca/PROMPT-FIGURAS-PENDENTES.md`.
- **Quem não tem o Claude:** pode gerar figuras e conferir pelo prompt acima; mudanças no banco (Supabase) só o Claude aplica.
- **Regras de Matheus:** figuras em traço preto sobre fundo branco, mesma pessoa, só o músculo principal em vermelho #D64541; no portal da ABS nunca alterar nada; sem travessões nos textos.

## Em andamento
| Quem | Ramo | Arquivos | Desde |
|---|---|---|---|
| Claude | colaboracao-enxuto | COLABORACAO.md, registro/COLABORACAO-ARQUIVO.md, registro/etapa-9-treino-biblioteca/PROMPT-FIGURAS-PENDENTES.md | 09/12 (PR #14 aguardando aprovação) |

## Diário
Formato: `### DD/MM · Quem · ramo`, 2 a 3 linhas.

### 09/12 · Claude · colaboracao-enxuto
- COLABORACAO.md enxuto: regras de economia, "Estado atual" no topo, diário com as 4 entradas mais novas. Histórico antigo movido para `registro/COLABORACAO-ARQUIVO.md`.

### 09/12 · Claude · treino-variacoes-5
- Lote 4 juntado na main: as 23 variações estão no app (62 exercícios). Matheus mandou a lista original; faltam 4 figuras, prompt entregue para o ChatGPT.

### 09/12 · Claude · treino-variacoes-4
- Lote 3 juntado na main (19 de 23). mergulho-paralelas aceito com ressalva no vermelho.

### 07/12 · Claude · treino-variacoes-3
- Lotes 1 e 2 publicados (PRs #10 e #11). Séries antigas "Fly" da conta de Matheus renomeadas para "Voador".
