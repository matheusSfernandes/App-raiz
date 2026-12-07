# Figuras novas do Treino (ChatGPT, 07/12/2026)

Geradas por Matheus no ChatGPT para substituir as 40 figuras do pacote Workout Guide (Everkinetic). Pelos termos da OpenAI, as imagens geradas pertencem a quem gerou e podem ser usadas comercialmente.
Recebidas em imagens_exercicios.zip (70 imagens, a maioria em 2 opções); escolhidas 38, salvas aqui em WebP 1024 px (cerca de 46 KB cada). Nome do arquivo = exercício.

Estilo: traço preto em fundo branco, a mesma pessoa (cabelo curto, rosto sem traços, regata e bermuda) e o músculo principal em vermelho chapado (#D64541). O texto fixo e os pedidos estão no chat de 07/12.

## Faltam (refazer no ChatGPT)
- **Fly**: todas as versões vieram de cima e parecem a pessoa sentada; pedir de LADO, deitado no banco reto, cotovelos levemente flexionados.
- **Abdutora**: o vermelho veio na parte interna da coxa (adutores); o certo é a lateral do quadril (glúteo médio).

## Para trocar no app (próximo passo, num ramo próprio)
- Hoje as figuras estão em src/lib/exerciseFigures.js (chave `fig` em src/lib/exercises.js).
- Recortar a margem branca, gerar tamanhos para a figurinha e para a ficha, e guardar para funcionar sem internet.
- Tema escuro: traço preto em fundo branco não segue o tema. Opções: figura sobre um cartão claro nos dois temas, ou filtro invert(1) hue-rotate(180deg) no escuro (o vermelho continua vermelho). Decidir na prévia.
- Créditos: tirar Workout Guide/Everkinetic de Perfil quando nenhuma figura antiga sobrar.
- Depois: variações novas (Voador/peck deck e a lista enviada no chat), no mesmo estilo.
