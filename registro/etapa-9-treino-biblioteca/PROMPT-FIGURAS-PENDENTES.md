# Prompt das figuras pendentes (09/12/2026)

Para colar no ChatGPT. Depois de gerar, Matheus baixa e anexa a figura em qualquer IA que for conferir (Claude, Muse etc.). Nome do arquivo = o que vem antes dos dois pontos.

```
Contexto fixo (vale para todas as figuras):
Ilustração de exercício de academia em traço preto sobre fundo branco puro, estilo ícone limpo, sem sombras, sem texto, sem logotipo. Sempre a mesma pessoa: homem de cabelo curto, rosto sem traços (sem olhos, nariz ou boca), regata e bermuda. Só o músculo principal do exercício pintado em vermelho chapado #D64541; todo o resto sem cor. Corpo inteiro e aparelho inteiros na imagem, com margem. Formato quadrado. Proporções e posição do corpo realistas, com o aparelho desenhado como é na academia. Gere 2 opções de cada.

Pedidos:

1) triceps-frances-polia: Tríceps francês na polia. Em pé, de costas para a polia baixa, um pé levemente à frente. Segura a corda com as duas mãos atrás da cabeça, cabo passando por trás das costas. Cotovelos apontando para cima, perto da cabeça, braços estendendo acima da cabeça. Vista de lado. Vermelho só no tríceps (parte de trás do braço).

2) triceps-testa-polia: Tríceps testa na polia. Em pé, de costas para a polia alta, passada à frente (um pé na frente, outro atrás), tronco inclinado para a frente. Segura a corda atrás da cabeça, cotovelos apontando para a frente na altura da cabeça, estendendo os braços para a frente e para cima. Cabo saindo da polia alta por cima do ombro. Vista de lado. Vermelho só no tríceps.

3) rosca-scott-maquina: Rosca scott na máquina. Sentado na máquina scott, parte de trás dos braços apoiada na almofada inclinada, mãos nos pegadores com as palmas para cima, cotovelos dobrados no meio do movimento. Vista de lado. Vermelho só no bíceps.

4) remada-baixa-aberta (só se Matheus confirmar que faz essa): Remada baixa com pegada aberta. Sentado no banco da polia baixa, pés apoiados na plataforma, joelhos levemente dobrados, tronco reto. Segura uma barra reta longa com pegada aberta (mãos mais afastadas que os ombros), puxando até o peito com os cotovelos abertos para os lados. Vista de lado, levemente de trás. Vermelho na parte alta das costas (entre as escápulas) e na parte de trás do ombro.
```

## Como conferir cada figura
Estilo (traço preto, fundo branco, mesma pessoa), só o músculo principal em vermelho, e coerência real: aparelho, apoio do corpo, posição, pegada, vista. Se precisar refazer, avisar Matheus e mandar o prompt de correção.

## Para colocar no app (quem for o Claude)
Ramo próprio, figura em `figuras-chatgpt/` (WebP), ficha em `exercises.js` (nome, grupo, equipamento, 2 ou 3 dicas, apelidos), `exerciseFigures.js`, `gerar-figuras-chatgpt.py`, `sw.js`; prévia; PR. Marcar o item em VARIACOES-PENDENTES.md.
