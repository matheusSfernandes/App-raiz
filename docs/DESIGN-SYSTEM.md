# Raiz | Manual oficial de design

**Referência obrigatória para criar, alterar e revisar interfaces.** Esta edição consolida as decisões aprovadas até o Lote 4C no ramo `chatgpt/refinamento-visual`. A referência visual é o código de `82199a7`. O registro do lote termina em `921ff98`.

O Raiz ajuda a organizar o dia e acompanhar hábitos, tarefas e objetivos. A pessoa deve reconhecer onde está, entender o que mudou e encontrar a próxima ação sem pressão. A identidade é adulta, minimalista e autoral. O broto, a tipografia e o uso contido do verde dão unidade aos módulos.

## Como aplicar o manual

- **Obrigatório.** Preserve os padrões abaixo e as decisões de Matheus. Consulte a implementação antes de introduzir componentes. Toda revisão deve aplicar o checklist ao final.
- **Recomendação.** Quando houver mais de uma composição compatível, prefira a que reduz passos, facilita o alcance no celular e mantém juntos os dados necessários à decisão.
- **Exceção.** Registre a condição, a razão, o impacto e a validação. Uma exceção existente só vale naquele contexto. Qualquer proposta que altere ou contrarie o padrão exige aprovação explícita de Matheus antes da execução. Atualize o manual junto com a implementação aprovada.

As [telas da Etapa 6](2-telas.md) e as seções visuais do [guia de design e deploy](3-design-e-deploy.md) são históricas. Para a interface atual, prevalece este manual. Se o código divergir, identifique a diferença na revisão e preserve o comportamento até uma decisão autorizada.

### Origem das decisões

| Lote | Decisão preservada |
|---|---|
| 1 | Paleta semântica, contraste, superfícies, espaçamento, foco e ações destrutivas distintas |
| 2 | Limites por módulo, grades conforme o espaço disponível, calendário limitado e gráfico de estudos ampliado |
| 3 | Rótulos persistentes, alvos de toque, calendário operável por teclado e foco na ficha de exercício |
| 3.1 | Alinhamento de dias, autenticação por teclado, identificação de página e seleção, abas e opções de cor acessíveis |
| 4A | Prioridade de ações, abas sublinhadas, seletores locais, indicadores, vazios e Perfil em modo de consulta |
| 4B | Composição por dispositivo nos dez módulos, ergonomia e marcador de hora restrito à régua de Seu dia |
| 4C | Selo aberto, níveis botânicos, folhas estreitas, SVG linear, mensagens contextuais e transições de estado |

### Referências e limites

