# Correção do vermelho nas figuras (revisão de 09/12/2026)

12 figuras com o vermelho no lugar errado, apontadas por Matheus. A posição do corpo e do aparelho está certa em quase todas; o que muda é só a mancha vermelha. Matheus cola o lote no ChatGPT, baixa as figuras e anexa em qualquer IA que for conferir e colocar no app (ramo próprio, prévia, PR). Nome do arquivo = o que vem antes dos dois pontos (sobrescreve a figura atual). Depois de trocar: `gerar-figuras-chatgpt.py <nomes>`.

Regra reforçada: UM músculo vermelho por figura, uma mancha grande e visível (precisa aparecer na miniatura de 160px), nunca escondida atrás de braço ou barra. Se o músculo estiver coberto pelo corpo, vire o ângulo da câmera até ele ficar à vista.

## Contexto fixo (colar no começo de cada lote)
```
Ilustração de exercício de academia em traço preto sobre fundo branco puro, estilo ícone limpo, sem sombras, sem texto, sem logotipo. Sempre a mesma pessoa: homem de cabelo curto PRETO preenchido, rosto sem traços (sem olhos, nariz ou boca), regata e bermuda. Pinte de vermelho chapado #D64541 UM ÚNICO músculo, o indicado, em uma mancha grande, bem visível e bem delimitada no contorno do músculo. Nenhum outro vermelho em lugar nenhum da imagem. Todo o resto sem cor. Corpo inteiro e aparelho inteiros na imagem, com margem. Formato quadrado. Gere 2 opções de cada.
```

## Lote A: erros de músculo (6)
```
1) mergulho-paralelas: Mergulho nas paralelas, vista de lado, mesma pose da versão atual (apoiado nas barras, tronco levemente inclinado, braços dobrados, pernas dobradas para trás). Vermelho SOMENTE no tríceps, a parte de trás do braço entre o ombro e o cotovelo. Ombro, peito e costas sem cor.

2) abdutora: Cadeira abdutora, vista de frente, mesma pose da versão atual (sentado, pernas abertas contra os apoios). Vermelho SOMENTE no glúteo lateral, a região na lateral externa do quadril, acima da lateral da coxa. A parte interna da coxa e a virilha sem cor.

3) agachamento-sumo: Agachamento sumô com halter entre as pernas, vista de frente, mesma pose da versão atual (pés bem abertos, pontas dos pés para fora). Vermelho SOMENTE no quadríceps (frente da coxa) das duas pernas. Parte interna da coxa, glúteo e quadril sem cor.

4) leg-press: Leg press 45 graus, vista de lado, mesma pose da versão atual. Vermelho SOMENTE no quadríceps, a frente da coxa, entre o quadril e o joelho. Glúteo, quadril e parte interna da coxa sem cor.

5) cadeira-flexora: Cadeira flexora sentado, vista de lado, mesma pose da versão atual. Vermelho SOMENTE no posterior da coxa, a parte de baixo e de trás da coxa em toda a extensão, do quadril até atrás do joelho, em uma mancha larga (não uma faixa fina). Frente da coxa sem cor.

6) remada-baixa-aberta: Remada baixa aberta na polia com barra larga, vista de lado e levemente por trás para mostrar as costas. Tronco ereto, barra puxada até o abdômen, cotovelos abertos. Vermelho SOMENTE no dorsal, a parte larga das costas ao lado e abaixo da omoplata. Ombros e parte alta das costas sem cor.
```

## Lote B: manchas extras e vermelho que some (6)
```
7) agachamento-bulgaro: Agachamento búlgaro com halteres, vista de lado, mesma pose da versão atual. Vermelho SOMENTE no quadríceps da perna da frente. Sem segunda mancha no quadril ou glúteo.

8) afundo: Afundo com halteres, vista de lado, mesma pose da versão atual. Vermelho SOMENTE no quadríceps da perna da frente. Sem segunda mancha no quadril ou na parte interna da coxa.

9) stiff: Stiff com barra, vista de lado, mesma pose da versão atual (joelhos quase estendidos, tronco inclinado à frente, barra perto das pernas). Vermelho SOMENTE no posterior da coxa (parte de trás da coxa). Glúteo sem cor.

10) triceps-coice: Tríceps coice com halter, vista de lado, mesma pose da versão atual (um joelho e uma mão no banco, braço de trabalho estendido para trás). Vermelho SOMENTE no tríceps, a parte de trás do braço de trabalho entre o ombro e o cotovelo. Ombro e costas sem cor.

11) crucifixo-inverso-halteres: Crucifixo inverso com halteres, mesma pose da versão atual (tronco inclinado, braços abertos para os lados). Vermelho SOMENTE na parte de trás do deltoide de um dos ombros, em uma mancha única. Nenhum fragmento vermelho solto no outro ombro ou na nuca.

12) supino-inclinado: Supino inclinado com barra, vista de lado levemente de frente, banco inclinado a 30 graus. Vermelho SOMENTE no peitoral superior, em mancha larga e bem visível sobre a parte alta do peito, não escondida atrás do braço ou da barra (gire o ângulo para o peito aparecer).
```

## Opcional: mesmo problema em menor grau (miniatura some)
`supino-inclinado-halteres` e `fly-inclinado`: pedir de novo com a mesma instrução do item 12 (mancha larga no peitoral superior, à vista).

## Conferência (quem colocar no app)
Para cada figura: um só vermelho, no músculo certo, visível em 160px, cabelo preenchido de preto. Se vier errada, avisar Matheus e mandar o prompt de correção.
