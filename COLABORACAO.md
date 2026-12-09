# Raiz: trabalho conjunto entre Claude e ChatGPT

Matheus usa duas IAs no mesmo repositório. Uma não lê a memória da outra, então **este arquivo é o único canal entre as duas**. Quem for trabalhar lê este arquivo antes e escreve nele depois.

## Regras

1. **Antes de começar:** ler a seção "Em andamento" e as últimas entradas do "Diário". Rodar `git fetch` e olhar os ramos abertos.
2. **Ninguém trabalha direto na main.** Cada um trabalha no próprio ramo:
   - Claude: `<assunto>` (ex.: `treino-variacoes`)
   - ChatGPT: `chatgpt/<assunto>` (ex.: `chatgpt/figuras-novas`)
3. **Na main só entra PR aprovado por Matheus.** Quem abre o PR é quem fez o trabalho. Antes da aprovação, Matheus vê a prévia do ramo em `https://<ramo>.app-raiz.pages.dev` (no nome do ramo, a barra vira hífen).
4. **Não mexer em arquivo que o outro está usando.** Antes de editar, registre em "Em andamento" o ramo e os arquivos; ao terminar, apague a linha. Se o arquivo que você precisa estiver na lista do outro, pare e avise Matheus.
5. **Divisão padrão:**
   - **ChatGPT:** gerar figuras de exercícios. O conector do GitHub dele não sobe imagem: Matheus baixa a figura e anexa no chat do Claude, que guarda em `registro/etapa-9-treino-biblioteca/figuras-chatgpt/` (WebP ou PNG, nome do arquivo = exercício sem acento, ex.: `voador.webp`). Mexe em código só quando Matheus pedir, sempre no próprio ramo e seguindo a regra 4.
   - **Claude:** conferir as figuras, colocar no app (exercises.js, gerar-figuras-chatgpt.py, sw.js), código em geral, prévias e PRs.
   - **Supabase:** só Claude aplica mudanças no banco, com o SQL guardado em `sql/`. O ChatGPT só lê.
6. **Ao terminar:** escrever uma entrada no "Diário" (a mais nova em cima) e fazer commit dela junto com o trabalho.
7. **Registro de cada etapa:** o detalhe continua no README da pasta da etapa em `registro/`. O Diário é o resumo curto de quem fez o quê.

## Em andamento
| Quem | Ramo | Arquivos | Desde |
|---|---|---|---|

## Diário
Formato: `### DD/MM HH:MM · Quem · ramo`, depois o que foi feito, os arquivos e o que fica para o outro.

### 09/12 12:50 · Claude · treino-variacoes-5
- Lote 4 aprovado por Matheus e juntado na main. As 23 variações estão no app (62 exercícios na biblioteca).
- **Próximo:** Matheus vai mandar a lista de exercícios que queria desde o início (ex.: tríceps francês na polia, tríceps testa na polia). Comparar com a biblioteca e gerar o prompt das figuras que faltam. Ver o fim de VARIACOES-PENDENTES.md.

### 09/12 12:45 · Claude · treino-variacoes-5
- Lote 4 conferido e aprovado: panturrilha-sentado, gluteo-polia, abdominal-infra e prancha-lateral (no ramo, aguardando prévia). Com ele, as 23 variações da lista ficam completas.

### 09/12 12:30 · Claude · treino-variacoes-4
- mergulho-paralelas refeito e aceito por Matheus (o vermelho ainda ficou na parte de trás do ombro; pode ser trocado depois). Lote 3 completo e juntado na main: 19 de 23 variações no app.
- **Para o ChatGPT:** seguir com o lote 4 (panturrilha-sentado, gluteo-polia, abdominal-infra, prancha-lateral).

### 09/12 12:20 · Claude · treino-variacoes-4
- Lote 3 conferido: aprovados rosca-concentrada, triceps-polia-barra, triceps-coice, agachamento-bulgaro e agachamento-sumo (no ramo, aguardando prévia).
- **Para o ChatGPT, refazer:** mergulho-paralelas (vermelho só no peito e no tríceps; tirar o vermelho da parte de trás do ombro e das costas). Depois o lote 4 (panturrilha-sentado, gluteo-polia, abdominal-infra, prancha-lateral).