Aplique as [Human Interface Guidelines da Apple](https://developer.apple.com/design/human-interface-guidelines/) como orientação de experiência. Consulte também [acessibilidade](https://developer.apple.com/design/human-interface-guidelines/accessibility), [layout](https://developer.apple.com/design/human-interface-guidelines/layout) e [tipografia](https://developer.apple.com/design/human-interface-guidelines/typography). A skill `apple-design-skill` de terceiros é material auxiliar independente, sem autoridade oficial da Apple. Também são auxiliares as skills `mobile-native` (Emil Kowalski) e `web-design-guidelines` (Vercel), guardadas em [.claude/skills](../.claude/skills). Em qualquer conflito, este manual prevalece.

No Raiz, clareza significa nomear a ação e mostrar o resultado. Consistência significa manter navegação, rótulos e controles equivalentes entre módulos. Simplicidade significa revelar detalhes quando necessários. Hierarquia vem da ordem, espaço e peso tipográfico. Adapte esses princípios à web com Inter, elementos HTML semânticos, medidas em pixels CSS e suporte a toque e teclado. A referência de acessibilidade é a [WCAG 2.2 do W3C](https://www.w3.org/TR/WCAG22/), nível AA. A aprovação visual e os testes parciais não certificam conformidade integral com HIG ou WCAG.

## Ajustes desktop, Parte 1 | aprovada por Matheus em `6eb6f5a`

Matheus autorizou a implementação em `chatgpt/ajustes-desktop`. As alterações de largura, Perfil e botões valem a partir de 900 px. A escala clara do calendário e o carregamento valem em todas as larguras. A barra de nível ocupa toda a largura interna do cartão.

## Ajustes desktop, Parte 2 | aprovada por Matheus em `583092c`

- **Finanças.** No Resumo, “Sem compras no cartão” acompanha Saídas. O pagamento da fatura entra nas saídas do mês em que é registrado. “Inclui compras no cartão” acompanha Gastos por categoria. Cada compra entra pela data do lançamento e o pagamento da fatura fica fora das categorias. O preenchimento de cada trilho usa a fração `r.pct` do total, com arredondamento apenas no texto.
- **Rotina.** Use “Sem horário” para tarefas datadas sem hora de início, na lista e em Próxima tarefa. Mantenha os rótulos de tarefas sem data.
- **Até 899 px.** A faixa fixa e opaca no topo reserva 52 px mais a área segura superior. Respeite também os recuos laterais do aparelho. Mantenha “Seu dia” em uma linha mesmo com o resumo recolhido. Em Conquistas, alinhe o percentual geral e a comparação à esquerda com a lista de áreas.
- **A partir de 900 px.** Em Para largar, mantenha Remover à direita na linha das ações. Reserve linhas separadas para a confirmação e o formulário de deslize. Preserve a disposição móvel e o estilo destrutivo.
- **Estudos.** Em Agendar estudo, exiba “Sem horário” inteiro. Data e horário passam a ocupar linhas distintas quando o espaço do formulário não comporta duas colunas de 16 rem com 12 px de intervalo.

## Ajustes desktop, itens 12 a 14 | aprovados por Matheus em `bd944cf`

- **Estudos.** Em Horas por semana, reserve duas linhas de 16 px para os totais e 8 px livres até a barra. Em colunas estreitas, quebre entre horas e minutos. A escala é comum às seis semanas, com datas fora da área proporcional.
- **Treino de hoje.** Nos estados planejado, feito e descanso, use fundo `--surface`, borda `--line`, raio `--radius` e sombra `--shadow`. Selo à esquerda, miniaturas abaixo do texto. Ações à direita a partir de 900 px e abaixo no celular. Iniciar é a ação principal. Trocar treino e Treinar mesmo assim são secundárias. No descanso, mostre a lua linear sobre fundo neutro e indique o próximo treino da agenda semanal, inclusive na virada da semana.
- **Selo de treino.** Compartilhe `WorkoutBadge` entre o cartão do dia e os modelos pessoais. Use 40 × 40 px, raio de 10 px e distância mínima de 12 px do texto. Misture 25% da cor do plano com 75% de `--surface` ou use `--surface-2` se não houver cor. Letra em `--ink`, contraste mínimo de 4,5:1. Para “A: Peito e tríceps”, exiba A no selo e o restante no título, mantendo o nome completo acessível e salvo. Nos demais formatos, use o halter e preserve o título inteiro. As barras de horário na agenda continuam inalteradas.

## Ajustes móveis, itens 15 e 16 | aprovados por Matheus em `3fce665`

- A ficha de exercício cobre a tela acima da barra inferior e da faixa superior, abaixo dos avisos. Apenas a ilustração e as instruções rolam. Mantenha × e Fechar visíveis, com alvos mínimos de 44 px e recuos para as áreas seguras.
- Em Seu dia, a etiqueta “hábito” permanece inteira e passa para a linha seguinte quando faltar espaço após o nome.

## Nome e topo no celular | aprovado por Matheus em 16/12

Substitui as regras anteriores da faixa superior até 899 px.

- O nome do aplicativo é **Hábito Raiz** na interface, no ícone instalado e nos avisos. Exceções: a marca no topo do Início e o aviso de teste enviado pelo Supabase, que seguem “Raiz”.
- **Início.** `LogoMark` de 26 px com “Raiz” ao lado, centralizados e fixos na altura do menu. Aqui a marca continua “Raiz”, por decisão de Matheus. Data, saudação e frase ficam no corpo.
- **Outras telas.** O título (22 px) fica no corpo, ao lado do menu, e rola com o conteúdo. Só o botão redondo do menu permanece fixo.
- **Rolagem.** A faixa é transparente. Ao rolar, o conteúdo se desfaz num desfoque gradual de 14 px sob o topo, sem linha divisória. A faixa não captura toques.
- **iOS 26.** Mantenha `.top-edge`, faixa fixa e opaca de 12 px em `--bg` no topo. Sem ela, o sistema borra a logo e o menu no app instalado. Nada fixo pode cobrir os primeiros 4 px.

## Barra inferior

Cinco itens, por decisão de Matheus em 16/12: Início, Rotina, Hábitos, Finanças e Histórico. Perfil e as demais telas ficam no menu. Nomes em 12 px e abas de largura igual. Até 360 px, cada aba ocupa a largura do próprio nome (mínimo de 44 px).

## Proporções | aprovadas por Matheus em 16/12

- Separe desenho e toque. Reserve pelo menos 44 × 44 px por ação, sem sobrepor alvos vizinhos. Filtros, Editar semana, Editar do Perfil e períodos do Treino têm 34 px visuais e fonte de 13 px. Deixe 10 px entre fileiras de filtros.
- Em Seu dia e Semana, use quadrados de 22 px dentro do alvo. Em Para largar, Remover é texto vermelho sem caixa. Sim e Não continuam botões.
- Até 899 px, use apenas o ícone de menu de 22 px no topo. Ao abrir, foque a navegação sem contorno e preserve o foco visível por teclado nos botões. Sair fica no menu. Data só no Início, setas sem caixa e barra inferior opaca em `--surface`.
- Nesse tamanho, alinhe ações de criação à direita com 36 px visuais. No Perfil, mantenha rótulo e valor lado a lado. Em Conquistas, reserve 9 px acima e abaixo de cada área.

## Cor e temas

Use as variáveis de [index.css](../raiz-react-source/src/index.css), incluindo os ajustes finais da cascata. [theme.js](../raiz-react-source/src/lib/theme.js) guarda `raiz_theme` no aparelho. Claro e Escuro definem `data-theme` como `light` e `dark`. Automático (`auto`) remove o atributo e acompanha `prefers-color-scheme`. A barra do navegador acompanha o fundo. Respeite a escolha mesmo quando contrariar o sistema.

| Variável | Claro | Escuro | Função |
|---|---|---|---|
| `--bg` | #F6F6F3 | #111312 | Fundo geral |
| `--surface` | #FFFFFF | #191B1A | Superfície destacada |
| `--surface-2` | #EFEFEB | #222523 | Fundos secundários, trilhos e controles inativos |
| `--ink` | #1B1C1A | #ECECE8 | Texto principal |
| `--ink-soft` | #6A6C66 | #A3A69F | Texto auxiliar e selos bloqueados |
| `--ink-faint` | #6B6D67 | #96998F | Metadados discretos e traços neutros |
| `--line` | #E4E4DF | #2A2D2B | Divisórias decorativas |
| `--control-line` | #858982 | #777E77 | Limite perceptível de campo ou controle |
| `--brand` | #198754 | #53CF91 | Referência de marca |
| `--growth` | #22C55E | #22C55E | Verde de crescimento reservado |
| `--accent` | #16803D | #53CF91 | Ação prioritária, seleção, foco e progresso |
| `--accent-hover` | #116530 | #76DDA7 | Sobrevoo e ênfase sobre fundos suaves |
| `--accent-ink` | #FFFFFF | #0D1A13 | Conteúdo sobre o destaque sólido |
| `--accent-soft` | #EDF8EF | #53CF91 a 14% | Fundo de seleção |
| `--danger` | #C0452F | #E2715C | Erro, remoção e risco |
| `--danger-soft` | #C0452F a 10% | #E2715C a 14% | Fundo de risco |
| `--warn` | #8F6215 | #D8A84A | Atenção |
| `--warn-soft` | #8F6215 a 12% | #D8A84A a 14% | Fundo de atenção |
| `--info` | #3A6EA5 | #7FA8D6 | Informação |
| `--heat-0` | #E9E9E4 | #232624 | Calendário, intensidade mínima |
| `--heat-1` | #C9E3CF | #24382D | Intensidade 1 |
| `--heat-2` | #93CBA3 | #2F5240 | Intensidade 2 |
| `--heat-3` | #57AB73 | #38704E | Intensidade 3 |
| `--heat-4` | #16803D | #53CF91 | Intensidade máxima, texto em `--accent-ink` |
| `--heat-ink` | #1B1C1A | #ECECE8 | Texto nas intensidades 0 a 3 |

Percentuais representam opacidade sobre o fundo real. Meça o contraste depois da composição. Não use os verdes de marca ou crescimento no lugar do par de ação e texto sem aprovação. Uma divisória sutil não pode ser a única indicação de um campo.

### Paletas específicas

Use cor de categoria em pontos, amostras e legendas acompanhados do nome. Mantenha as barras de área e matéria em verde de ação. Preserve o significado local de cada conjunto.

| Contexto | Valores na implementação |
|---|---|
| Categorias em `lib/helpers.js` | Geral #8E918A, Trabalho #4F7CAC, Saúde #4E9A6E, Estudos #C08A2E, Finanças #3F8F8A, Alimentação #C46A45, Pessoal #8467B0, Lazer #B5656F |
| Matérias em `lib/study.js` | Mesma paleta, na ordem Estudos, Trabalho, Saúde, Pessoal, Alimentação, Finanças, Lazer e Geral |
| Evolução em `lib/areas.js` | Hábitos #2F6B4F, Tarefas #3E7CB1, Finanças #B8860B, Treino #C0562F, Diário #8A5FA8, Sono #4B5FA8, Metas #2E8B8B, Estudos #C08A2E |
| Planos em `lib/planColors.js` | Musgo #3F7D5C, Terracota #C0674A, Mostarda #CFA030, Petróleo #3F7F96, Ameixa #9A5C8E, Pedra #8A8578 |
| Índice de treino | Ótimo #3F7D5C, Bom #6E9A5E, Atenção #CFA030, Baixo #C0674A, Sem dado #8A8578. Rótulo em `--ink` sobre fundo da categoria a 14% |
| Metadados de conquistas | Bronze #B07A4E, Prata #8A939E, Ouro #C49A2C, Diamante #3F8FA6, Lendário #8467B0. O selo aprovado usa traço monocromático e categoria escrita |

O Diário conserva os cinco rostos SVG de giz de `MoodFace.jsx`. Em cada coluna abaixo a ordem é preenchimento, contorno, feições e texto. O fundo suave usa o preenchimento claro com a opacidade indicada nos dois temas.

| Humor | Claro | Escuro | Fundo |
|---|---|---|---|
| 1 | #D06A5C / #A9483C / #8A3328 / #8A3328 | #DE8578 / #E9A196 / #3A1611 / #E9A196 | 12% |
| 2 | #E0954F / #B8712E / #8F531D / #8F531D | #E8A96C / #F0BE8C / #3D2410 / #F0BE8C | 13% |
| 3 | #DDBA4A / #B0912A / #7F6818 / #7F6818 | #E6C866 / #EED688 / #3A2F0B / #EED688 | 15% |
| 4 | #8DB874 / #5F8F48 / #446B32 / #446B32 | #A3C98C / #BBD8A8 / #1F3317 / #BBD8A8 | 15% |
| 5 | #4FA283 / #2F7A5E / #1F5A44 / #1F5A44 | #6DBC9C / #8FCEB4 / #0F2E22 / #8FCEB4 | 13% |

## Tipografia e composição

Inter com alternativas `system-ui, -apple-system, sans-serif`. O arquivo fica em `public/fonts`, dentro do app, sem depender do Google. Corpo de 16 px, entrelinha 1,45. Peso 400 para leitura, 500 para rótulos, 600 para ações e seções, 700 para títulos e destaques. Use algarismos tabulares em valores, progresso e tempo.

| Uso | Referência |
|---|---|
| Saudação e título principal | 28 px, 700, entrelinha 1,15 e espaçamento de letras de -0,025 em |
| Seção e nome do nível | 18 px, 600 |
| Ação principal | 15 px, 600 |
| Rótulos, seletores e mensagens vazias | 14 px. Rótulo persistente em 500 |
| Legendas e metadados | 12 a 13 px, com contraste de texto normal |
| Indicadores especiais | Total semanal de estudos em 28 px e relógio de foco em 42 unidades SVG |

Use `--space-1/2/3/4/6/8` com 4, 8, 12, 16, 24 e 32 px, respectivamente. A seção reserva 24 px antes e 12 px depois. Use 14 px de raio em superfícies (`--radius`) e 10 px em controles (`--radius-sm`). Divisórias de 1 px organizam listas. Reserve círculos para símbolos e pílulas para indicadores compactos.

A sombra padrão clara combina deslocamento vertical de 1 px e desfoque de 2 px com deslocamento de 4 px e desfoque de 16 px, ambos em #141412 a 4%. No escuro, `--shadow` é `none`. Use a sombra apenas para separar planos, sem empilhar efeitos. Ações, fichas e avisos sobrepostos devem continuar distinguíveis sem depender da sombra.

## Símbolos e progressão

Reutilize [Icons.jsx](../raiz-react-source/src/components/ui/Icons.jsx) e [ProgressSymbols.jsx](../raiz-react-source/src/components/ui/ProgressSymbols.jsx). Use SVG linear monocromático com `currentColor`, sem preenchimento, pontas e junções arredondadas. Na grade 24 × 24, o traço usual é 1,8 a 2 unidades. Preserve a leitura em 18 px nos ícones em linha, 19 px na lateral e 21 px na barra inferior. O tamanho do desenho é independente do alvo de toque. Evite duplicar caminhos. Decoração redundante fica oculta para tecnologias assistivas.

### Broto Raiz

A marca estática `LogoMark` identifica o aplicativo. O broto de [Início](../raiz-react-source/src/components/views/InicioView.jsx) acompanha o progresso do dia já calculado. O conceito A, **Folhas estreitas**, usa contorno de 2 unidades em `--accent`, sem flor. O espaço externo permanece em **48 × 64 px** em todos os estágios. Apenas a silhueta interna muda.

| Progresso real | Silhueta |
|---|---|
| Abaixo de 20% | Duas folhas pequenas junto à base |
| De 20% até antes de 50% | Duas folhas maiores e caule mais alto |
| De 50% até antes de 85% | Quatro folhas em dois pares |
| A partir de 85% | Cinco folhas e ápice mais alto |

Compare a fração original antes de arredondar o percentual exibido. O quarto desenho começa em 85%. A descrição de dia completo é reservada a 100%. O anel e o valor numérico continuam legíveis ao lado do símbolo.

### Conquistas e Perfil

As 57 conquistas usam o conceito A, **Selo aberto**. Aro circular aberto na base em 44 × 44 px, motivo central em 22 px e marca inferior de categoria. Bronze usa um traço, Prata dois, Ouro três, Diamante um losango e Lendário uma coroa. Mostre a categoria por escrito.

| Área | Motivos usados |
|---|---|
| Hábitos | Relógio, chama de sequência, marca de conclusão, floco de congelamento e grade de categorias |
| Tarefas | Lista com marca de conclusão |
| Finanças | Cifrão |
| Treino | Halter, troféu para recorde, barras para volume e calendário para semanas |
| Diário | Caderno, chama ou calendário |
| Metas | Bandeira, alvo, degraus ou conclusão |
| Estudos | Livro, conclusão de revisão, chama ou calendário |
| Geral | Calendário para tempo de conta |

**Conquista nova.** Ao desbloquear, `AchievementPopup` abre um cartão no centro com a medalha em 88 px, nome, critério, categoria e pontos, som curto e um único confete de folhas do broto, fitas e pontos dourados, desenhado em `LeafConfetti.jsx` (decisão de Matheus em 18/12). Sem flores. No centro, um check sobe e gira até virar o símbolo da conquista; o confete e o som (`lib/achievementSound.js`) entram na virada. Várias juntas aparecem num cartão só, até quatro, com “e mais N”. O cartão espera a pessoa terminar de digitar ou fechar outra janela, e só conta como visto ao ser fechado. O registro fica no aparelho (`lib/achievementsSeen.js`). Não envie notificação de conquista.

Desbloqueada, a medalha usa destaque e pontos ganhos. Bloqueada, conserva o aro e o motivo neutros, cadeado de 15 px, texto “Bloqueada”, critério e progresso com unidade. Não esconda o objetivo. A lista começa com 12 itens e expande em grupos de 12. Filtros por área reiniciam esse limite.

O Perfil e Conquistas compartilham `LevelCard`. A família botânica vai da semente à árvore, sem aro, com símbolo de 30 px em superfície suave de 44 × 44 px. Exiba nome, pontos, barra e distância até o próximo nível ou indicação de máximo. Os sete níveis são Iniciante (0), Aprendiz (100), Dedicado (250), Consistente (500), Avançado (900), Mestre (1.500) e Lendário (soma de todas as conquistas). A disciplina de treino tem escala própria.

Preserve nomes, identificadores, metas, categorias, pontos, níveis e critérios de [achievements.js](../raiz-react-source/src/lib/achievements.js). Não replique o cálculo na camada visual. Refinar futuramente a identidade botânica das medalhas é uma possibilidade sujeita a aprovação.

## Componentes e interação

| Necessidade | Padrão obrigatório |
|---|---|
| Ação principal | `.btn` com fundo de destaque, texto em `--accent-ink` e verbo específico. Dê prioridade a uma ação por contexto. |
| Botões no desktop | Ações dentro de telas e cartões acompanham o texto, com alvo mínimo de 44 px. Botões de envio podem ocupar a largura do formulário. Mantenha “Treinar mesmo assim” em uma linha. |
| Carregamento | O círculo gira continuamente em 0,8 s por volta, com velocidade linear. Com movimento reduzido, fica parado e mostra “Carregando…”. |
| Ação secundária | `.btn.ghost` com fundo transparente, borda de controle e texto principal. Use para cancelar ou voltar. |
| Ação terciária | `.link-btn` para ações leves como “Ver todas”. Preserve área de toque e foco. |
| Ação destrutiva | Texto explícito, cor de perigo e confirmação quando houver perda. Use `.danger-btn` ou variante destrutiva de link com contorno. Separe da opção segura. |
| Indisponibilidade | Use `disabled` em controles nativos, superfície secundária e texto auxiliar. Explique o pré-requisito quando não for evidente. |
| Abas de conteúdo | `.panel-tabs`, seleção sublinhada em 3 px, peso 600 e `aria-selected`. Associe cada aba ao painel. |
| Escolha local | Segmentos para Lista/Quadro ou modo do relógio. Superfície ativa com contorno interno. Use grupo nomeado e `aria-pressed` ou grupo de opções exclusivas conforme o controle. |
| Filtro | `.list-chip` com estado pressionado e contagem quando útil. Em toque, permita deslocamento horizontal local. Com ponteiro preciso e sobrevoo, aceite quebra de linha. |
| Cartões e listas | Reserve superfície para uma unidade funcional, como o resumo do dia, Seu dia ou nível. Prefira divisórias e alinhamento para estatísticas, áreas, medalhas e linhas repetidas. Use paginação ou “Ver mais”. |
| Formulários | Rótulo persistente de 14 px, campo associado e instrução curta. O exemplo no campo não substitui o rótulo. Associe erro ao campo e preserve a entrada. Mantenha envio por teclado na autenticação. |
| Perfil | Comece em consulta, com pares de nome e valor. “Editar” abre campos e “Cancelar” retorna à leitura sem gravar o rascunho. |
| Indicadores e gráficos | Identifique medida, unidade, período e valor. Combine trilho e preenchimento com número ou descrição equivalente. Diferencie zero, ausência de dados e carregamento. Forneça alternativa textual ao gráfico. |
| Calendário | Alinhe os sete cabeçalhos à grade. Diferencie hoje, seleção, futuro e progresso. Nome acessível com data completa e situação. Use botões nos dias disponíveis e identifique os comandos de mês. |
| Agenda | Separe horários dos itens “Sem horário”. Restrinja a marca de hora atual à régua de Seu dia. Uma lista vazia não implica dia livre. |
| Fichas e modais | A ficha de exercício abre embaixo e centraliza a partir de 700 px. Máximo de 440 px por 92 vh, rolagem interna, fechamento acessível e margem segura. Os cantos de 20 px são específicos da ficha. |
| Menu | Mostre o destino atual e preserve nomes acessíveis quando a lateral exibir apenas símbolos. Ao fechar uma sobreposição, devolva o contexto de navegação. |
| Vazio | Texto de 14 px alinhado à esquerda, sem caixa tracejada. Mostre ação apenas se disponível. Separe carregamento, erro, filtro sem resultados e ausência real de registros. |

## Responsividade e ergonomia

**Mobile-first é permanente.** Comece em 320 px. Mantenha a ação frequente ao alcance do polegar, sem depender de sobrevoo. Respeite áreas seguras, teclado virtual, orientação, ampliação e textos longos. A página não deve exigir deslocamento horizontal. Permita rolagem local apenas onde o conteúdo pedir, como filtros, quadro e miniaturas.

### Largura da janela em pixels CSS

| Condição | Aplicação |
|---|---|
| Até 899 px | Estrutura central de até 760 px, conteúdo com 20 px laterais na base, barra fixa inferior com área segura e itens de pelo menos 48 px de altura. Campos de pelo menos 16 px. Menu sobreposto de 260 px limitado a 80vw. |
| Até 600 e 370 px | Abas passam a 14 e depois 13 px. Preserve rótulos e alvos. |
| Até 520 e 480 px | Estudos passa a uma coluna e revisão a duas até 520 px. O editor semanal de treino remove recuo até 480 px. |
| Até 420 px | Margens laterais de 14 px, preenchimento de 12 px no resumo do dia, agenda e formulário de estudos. Anel de 76 px. Valor do Perfil abaixo do rótulo. |
| Até 360 px | Finanças divide abas e indicadores em duas colunas. O último indicador ocupa a largura disponível. |
| A partir de 640 px | Título e ação podem dividir linha. Mostre unidade de sequência por extenso, miniaturas de treino de 72 px, resumo financeiro em 2:3, áreas em duas colunas e resumo de estudos com indicadores ao lado. |
| A partir de 700 px | Semana com colunas adaptáveis de no mínimo 190 px, quadro de metas em três colunas e agenda em 1,2:1. Abaixo desse limite, agenda empilhada com rolagem de horários limitada a 250 px. |
| A partir de 900 px | Lateral de 240 px, recolhida para 68 px. Oculte a barra inferior. A área principal tem rolagem própria. Cabeçalho e conteúdo centralizados com recuo lateral de 3vw limitado entre 24 e 40 px. Conquistas passa de duas a três colunas. |

A barra inferior segue a seção "Barra inferior" (cinco itens, sem Perfil). A lateral reúne os dez módulos. Em tablet, mantenha o acesso por toque e aproveite a largura para agrupar informações relacionadas. Em desktop, preserve linhas de leitura curtas e espaço entre colunas.

### Limites no desktop

| Módulo ou contexto | Largura máxima |
|---|---|
| Dez módulos, títulos, abas e conteúdo | 860 px úteis, centralizados na área principal, além do recuo lateral |
| Grade dos dias da Semana em Rotina e quadro de Metas | 1.200 px, com expansão só à direita, mantendo a origem da coluna e sem rolagem horizontal da página |
| Calendário do Histórico | 620 px dentro da coluna |
| Autenticação | 420 px |

Considere também a largura interna de `.main` após descontar o menu. As consultas de contêiner são distintas dos pontos de quebra da janela.

- **Até 720 px internos**, o quadro volta à rolagem horizontal com colunas de 260 px.
- **A partir de 850 px internos**, anel e broto ficam lado a lado. A agenda usa proporção 3:2. Gráficos financeiros, Perfil e Histórico com detalhe usam duas colunas. Estudos mantém duas colunas. No Perfil, Aparência fica após Nível à esquerda. Preferências, Agenda e Seus dados ficam à direita. O intervalo entre colunas dessas grades é 32 px.
- **A partir de 900 px internos**, a semana usa quatro colunas. Antes disso, no desktop, encaixa colunas de 210 px conforme o espaço. O gráfico semanal de estudos no desktop tem 200 px de altura e barras de até 48 px.

## Acessibilidade

Trate os critérios aplicáveis da WCAG 2.2 A e AA como requisitos de revisão.

- **Texto (1.4.3).** Garanta 4,5:1 para texto normal e 3:1 para texto grande, a partir de 18 pt (24 px CSS) ou 14 pt em negrito (cerca de 18,67 px). Texto incidental, marcas e componentes inativos têm exceções próprias. Preserve legibilidade mesmo nesses casos.
- **Controles e gráficos (1.4.11 e 1.4.1).** Garanta 3:1 contra cores adjacentes para partes necessárias à identificação de controles, estados e informação gráfica relevante, observadas as exceções do critério. Não aplique esse limiar a toda linha decorativa. Combine cor com texto, forma, sublinhado, cadeado ou marca. Teste cores forçadas.
- **Toque (2.5.8).** O padrão Raiz é **44 × 44 px CSS** de área acionável. O mínimo AA de 24 × 24 px admite condições de espaçamento e exceções específicas. Não reduza o padrão do produto por esse motivo. Em grades densas, como sete dias em 320 px, meça as áreas reais e registre qualquer exceção. Não sobreponha áreas expandidas. Ofereça alternativa a arrastar.
  - Nas grades de sete dias, preserve 44 px de altura e distribua a largura disponível. Em 320 px, os dias de Hábitos mediram 34 × 44 px com intervalo de 4 px e os do Histórico cerca de 37,4 × 44 px com intervalo de 5 px. Essa exceção de largura vale enquanto as sete colunas não comportarem o padrão. Em 390 px, ambas atingem pelo menos 44 × 44 px.
- **Datas.** Use `DateInput` com seletor nativo, valor ISO e descrição visível por extenso em pt-BR, ligada por `aria-describedby`. A ordem nativa pode seguir o navegador. Evite conversões de fuso que alterem o dia.
- **Mensagens.** Associe o erro ao campo inválido com `aria-invalid` e `aria-describedby`. Mantenha regiões de estado montadas para confirmações e reserve alertas para erros que exigem atenção imediata. Evite anúncios repetidos e preserve o foco durante avisos transitórios.
- **Teclado e foco.** Garanta ordem lógica, Tab e Shift+Tab, ativação nativa por Enter ou Espaço e ausência de armadilhas. Nas abas, setas laterais, Home e End movem foco e seleção. Em grupos de rádio, inclua setas verticais. Use `:focus-visible` com contorno de 2 px, normalmente afastado 3 px. Ajuste localmente para evitar cortes. O foco não pode ficar escondido por barras ou sobreposições.
- **Diálogos.** Dê nome e semântica de diálogo modal, leve o foco para dentro, mantenha o ciclo de Tab enquanto aberto, permita Escape e fechamento por botão. Restaure o foco ao acionador. A ficha em `ui/ExerciseFigure.jsx` é a referência.
- **Leitores de tela.** Preserve títulos, ordem de leitura, nomes e estados programáticos. Use `aria-current` para página ou data atual. Nomeie botões só de ícone, opções de cor e gráficos. Associe erros e anuncie mudanças importantes sem repetir a cada atualização do relógio. Teste com leitor real.
- **Ampliação.** Confira texto a 200% e redistribuição a 320 px CSS, sem perda de conteúdo ou função. Preserve a leitura ao mudar espaçamento do texto.

## Toque no celular e revisão de telas

Regras aproveitadas das skills `mobile-native` e `web-design-guidelines`, já adaptadas ao Raiz. Valem para telas novas e alteradas.

| Situação | Regra |
|---|---|
| Efeito de passar o mouse | Todo `:hover` fica dentro de `@media (hover: hover) and (pointer: fine)`. Sem isso, o efeito fica preso depois do toque. |
| Resposta ao toque | Vem ao encostar o dedo, com `:active`: opacidade de 65% nos controles e, em `.btn`, também a escala de 0,985. A regra geral fica no fim de `index.css`. Não crie outra por componente. |
| Piscada e atraso | `-webkit-tap-highlight-color: transparent` e `touch-action: manipulation` já são globais. |
| Seleção de texto | Desligada apenas em controles. Nunca em `body` nem em conteúdo que a pessoa possa copiar. |
| Altura de tela | Em telas cheias novas, use `100dvh` com `100vh` antes, como alternativa. |
| Teclado do celular | Campo com o `type` e o `inputMode` corretos, fonte de 16 px e `enterKeyHint` quando Enter concluir a ação. Nunca bloqueie o zoom da página. |
| Transições | Liste as propriedades, nunca `transition: all`. Prefira `transform` e `opacity`. |
| Textos longos | Teste nome curto, médio e muito longo. Em linhas flexíveis, use `min-width: 0` e quebra de texto. |
| Erros de formulário | Diga o problema e como resolver, e leve o foco ao primeiro campo com erro. Use `useFormError` (`ui/FormHelp.jsx`). Mantenha o botão de salvar ativo, para a mensagem aparecer. Grave com `must()` (`lib/must.js`): se o servidor recusar, avise e deixe o formulário aberto com o texto. |
| Erros de um toque | Marcar, apagar e mudar a data usam `attempt()` (`AppDataContext`) com `must()`: se não salvar, avise, deixe o item como estava e não mostre confete nem confirmação. O retorno `null` indica falha. |
| Recusa depois do modo sem internet | O aviso fixo `.offline-refused` (`OfflineBar.jsx`) diz o que não foi salvo e fica até a pessoa tocar em "Entendi". Tabela nova com gravação ganha nome em `NAMES`. |
| Abertura de tela | Tela nova com leitura própria usa `createLoader` e `useReloadOnSync` (`lib/copy.js`): mostra a cópia do aparelho e atualiza por trás. |
| Rascunho | Formulário novo usa `useDraft` (`lib/draft.js`) e `DraftNote`: o que foi digitado volta ao reabrir, por até 3 dias, e some ao salvar, cancelar ou sair da conta. Nunca guarde senhas nem links secretos. |
| Tecla Enter | `lib/enterKey.js` mostra e executa "próximo", "concluir" ou "buscar". Campo com ação própria no Enter declara `enterKeyHint`. |
| Exclusão | Sempre com confirmação ou opção de desfazer. |
| Números e datas | Formate com `Intl` ou `toLocaleString('pt-BR')`, nunca com `toFixed` em texto visível. |

**Não adotar dessas skills:** iniciais maiúsculas em títulos e botões, "&" no lugar de "e", fontes ou cores novas e animações além da tabela de movimento. Com movimento reduzido, o Raiz desliga as animações por completo.

## Linguagem e movimento

Escreva em português brasileiro, com verbos claros, frases curtas e tom tranquilo. Evite travessões na interface, repreensões, promessas ou incentivo genérico. Use termos consistentes com a tela. Valide singular, plural, datas, moeda e separadores em pt-BR.

| Condição | Texto de referência |
|---|---|
| Consulta semanal em andamento | Carregando resumo… |
| Sem hábitos ou tarefas no período calculado | Nenhum hábito ou tarefa nos últimos sete dias. |
| Nenhum cartão ativo, mesmo que existam arquivados | Nenhum cartão ativo. |
| Histórico filtrado por matéria sem sessões | Nenhuma sessão nesta matéria. |
| Nenhuma meta aberta, mesmo com metas concluídas | Nenhuma meta em aberto. |

Anime somente uma mudança relevante. A tabela apresenta as durações do CSS em milissegundos.

| Duração | Comportamento |
|---|---|
| 100 | Pressão do botão, escala 0,985. A opacidade do toque é imediata |
| 140 | Fundo, contorno e texto dos filtros |
| 150 | Fundo de botão e mudanças de cor de controles |
| 160 | Entrada de aviso com opacidade e deslocamento de 4 px |
| 180 | Progresso, anel, transformação das folhas, caule e abertura lateral |
| 200 | Transformação da ficha, indicadores de expansão e largura da lateral. Entrada do cartão de conquista |
| 1.370 e 3.000 | Check que vira medalha e confete do cartão de conquista, uma vez por desbloqueio |

Com `prefers-reduced-motion: reduce`, desative animações e transições, mantenha o estado final perceptível e use rolagem imediata. Confira também efeitos iniciados por JavaScript. A rotina antiga de confete em `lib/effects.js` verifica essa preferência. Sua existência não autoriza novos confetes, partículas ou animações decorativas contínuas.

## Restrições permanentes

Preserve a identidade aprovada. Evite estética genérica de IA, degradês decorativos, sombras excessivas, cantos exagerados e cartões para cada informação. Não reutilize emojis funcionais quando houver ícone adequado. Preserve a expressão emocional do Diário. Não modifique dados ou regras de negócio para ajustar uma composição. Não use rolagem infinita. Não introduza mudanças estéticas sem justificativa e autorização.

## Checklist obrigatório de criação, alteração e revisão

Registre o resultado de cada item aplicável, a evidência e o que ficou pendente. Justifique itens inaplicáveis. Uma verificação não executada não conta como aprovação.

- [ ] Ler este manual e [COLABORACAO.md](../COLABORACAO.md). Identificar a decisão vigente, os componentes compartilhados e a referência visual aprovada.
- [ ] Confirmar o escopo e obter aprovação explícita para desvios. Registrar decisões novas junto com a implementação.
- [ ] Conferir hierarquia, Inter, paleta, espaçamento, raios, símbolos e linguagem. Validar estados vazios, carregamento, erro, sucesso, seleção, desativação e textos longos com dados fictícios.
- [ ] Testar 320, 390, 768, 1366 e 1440 px, ambos os temas e troca automática. Conferir também os limites afetados, orientação, teclado virtual, área segura e lateral aberta e recolhida.
- [ ] Testar celular, tablet e desktop. Registrar navegador e aparelho. Distinguir emulação de dispositivo físico e incluir Safari.
- [ ] Medir contraste nos fundos reais, alvos de toque e espaçamento. Verificar zoom, redistribuição, cores forçadas, estados sem cor e movimento reduzido.
- [ ] Percorrer os fluxos por teclado, toque e leitor de tela. Verificar foco, nomes, mensagens, retorno de diálogos e alternativas aos gestos.
- [ ] Conferir formatação regional, viradas de dia e mês, valores e unidades. Se houver progressão, testar limites imediatamente antes e depois de cada estágio.
- [ ] Comparar capturas equivalentes antes e depois com os mesmos dados, tema e largura. Revisar regressões nos módulos que compartilham estilos e componentes.
- [ ] Para implementação, executar `npm run build` e `npm run lint` em `raiz-react-source`. Relatar erros, avisos, limitações e pendências. Atualizar a continuidade e aguardar aprovação visual.

**Evidência do 4C.** Os testes em Chromium com dados fictícios cobriram as cinco larguras e ambos os temas. Houve verificações específicas de teclado, toque emulado, foco, movimento, contraste e progressão. Permanecem pendentes aparelhos físicos, Safari, leitores de tela e conferência regional das datas. Não extrapole esses resultados para plataformas ou fluxos não testados.
