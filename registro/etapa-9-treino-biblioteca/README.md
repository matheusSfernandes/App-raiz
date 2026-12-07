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

## Passo 2 publicado (2026-12-03)
- Biblioteca: src/lib/exercises.js (40 exercícios com nome padrão, grupo, equipamento, dicas e apelidos; modelos prontos).
- Figuras: src/lib/exerciseFigures.js, gerado por gerar-figuras.mjs a partir de quadros-escolhidos.py, crop automático e poligonos-vermelho.py (traço em currentColor, vermelho #D64541 por baixo). Carregado à parte e guardado pelo service worker para funcionar sem internet.
- Tela: aba Modelos com "Seus treinos" e "Modelos prontos" (cards fechados e abertos, "Usar este"), botão "i" com a ficha, figurinha e meta no treino em andamento, campo de repetições aceita "10 a 12".
- Banco: coluna target_reps_max (sql/2026-12-03-treino-faixa-repeticoes.sql).
- Perfil: Créditos das ilustrações (CC BY-SA 4.0, modificadas).
- Figuras com detalhes a corrigir: PENDENCIAS-FIGURAS.md.
- Antes e depois: 2-antes-modelos.png, 2-depois-modelos-ficha-andamento.png, 2-depois-40-figuras.png.

### Conferência do passo 2
- 04/12: conferido no app real (cards, botão "i", ficha, figurinhas e meta no treino em andamento; treino de teste descartado sem salvar). Checklist linha 54 atualizada (segue Em andamento até o passo 3).
- ABCDE já criado na conta do Matheus direto no banco em 2026-12-03 (5 treinos, 28 exercícios, 3x 10 a 12).

### Ajuste da ficha no celular (04/12, pedido do Matheus)
- Problema: no celular a ficha do "i" era difícil de fechar e a tela de fundo rolava junto.
- Correção: tela de fundo travada enquanto a ficha está aberta (mesma trava do menu), botão X fixo no topo, fechar arrastando para baixo ou tocando fora, figura menor no celular para o botão Fechar caber na tela. Depois: 2b-depois-ficha-celular.png.

## Próximas partes (decididas em 04/12, inspiradas na aba Treino do Evolua Já)
1. Semana de treino flexível (fazer primeiro): Matheus escolhe o treino de cada dia (Seg a Dom, ou descanso; tabela nova no banco). Topo com Treino de hoje (figurinhas e Iniciar); embaixo a semana com estado de cada dia (feito, hoje, a fazer, passou sem treino, substituído). Nada trava: qualquer treino pode ser iniciado em qualquer dia; se for diferente do programado, ao concluir aparece "Treino de costas substituído na terça por Perna completo" e o dia fica marcado. SEM remanejamento automático. Botão Novo treino leva aos modelos com duas opções: modelo pronto ou criar do zero (criar do zero = antigo passo 3: busca, grupo muscular, 3x 10 a 12, exercício personalizado).
2. Resumo e evolução: X de Y treinos programados na semana, volume da semana; no Histórico evolução 7 e 30 dias contra o período anterior e gráfico de volume e frequência.
3. Conquistas de treino (e de diário e metas) na tela Conquistas: primeiro treino, 10/50/100 treinos, semana completa, 4 semanas completas seguidas, 10 t e 100 t levantadas, recorde de carga.
4. Treino um exercício por vez com cronômetro de descanso, mantendo a opção de lista.

## Parte 1 publicada: semana de treino flexível (2026-12-04)
- Banco (sql/2026-12-04-treino-semana.sql): tabela workout_schedule (um registro por dia da semana, plan_id vazio = descanso); workout_sessions ganhou scheduled_plan_id e scheduled_plan_name (o treino que estava programado no dia, guardado no momento de concluir, para a marca "substituído" não mudar se a semana for editada depois); workout_plan_exercises ganhou muscle_group (grupo do exercício personalizado, para a figura).
- Aba Treino: a primeira aba passou de "Treinar" para "Semana". Topo com Treino de hoje (figurinhas que abrem a ficha, Iniciar, Trocar treino); dia de descanso mostra "Treinar mesmo assim"; sem semana montada mostra "Montar semana". Embaixo a semana de Seg a Dom com estado: Feito, Hoje, A fazer, Passou sem treino, Substituído, Descanso (treino em dia de descanso aparece como extra). Editar semana: uma lista por dia.
- Nada trava: qualquer treino em qualquer dia. Ao concluir um treino diferente do programado aparece "Treino X substituído na terça por Y" (aviso fica 6,5 s; showToast ganhou duração opcional) e a semana marca o dia. Sem remanejamento automático. Depois de concluir, a tela fica na Semana.
- Novo treino: escolha entre "Usar modelo pronto" (desce até os modelos) e "Criar do zero" (busca por nome e apelido, toque no grupo muscular, 3x 10 a 12 editável, setas para ordenar, exercício personalizado com nome livre e grupo, que usa a figura do grupo).
- Backup .xlsx inclui a Semana de treino.
- Semana do Matheus montada direto no banco (conta matheus9130): Seg A, Ter B, Qua C, Qui D, Sex E, Sáb e Dom descanso.
- Antes: 3-antes-treinar.png. Prévia aprovada: 3-previa-semana.png, 3-previa-novo-treino.png, 3-previa-criar-do-zero.png.

### Conferência da parte 1 (04/12)
- No app real (conta do Matheus): semana aparece com Seg a Sex A a E. Teste: na sexta (programado E) foi iniciado e concluído o A com uma série; apareceu "Treino E: Bíceps e tríceps substituído na sexta por A: Peito e tríceps." e a sexta ficou Substituído (3-depois-substituido-app-real.jpg). O treino de teste foi apagado do banco em seguida.
- Observação: segunda a quarta aparecem como "Passou sem treino" porque a semana foi montada hoje; os treinos feitos antes desta mudança aparecem como Feito, sem marca de substituição.

## Parte 2 publicada: resumo e evolução (2026-12-04)
- Sem mudança de banco.
- Semana: cartão de resumo acima dos dias com "X de Y treinos programados feitos" (Y = dias da semana atual com treino programado; X = desses, os que têm treino concluído, substituído conta), barra e porcentagem, "+N extra" para treino em dia de descanso (fora da porcentagem), séries e volume da semana.
- Histórico: cartão Evolução com 7 dias e 30 dias: treinos, séries e volume do período (contando hoje) contra o período anterior de mesmo tamanho; variação = (atual - anterior) / anterior, "novo" quando o anterior foi zero. Volume = soma de carga x repetições das séries feitas; acima de 10.000 kg aparece em toneladas. Gráfico de barras das últimas 8 semanas (segunda a domingo): barra = volume, número em cima = treinos; semana atual em verde escuro. Gráfico de carga máxima mantido embaixo.
- Ressalvas: exercício sem carga soma 0 no volume; volume não mede força (para isso, carga máxima).
- Antes: 4-antes-historico.png. Prévia aprovada: 4-previa-resumo-semana.png, 4-previa-evolucao.png.
- Conferido no app real (conta do Matheus): resumo "1 de 5" e Evolução com o gráfico. Ajuste: quando o período atual e o anterior são zero (ex: treino sem carga, volume 0), a variação mostra um traço em vez de "sem treinos". Sem carga em nenhuma das 8 semanas, o gráfico mostra barras pela quantidade de treinos ("Treinos por semana"). Antes do ajuste: 4-antes-ajuste-sem-carga-app-real.jpg. Depois: 4-depois-evolucao-app-real.jpg.

## Parte 3 publicada: conquistas de treino, diário e metas (2026-12-04)
- Sem mudança de banco. Arquivos: src/lib/achievements.js (conquistas, estatísticas e loadAchievementStats, usado pela tela Conquistas e pelo Perfil), ConquistasView.jsx, PerfilView.jsx.
- 19 conquistas novas (total 49), mantendo emojis (ícones desenhados foram testados e recusados por Matheus):
  - Treino: Primeiro Treino, Pegando o Ritmo (10), Cinquenta Treinos, Cem Treinos; Semana Completa; Mês de Disciplina (4 semanas completas seguidas); Primeira Tonelada (1.000 kg), 10 Toneladas, 100 Toneladas, 500 Toneladas; Novo Recorde e Sempre Mais Forte (10 recordes).
  - Diário: Primeira Página, Semana Registrada (7 dias seguidos), Autoconhecimento (30 dias). Dia conta se tem humor ou texto.
  - Metas (menu Metas): Primeira Meta, Primeiro Degrau (etapa concluída), Meta Cumprida, Realizador (5 metas).
- Regras: kg levantados = soma de carga x repetições de todas as séries. Metas de tonelada escolhidas pelo realista (pedido do Matheus): 10 t sairia em cerca de 2 treinos, 100 t em cerca de 1 mês, 500 t em 5 a 6 meses, com 5 treinos por semana.
- Semana completa (escolha do Matheus: por quantidade): treinos da semana (seg a dom) >= dias com treino na semana programada atual. Ressalva: a semana programada não tem histórico; semanas antigas usam a programação atual.
- Recorde de carga: carga maior que a maior já feita antes no mesmo exercício; uma vez por exercício por treino; o primeiro registro não conta.
- Tela: filtros por área (Todas, Hábitos, Tarefas, Finanças, Treino, Diário, Metas, Geral) com ganhas/total; contador 49; cards ordenados por nível. Nível Lendário passa a exigir todos os pontos (2.740, antes 2.080). Perfil: "X de 49 desbloqueadas".
- Antes: 5-antes-conquistas-app-real.jpg. Prévias: 5-previa-conquistas-diario.png, 5-previa-conquistas-metas.png.
- Conferido no app real (conta do Matheus) em 04/12: 5/49, filtros com contagem (Treino 1/12: Primeiro Treino). Diário 0/3 está certo: os 4 registros dele no diário estão vazios (sem humor e sem texto). Nenhum dado de teste criado. Depois: 5-depois-conquistas-app-real.jpg.

## Parte 4 publicada: treino um exercício por vez e cronômetro de descanso (2026-12-04)
- Sem mudança de banco. Arquivos: src/components/views/TreinoView.jsx (TrainTab, RestBar, SetTable), src/lib/effects.js (primeRestAudio, playRestDoneAlert), src/index.css.
- Treino em andamento tem dois modos, "Um por vez" (padrão) e "Lista" (como era antes); a escolha fica no aparelho (localStorage raiz_treino_modo).
- Um por vez: "Exercício X de Y", figura grande (toque abre a ficha), meta, última vez, botão i, séries, + Série, Anterior e Próximo. Traços no topo, um por exercício (atual forte, concluído claro), tocáveis. Ao marcar a última série do exercício atual, passa sozinho ao próximo após 0,7 s (não passa no último exercício; não passa se o modo for Lista).
- Descanso nos dois modos: começa ao marcar uma série (não quando é a última do treino inteiro). Opções 30, 60, 90 e 120 s, padrão 60 s, guardado no aparelho (raiz_treino_descanso). Barra fixa com tempo, -15, +15 e Pular. Ao terminar: 3 bipes curtos, vibração e "Bora!", e a barra some em 2,5 s.
- O fim do descanso (rest.endsAt) e o exercício atual (current) ficam dentro do treino em andamento (raiz_treino_em_andamento), então o cronômetro continua contando depois de recarregar a página. Se o tempo acabou com a página fechada, só encerra, sem tocar.
- Ressalvas: iPhone não vibra em sites (só som); som e vibração só funcionam com o app aberto na tela; depois de recarregar, o som volta ao primeiro toque; sons desligados no Perfil deixam o bipe mudo.
- Prévia aprovada: 6-previa-um-por-vez-descanso.png.

### Conferência da parte 4 (04/12)
- No app real (conta do Matheus), depois do deploy: marcar série abre a barra de descanso fixa (0:59, padrão 60 s); +15 e -15 mudam o tempo; ao marcar a 3ª série do exercício 1 passou sozinho para o 2 ("Exercício 2 de 6"); recarregando a página o descanso seguiu contando (0:50) e o exercício atual foi mantido; modo Lista mostra os 6 exercícios e a escolha fica guardada; Pular fecha a barra.
- Treino de teste só existiu no aparelho (rascunho em localStorage): nada foi gravado no banco; rascunho e preferências de teste apagados.
- Observação: depois de publicar, o service worker pode mostrar a versão antiga por uma abertura; basta recarregar.

## Parte 5 publicada (04/12)

Ideias aproveitadas do Evolua Já, adaptadas ao Raiz.

- **Cor por treino:** paleta de 6 tons terrosos que combinam com o verde-musgo (musgo, terracota, mostarda, petróleo, ameixa, pedra), em `src/lib/planColors.js`. A cor aparece no card do treino, na bolinha da semana, no card de hoje e no "Treinando agora". Novos treinos recebem a primeira cor livre; modelos prontos recebem cores em sequência.
- **Horário do treino:** campo no formulário do treino. A função `send-reminders` manda push no horário do treino do dia, só se a pessoa ainda não treinou naquele dia. Interruptor "Treino" no Perfil (`profiles.notify_workouts`).
- **Card de Consistência no Histórico:** semanas seguidas, melhor sequência, treinos e dias treinados no mês, nível de disciplina (Bronze, Prata com 4 semanas, Ouro com 12, Diamante com 26) e botão "Como é calculado". Ressalva: o app guarda só a programação atual, então semanas antigas usam os dias programados de hoje.
- **Banco:** `sql/2026-12-04-treino-cor-horario.sql` (workout_plans.color e start_time, profiles.notify_workouts). Cores dos 5 treinos de Matheus já atribuídas.
- **Conferência no app real:** cores nas 5 bolinhas e no card de hoje, card de Consistência, formulário com 6 cores e horário. Nenhum dado de teste criado.
- Pendente: ver chegar um push no horário do treino (precisa definir horário num treino e aguardar).

![Prévia da parte 5](7-previa-cor-consistencia.png)

### Conferência da parte 5 (04/12, conta de teste)
- Som do descanso: com descanso de 30 s, a barra contou e sumiu sozinha; Matheus ouviu os 3 bipes no PC. Conferido.
- Treino programado para hoje aparece como "Treino de hoje" com figurinhas e Iniciar.
- Push no horário do treino: conferido. Horário 11:29 posto no treino do dia (E: Bíceps e tríceps) da conta do Matheus; a função mandou às 11:29:00 (push_log w:...) e o aviso chegou no celular. Horário de teste apagado depois.
- Observação no PC: durante o descanso, a barra fica por cima do botão Concluir treino (some ao fim do descanso).
- Dados de teste apagados: treino "Teste push", seus exercícios, a programação da sexta e os 2 treinos concluídos com ele (e as séries), além do rascunho no navegador.

## Ajuste: fileiras de botões no PC (04/12, pedido do Matheus)
- Problema: as fileiras de botões que deslizam para o lado (grupos musculares no Criar do zero, filtros de Conquistas, listas da Rotina) ficavam cortadas no PC, sem como rolar com o mouse.
- Correção: em aparelho com mouse, os botões quebram em mais de uma linha (src/index.css, .list-chips, media hover e pointer fine). No celular continua deslizando com o dedo.
- Antes: 8-antes-botoes-cortados-pc.png. Prévia aprovada: 8-previa-botoes-quebram-linha-pc.png.
- Dados da conta de teste apagados a pedido do Matheus (hábito, progresso, 2 movimentações, tarefa, diário, 5 treinos e 28 exercícios); conta e perfil mantidos.
- Conferido por Matheus no PC em 04/12: os botões quebram linha corretamente.
- Barra do descanso por cima do Concluir treino no PC: Matheus achou ok, fica como está por enquanto.

## Histórico leve da semana programada (04/12, pedido do Matheus)
- Problema: o app guardava só a semana programada atual; mudar a semana recalculava para trás a sequência, a Semana Completa, o Mês de Disciplina e o nível de disciplina.
- Solução, leve como Matheus pediu: sem tabela nova, coluna profiles.workout_week_log com uma lista curta [{ w: segunda-feira, d: dias com treino }]. Só ganha item quando o número de dias muda; editar várias vezes na mesma semana só atualiza o item dela; voltar ao número anterior remove o item. Cada semana usa o último item com w até a segunda dela; antes do primeiro item, nada programado. Conta sem lista (antes da migração) segue o comportamento antigo.
- Regra (aprovada): mudar a semana no meio dela vale para a semana atual inteira; as semanas que já terminaram não mudam.
- Usam a lista: card Consistência (sequência, melhor sequência, nível, "Esta semana X de Y"), conquistas Semana Completa e Mês de Disciplina. Texto do "Como é calculado" atualizado.
- Arquivos: src/lib/achievements.js (plannedDaysFor, nextWeekLog), TreinoView.jsx (WeekEditor grava a lista; ConsistencyCard). Banco: sql/2026-12-04-treino-historico-semana.sql; conta do Matheus semeada com 5 dias desde 2026-11-30 (semana do primeiro treino).
- Limite: guarda quantos dias, não quais treinos (o treino programado no dia de cada treino feito já fica em workout_sessions).
- Conferência: regra testada com 5 mudanças seguidas; build sem erro; o app publicado carrega a versão nova. A conta aberta no Chrome era a de teste, sem semana, então o card não aparece nela; na conta do Matheus nada muda na tela além do texto, porque a lista dá os mesmos 5 dias. Sem dados de teste.

## Índice de treino e histórico por mês (04/12, aprovado por Matheus na prévia; PR #1)
Primeira melhoria feita no fluxo com ramos (ramo treino-indice, prévia em treino-indice.app-raiz.pages.dev, juntado na main pelo PR #1).

### Índice de 0 a 100 (Histórico, acima da Consistência)
- Últimas 4 semanas fechadas (segunda a domingo); a semana atual entra quando terminar. Média simples de três partes, a pedido de Matheus baseadas em referências e não em pesos inventados:
  - Frequência: parte dos grupos musculares treinados em 2 dias ou mais na semana (Schoenfeld e colegas, 2016, meta-análise de frequência).
  - Séries por grupo: séries por grupo na semana contra a referência de 10, sem passar de 100% (Schoenfeld e colegas, 2017, dose-resposta de séries semanais).
  - Progressão: exercícios feitos nas 4 semanas e nas 4 anteriores; carga maior (ou mais repetições com a mesma carga) = 100, igual = 50, menor = 0 (sobrecarga progressiva, ACSM 2009).
- Grupos avaliados: os dos exercícios dos treinos da pessoa (liberdade: quem só treina perna é avaliado em perna). Grupo pelo nome na biblioteca ou pelo muscle_group do exercício personalizado. Parte sem dado sai da conta.
- Faixas: até 39 Recomeçando, 40 a 69 Em construção, 70 a 89 Firme, 90+ Imparável. Status por parte: Ótimo 85+, Bom 60+, Atenção 30+, Baixo.
- Visual: anel com a nota "de 100", etiqueta da faixa, frase com ponto forte e ponto a crescer, "O que compõe a nota" com etiqueta e barra coloridas, e "Foco sugerido" (grupo com menos séries: séries por semana em 10 segmentos e dias por semana em 2), em tom de sugestão ("Você decide como treinar").
- Ressalvas no "Como é calculado": referências médias, sobretudo de hipertrofia; com o mesmo total de séries a frequência pesa menos (meta-análise de 2018).
- Arquivos: src/lib/achievements.js (workoutIndex), TreinoView.jsx (IndexCard), index.css (.idx-*). Sem mudança de banco.
- Ideias de visual para depois (Matheus quis deixar como está por enquanto): menos texto com detalhe ao tocar, sem repetir séries no foco, três mini cartões com anel, seta de variação contra a semana anterior, anel com cor da faixa, fundo com degradê suave.

### Treinos feitos
- Agrupados por mês (título com total do mês, fecha e abre), 10 por vez com "Ver mais 10 (N restantes)", card resumido com a cor do treino que abre as séries (ex: 10 × 57 kg); apagar ficou dentro do detalhe ("Apagar este treino").
- Ressalva: o app ainda baixa todos os treinos (índice e gráficos precisam); a tela é que desenha 10 por vez.

### Conferência
- Na prévia, com dados fictícios na conta de teste (3 treinos, 25 treinos de 05/10 a 02/12): índice 42 (Frequência 0, Séries 27, Progressão 100), batendo com a conta à mão. Prévias: 9-previa-indice-conta-teste.jpg, 9-previa-historico-por-mes.jpg.
- Depois do merge, o app oficial carrega a versão nova. Dados fictícios apagados (75 séries, 25 treinos, 7 dias da semana, 3 exercícios, 3 treinos, lista da semana zerada): conta de teste só com conta e perfil.

## Descanso por exercício (04/12, aprovado por Matheus na prévia; PR #2)
- Banco: coluna workout_plan_exercises.rest_seconds (sql/2026-12-04-treino-descanso-exercicio.sql), só acréscimo. Vazio = padrão: 60 s, ou o tempo que estava escolhido no aparelho (raiz_treino_descanso).
- Formulário do treino: seletor "Descanso" em cada exercício (Padrão, 30 s, 1 min, 1:30, 2 min, 3 min; 3 min é novo) e aviso com as referências: 1 a 2 min entre séries para hipertrofia e 2 a 3 min nos exercícios pesados (ACSM, 2009); 3 min trouxeram mais força e músculo que 1 min em homens treinados (Schoenfeld e colegas, 2016).
- Card do treino nos Modelos mostra "descanso 1:30" quando o exercício tem tempo próprio.
- Treino em andamento: Um por vez tem a fileira "Descanso deste exercício" acima das séries; Lista tem um seletor em cada exercício. O cronômetro usa o tempo do exercício da série marcada. Trocar durante o treino vale na hora e fica salvo no treino (vale mesmo se o treino for descartado). A fileira única de descanso do topo saiu.
- Modelos prontos entram com descanso Padrão (sem tempos inventados por exercício).
- Prévia na conta de teste: 10-previa-descanso-formulario.jpg, 10-previa-descanso-um-por-vez.jpg (barra em 1:29 com 1:30), 10-previa-descanso-lista.jpg. Gravação no banco conferida (30 s pelo formulário, 120 s trocando no treino). Dados de teste apagados (treino, 2 exercícios e rascunho do navegador).
- Conferido no app oficial depois do merge: a versão nova carrega e o formulário mostra o seletor Descanso (Padrão 1 min) ao adicionar exercício; cancelado sem salvar. Conta de teste segue só com conta e perfil. Checklist: linha 57.

## Metas de treino automáticas (04/12, aprovado por Matheus na prévia; PR #3)
- Decisão de Matheus: o progresso atualiza sozinho pelos treinos (em vez de só exibir).
- Banco: goals ganhou metric, metric_target, metric_per_week e metric_exercise (sql/2026-12-04-metas-treino-automaticas.sql), só acréscimo. metric vazio = meta por etapas, como antes.
- Três tipos:
  - Número de treinos: treinos concluídos desde o dia em que a meta foi criada.
  - Treinos por semana: semanas (segunda a domingo, desde a semana da criação) com pelo menos X treinos, até N semanas.
  - Carga num exercício: maior carga já registrada no exercício (inclusive antes da meta) contra o alvo em kg.
- Dia da criação no horário local (created_at vem em UTC; erro achado e corrigido na prévia: meta criada depois das 21h contava a partir do dia seguinte).
- Concluir sozinha: ao concluir um treino, completeWorkoutGoals (src/lib/goals.js) marca done_at nas metas que este treino fez chegar a 100% e mostra "Meta cumprida: X!" com confete. Meta reaberta que já estava em 100% não é concluída de novo. Conta para as conquistas Meta Cumprida e Realizador.
- Treino, aba Semana: card "Metas de treino" abaixo do resumo, com barra, porcentagem, texto do progresso e prazo; "+ Meta" abre o formulário ali; tocar leva ao menu Metas ("Ver em Metas (N concluídas)").
- Menu Metas: formulário com "Por etapas" ou "Treino automática"; nome opcional com sugestão (ex: "Fazer 50 treinos", "Supino reto: 80 kg"); área vem em Saúde. Card mostra o texto do progresso; meta automática não tem etapas. Quadro: Em andamento quando há progresso. Início mostra a porcentagem.
- Arquivos: src/lib/goals.js, src/components/ui/WorkoutGoalFields.jsx, MetasView.jsx (GoalForm exportado), TreinoView.jsx (WorkoutGoals), InicioView.jsx, App.jsx (TreinoView recebe onNavigate), index.css (.wg-*).
- Prévia na conta de teste: meta de 2 treinos foi de 50% a concluída sozinha; carga 70 de 80 kg (88%); 2 por semana por 8 semanas = 1 de 8 (13%). Prints: 11-previa-metas-treino-card.jpg, 11-previa-meta-cumprida.jpg, 11-previa-metas-formulario.jpg, 11-previa-metas-lista.jpg. Dados de teste apagados (3 metas, 2 treinos, 2 séries, 1 treino e 1 exercício, rascunho).
- Observação: no Treino o formulário abre dentro do card (caixa dentro de caixa); Matheus aprovou assim.
- Conferido no app oficial depois do merge: a versão nova carrega. Na conta de teste (sem treinos) a Semana mostra só "Você ainda não tem treinos", como antes; o card Metas de treino aparece quando a conta tem treinos (visto na prévia). Checklist: linha 58.

## Treino no calendário (07/12, aprovado por Matheus na prévia; PR #4)
- O treino deixou de ficar isolado: aparece como compromisso no Seu dia e na Semana da Rotina, na cor do treino. Não vira hábito nem tarefa: só se marca concluindo o treino na aba Treino.
- Banco: workout_schedule ganhou start_time ('HH:MM') e duration_min (10 a 300), vazios por padrão (sql/2026-12-07-treino-calendario.sql), só acréscimo.
- Editar semana: cada dia com treino tem horário e duração (30 min a 2h, padrão 1h). Sem horário no dia, vale o horário padrão do treino (workout_plans.start_time, campo renomeado no formulário para "Horário padrão"); sem nenhum dos dois, o treino fica em "Sem horário" no Seu dia.
- Seu dia: bloco na faixa de horários com ícone de haltere, "10:00 - 11:15 · treino"; feito = visto e bloco esmaecido (substituído mostra "feito: B"). Entra no resumo do cartão recolhido. Tocar abre o Treino.
- Semana da Rotina: o treino de cada dia no topo, com horário e situação (Feito, Feito: B, Passou sem treino; "(extra)" para treino feito em dia de descanso). Tocar abre o Treino.
- Porcentagem do dia (Início): linha "Treino 0/1" nos dias com treino programado; o anel é a média de hábitos, tarefas e treino. Descanso não conta. Treino substituído conta como feito.
- Aba Treino: card de hoje e lista da semana mostram o horário do dia.
- Lembrete: send-reminders usa o horário do dia e, se vazio, o do treino. Publicada no Supabase (versão 4) depois do merge.
- Atualização entre telas: evento raiz-workout-changed ao salvar a semana, salvar um treino, concluir e apagar um treino feito.
- Arquivos: src/lib/workoutDay.js (slotFor, workoutForDay, useWorkoutRange), DayTimeline.jsx, InicioView.jsx, SemanaPanel.jsx, RotinaView.jsx, App.jsx, TreinoView.jsx (WeekEditor), Icons.jsx (DumbbellIcon), index.css (.day-tl-block.workout, .week-workout, .wk-edit-slot), supabase/functions/send-reminders/index.ts.
- Prévia na conta de teste (Seg 10:00 por 75 min, Qua usando as 18:00 do treino, Sex sem horário): bloco 10:00 - 11:15 e Treino 0/1 no Início (12-previa-seu-dia.jpg). Dados de teste apagados (semana, 2 treinos, 2 exercícios): conta de teste só com conta e perfil.
- Conferido no app oficial depois do merge, conta do Matheus: Semana da Rotina com A a E nas cores dos treinos e o A de hoje marcado Feito sozinho (12-depois-semana-rotina-app-real.jpg).
- Ida ao Google Agenda continua dependendo do envio Raiz para Google (linha 53 da checklist).

## Ajustes de 07/12 (pedidos do Matheus, aprovados na prévia)
- **Editar semana com cara de botão (PR #5):** o link de texto virou pílula verde clara com borda suave e ícone de lápis (classe .pill-btn em index.css, reaproveitável); no celular fica mais alto (40 px) para o toque.
- **Seu dia com as 24 horas (PR #6):** a faixa de horários passou a ir sempre de 0h a 23h (antes começava em 6h ou depois e terminava em 23h). Folga de 12 px em cima e embaixo para o rótulo do topo não ficar cortado. Sem 0h repetido no fim (Matheus: só faria sentido com rolagem infinita); o espaço das 23h às 24h continua, para compromissos até meia-noite. Segue abrindo uma hora antes de agora.

## Figuras novas do ChatGPT no app (07/12, aprovado por Matheus; ramo treino-figuras-chatgpt)
- As 40 figuras do Workout Guide trocadas pelas do ChatGPT (figuras-chatgpt/). Script: gerar-figuras-chatgpt.py (recorta a margem branca, centraliza num quadrado com folga de 6%, deixa o quase branco em branco puro).
- Dois tamanhos em raiz-react-source/public/exercicios/: p/ (160 px, figurinhas, 168 KB as 40) e g/ (720 px, ficha e treino um por vez, 1,1 MB as 40). Chave `fig` em src/lib/exercises.js = nome do arquivo (ex: supino-reto); GROUP_FIG atualizado.
- src/lib/exerciseFigures.js apagado; ExerciseFigure.jsx agora mostra uma imagem (size p ou g).
- Sem internet: o service worker guarda as 80 imagens no cache raiz-figuras-v1 na instalação e serve /exercicios/ do cache. Se trocar alguma figura, mudar a versão do cache em public/sw.js.
- Tema escuro: testadas duas opções na prévia (13-previa-figuras-chatgpt-temas.png): cartão claro ou filtro invert + hue-rotate. Matheus escolheu o cartão claro (#F4F3EE) para ver bem o exercício; o filtro foi descartado. No claro, mix-blend-mode multiply faz o branco sumir no cartão.
- Créditos do Workout Guide/Everkinetic retirados do Perfil e da aba Modelos (nenhuma figura antiga sobrou).
- Próximo: variações novas (Voador/peck deck e outras que Matheus vai escolher), no mesmo estilo.

## Histórico das figuras do Treino (para voltar, se um dia precisar)
Decisão de 07/12/2026 (Matheus): usar só as figuras do ChatGPT; as antigas ficam apenas documentadas aqui, fora do app, e sem crédito no Perfil.

| Período | Origem | Onde está |
|---|---|---|
| 03/12 (descartadas) | Desenhos próprios em SVG e figuras do Gemini | descartado-prompts-gemini.md |
| 03/12 a 07/12 | Workout Guide (github.com/bryllim/workout-guide, pasta packages/workout-guide/assets/<slug>/frame-1..3.svg), base Everkinetic, licença CC BY-SA 4.0 | Mapa nome no Raiz e slug: mapa-40-exercicios.py; quadro escolhido: quadros-escolhidos.py; vermelho: poligonos-vermelho.py; gerador: gerar-figuras.mjs; arquivo final src/lib/exerciseFigures.js no commit e59a879 (antes do PR #7) |
| desde 07/12 | ChatGPT, geradas por Matheus | figuras-chatgpt/ (originais 1024 px) e gerar-figuras-chatgpt.py |

Para voltar às antigas: recuperar o arquivo com `git show e59a879:raiz-react-source/src/lib/exerciseFigures.js`, o ExerciseFigure.jsx do mesmo commit e as chaves `fig` antigas de src/lib/exercises.js, e repor no Perfil o crédito obrigatório da licença CC BY-SA 4.0 ("Workout Guide (Bryl Lim) a partir de Everkinetic, licença CC BY-SA 4.0, modificadas").

### Conferência das figuras novas (07/12, PR #7)
- No app real (conta do Matheus, PC): figurinhas novas nos cards dos treinos e ficha do Supino reto com a figura de 720 px. Créditos do Workout Guide não aparecem mais. O cache raiz-figuras-v1 tem as 80 imagens, então funcionam sem internet. Nenhum dado de teste criado. Depois: 13-depois-figuras-chatgpt-app-real.jpg.
