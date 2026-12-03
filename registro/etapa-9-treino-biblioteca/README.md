# Etapa 9, Treino: biblioteca de exercícios e ilustrações (em andamento)

Checklist: linha 54.

## Decisões (03/12/2026)
- Desenhos próprios em traço e figuras do Gemini descartados: imprecisos.
- Ilustrações: pacote Workout Guide (github.com/bryllim/workout-guide, pasta packages/workout-guide/assets/<slug>/frame-1..3.svg), base Everkinetic. Licença CC BY-SA 4.0: uso comercial permitido; dar crédito no app (ex: Perfil, "Ilustrações: Workout Guide e Everkinetic, CC BY-SA 4.0") e indicar que foram modificadas.
- Os SVGs vêm com fill="#fff": trocar por currentColor para seguir o tema.
- Músculo trabalhado em vermelho (#D64541, opacidade .72, cantos arredondados), polígono inserido logo após a tag <svg> para ficar por baixo do traço. Aprovado por Matheus no teste com Supino reto, Puxada aberta e Leg press (2-teste-vermelho-aprovado.png; polígonos em teste-vermelho.py, coordenadas no viewBox 512).
- Visual dos cards aprovado (1-previa-cards.png, gerado por previa-app.py).

## Mapeamento dos 40 exercícios
Em mapa-40-exercicios.py (nome no Raiz, slug no Workout Guide). Aproximados: Remada aberta (chest-supported-row), Stiff (romanian-deadlift), Afundo (forward-lunge, sem halteres).

## Ajustes pendentes
- Escolher em cada exercício o quadro (1, 2 ou 3) que mostra o esforço.
- Recortar o viewBox em volta da pessoa para a figura ocupar o quadro.
- Supino reto: desenho original com encosto um pouco levantado; avisar Matheus.