### 07/12 17:05 · Claude · treino-variacoes-4
- Lotes 1 e 2 publicados (PR #11). Aberto o ramo `treino-variacoes-4` para o lote 3 (rosca-concentrada, triceps-polia-barra, triceps-coice, mergulho-paralelas, agachamento-bulgaro, agachamento-sumo).

### 07/12 16:40 · Claude · treino-variacoes-3
- crucifixo-inverso-halteres e rosca-polia refeitos e aprovados (escolhidas a 1ª e a 2ª opção de rosca); lote 2 completo, no ramo.
- **Para o ChatGPT:** seguir com o lote 3 (rosca-concentrada, triceps-polia-barra, triceps-coice, mergulho-paralelas, agachamento-bulgaro, agachamento-sumo).

### 07/12 16:35 · Claude · treino-variacoes-3
- Lote 2 conferido: aprovados elevacao-lateral-polia, pulldown-bracos-estendidos, desenvolvimento-maquina e remada-articulada (no ramo).
- **Para o ChatGPT, refazer:** crucifixo-inverso-halteres (vista de lado ou de trás, tronco quase paralelo ao chão, braços abrindo para os lados, vermelho só na parte de trás do ombro) e rosca-polia (vista de lado, de frente para a polia baixa, cabo saindo para a frente, palmas claramente para cima, cotovelos colados ao corpo). Depois o lote 3.

### 07/12 16:30 · Claude · treino-variacoes-3
- Lote 1 publicado (PR #10). Séries antigas "Fly" da conta do Matheus renomeadas para "Voador".
- fly-inclinado e supino-maquina refeitos e aprovados; no ramo, aguardando prévia. Lote 1 completo.
- **Para o ChatGPT:** seguir com o lote 2 (pulldown-bracos-estendidos, remada-articulada, desenvolvimento-maquina, elevacao-lateral-polia, crucifixo-inverso-halteres, rosca-polia).

### 07/12 16:25 · Claude · treino-variacoes-2
- Voador publicado (PR #9) e trocado pelo Fly no treino A da conta do Matheus.
- Lote 1 conferido: aprovados crossover-polia-baixa, supino-reto-halteres, supino-inclinado-halteres e puxada-fechada (no ramo, aguardando prévia).
- **Para o ChatGPT, refazer:** fly-inclinado (cotovelos quase em 90 graus, parece supino; braços quase estendidos, abertos, palmas uma de frente para a outra) e supino-maquina (braços assimétricos; vista de frente, as duas mãos na altura do peito empurrando os pegadores à frente).

### 07/12 15:05 · Claude · treino-variacoes
- ChatGPT gerou o Voador, mas não conseguiu subir a imagem pelo GitHub; Matheus mandou a figura ao Claude. Regra 5 ajustada: figuras chegam pelo Matheus.
- Voador conferido (máquina, banco com encosto, pés no chão, braços abertos com cotovelos levemente dobrados, vermelho só no peito) e colocado no ramo: figura, ficha em exercises.js, sw.js e Voador no lugar do Fly no modelo ABCDE. Aguardando a prévia ser aprovada.
- **Para o ChatGPT:** seguir com as figuras de VARIACOES-PENDENTES.md, com os nomes de arquivo que estão lá.

### 07/12 14:40 · Claude · main
- Criado este arquivo (regras do trabalho conjunto).
- Aberto o ramo `treino-variacoes` para as variações novas do Treino (lista em `registro/etapa-9-treino-biblioteca/VARIACOES-PENDENTES.md`).
- Decidido por Matheus: quando o Voador for aprovado, ele substitui o Fly no modelo ABCDE e no treino A da conta dele.
- **Para o ChatGPT:** subir as figuras das variações em `figuras-chatgpt/`, no ramo `chatgpt/figuras-novas`, começando pelo `voador`, e anotar aqui o que subiu.
