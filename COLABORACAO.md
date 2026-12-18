# Raiz: trabalho conjunto entre Claude, ChatGPT e outras IAs

Matheus usa mais de uma IA no mesmo repositório. Uma não lê a memória da outra, então **este arquivo é o único canal entre elas**. Ele é curto de propósito, para custar poucos tokens.

## Como usar (economia de tokens)
1. **Ler este arquivo uma vez, no começo da sessão.** Não reler durante o trabalho, a não ser que Matheus avise que outra IA mexeu no meio.
2. **Não ler o arquivo morto** (`registro/COLABORACAO-ARQUIVO.md`) nem os READMEs de `registro/`, salvo se a tarefa pedir um detalhe do passado.
3. **Escrever só quando um lote entra na main:** uma entrada de 2 ou 3 linhas no Diário, mais a atualização do "Estado atual". Passos intermediários não entram.
4. **O Diário guarda só as 4 entradas mais novas.** Ao acrescentar uma nova, mover a mais velha para o arquivo morto, em lote, sem pressa.
5. O detalhe de cada etapa fica no README da pasta da etapa em `registro/`, que só se lê quando necessário.
6. **Economia de tokens (Matheus pediu em 11/12):** fazer só o que foi pedido. Não rodar verificação, conferência ou teste extra que Matheus não pediu e que não seja necessário; se ele disser que já conferiu, não conferir de novo. Se ele pedir, fazer. Dúvida pequena: decidir e seguir, sem pergunta. Não reler arquivos já lidos, não listar o repositório inteiro, ler só o trecho que a tarefa precisa. Resposta final curta.
7. **Ao encerrar uma sessão** (por cansaço, limite de créditos ou fim do dia), mesmo sem lote pronto: atualizar "Estado atual" e o bloco "Retomada" abaixo, para outra IA continuar. Se houver trabalho no meio, ele fica commitado no ramo; ramo não terminado entra em "Em andamento".

## Regras de trabalho
- **Ninguém trabalha direto na main.** Cada um usa o próprio ramo: Claude `<assunto>`; ChatGPT `chatgpt/<assunto>`; outra IA `<nome-da-ia>/<assunto>`.
- **Na main só entra PR aprovado por Matheus**, que antes vê a prévia em `https://<ramo>.app-raiz.pages.dev` (no nome do ramo, a barra vira hífen).
- **Não mexer em arquivo que o outro usa:** registrar em "Em andamento" o ramo e os arquivos, e apagar a linha ao terminar. Se o arquivo estiver na lista do outro, parar e avisar Matheus.
- **Divisão padrão:**
  - ChatGPT (e outras IAs): gerar figuras e, quando Matheus pedir, código no próprio ramo. O conector do ChatGPT não sobe imagem: Matheus baixa a figura e anexa no chat do Claude, que guarda em `registro/etapa-9-treino-biblioteca/figuras-chatgpt/` (WebP ou PNG, nome do arquivo = exercício sem acento).
  - Claude: conferir figuras, colocar no app (exercises.js, gerar-figuras-chatgpt.py, sw.js), código em geral, prévias e PRs.
  - Supabase e outras ferramentas (Cloudflare, GitHub, etc.): **qualquer IA pode mexer, desde que Matheus autorize de forma clara naquele pedido** (regra de 11/12). Sem autorização explícita, só leitura. Quem mexer guarda o SQL em `sql/` (quando houver) e registra no Diário o que foi feito (o quê, onde, resultado), para as outras IAs continuarem. Nunca escrever chave, senha ou token em arquivo ou commit.
- **Dados fictícios para ver o resultado:** ao entregar uma tela nova, Claude coloca dados de exemplo na conta de teste `matheusnoem@gmail.com` (id 74e1d03f-08c5-46b1-bcc3-1d99542b814d) e não precisa apagar depois. Nunca na conta principal.
- **Sem rolagem infinita:** toda lista nova mostra um limite (ex.: 7 itens) e um botão "Ver mais" ou paginação. Matheus pediu em 09/12.

## Protocolo obrigatório de design

Toda IA deve consultar [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) antes de criar, modificar ou revisar qualquer interface do Raiz. O manual é a referência oficial do aplicativo. Seu cumprimento é requisito obrigatório de toda revisão de interface.

Nenhuma IA pode substituir a identidade visual aprovada por suas preferências estéticas. Para revisar telas, há duas skills auxiliares em `.claude/skills/` (`mobile-native` e `web-design-guidelines`); qualquer IA pode ler o `SKILL.md` delas, e o manual prevalece. Propostas que contrariem ou modifiquem o padrão oficial exigem autorização explícita de Matheus antes da implementação. Registre toda nova decisão aprovada no manual junto com a implementação.

## Estado atual
- **Treino, biblioteca:** 79 exercícios no app, todos com figura. Listas de 07/12 e 09/12 concluídas (inclui mergulho nas paralelas refeito).
- **ABCDE (09/12):** o modelo e a conta principal de Matheus (matheus9130) usam as variações que ele faz: francês e testa na polia (A e E), rosca scott na máquina (B e E), remada baixa aberta (B). A conta matheusnoem@gmail.com não foi alterada.
- **Revisão de figuras (09/12):** os 6 do Lote A foram corrigidos e estão na main (mergulho nas paralelas, abdutora, agachamento sumô, leg press, cadeira flexora, remada baixa aberta). Faltam, como detalhe e sem urgência, os do Lote B em `registro/etapa-9-treino-biblioteca/PROMPT-CORRECAO-VERMELHO.md`: búlgaro, afundo, stiff, tríceps coice, crucifixo inverso com halteres e supino inclinado (opcionais: supino inclinado com halteres e fly inclinado). Levantamento terra: a da main tem o vermelho certo mas roupa estranha; pedir de costas, com regata e bermuda. Mergulho nas paralelas: na miniatura o vermelho pode parecer ombro.
- **Ideias do Evolua Já (análise em `claude/analise-evolua-ja.md` no projeto do Claude):** na main: 1 (sequência com folga: já existia), 2 (diário com 3 coisas boas e plano se X, então Y), 3 (sono no Diário), 4 (hábitos para largar, seção na página de Hábitos), 5 (evolução por áreas em Conquistas, abaixo do cartão de nível), 6 (lembrete gentil às 21h, só se nada foi registrado; chave no Perfil; função `send-reminders` versão 5 publicada) e 7 (estudos com revisão em 1, 7 e 30 dias; o menu Foco passou a se chamar Estudos). O diário também lembra se os detalhes ficaram abertos ou fechados (neste aparelho). 8 (finanças: cartão com fatura, parcelado e saldo atual e projetado, aba Cartões) também está na main. A 9, lazer como área e conquista, foi **descartada por Matheus** em 16/12. Estudos (10/12): tela com abas Hoje, Cronômetro, Matérias e Histórico; matérias com meta semanal; anotação na sessão; sequência de dias; gráfico por semana; área e 8 conquistas de Estudos; estudo agendado com data e hora opcional aparece no Seu dia, junto com os hábitos de hoje. Ideias de estudo ainda não feitas: prova ou entrega com data e contagem regressiva; flashcards com repetição espaçada.
- **Ideias guardadas:** cardio e antebraço abaixo. Cardio e antebraço (rosca de punho, rosca inversa) ainda não existem na biblioteca.
- **API do Raiz v1 (11/12, Kafka, PR #36 mergeada):** v1 só tarefas e Seu dia, para Kafka e outros agentes que Matheus quiser no futuro. Endpoints GET /v1/health, /v1/day, /v1/tasks, POST /v1/tasks e PATCH /v1/tasks/:id, em `supabase/functions/raiz-api/index.ts`; contrato em `docs/API.md`; tabela `public.api_keys` em `sql/2026-12-10-raiz-api.sql`, uma chave por agente, hash SHA-256, revogação individual. SQL aplicado e função publicada pelo Claude; chave kafka gerada, a primeira foi exposta no chat e revogada, uma nova foi gerada e guardada no Secure Vault; teste ponta a ponta do Kafka OK (health, dia, criar e concluir tarefa).
- **Visual (14/12, Kafka, PRs #41 e #42 mergeadas):** revisão com a skill de terceiro apple-design-skill (dickwu, não oficial da Apple; guia em texto, instalar não é necessário para o Kafka aplicar), diagnóstico com itens 1 a 7 salvo no workspace do Kafka. PR #41 (merge 980a94e): contraste de texto acima de 4,5:1 e fim da grade de estatísticas repetida na Início. PR #42 (merge c70c1b8): itens 3 a 7 no app geral, lista com divisória nas seções secundárias, escala de letra curta com corpo maior, cor de área só no pontinho, textos vazios com voz própria e broto como elemento de assinatura. Decisões do Matheus, não desfazer: nada de arredondamento grande, cantos 14/10px, PR #40 (piloto estilo Muse) descartado e não aplicar; broto minimalista só de traço verde, sem flor e sem arte colorida infantil; botão destrutivo com cara de botão, não link de texto; seção "Seu dia" mantém fundo branco de cartão; fonte continua Inter por enquanto.
- **API do Raiz v2 (11/12, Kafka, PR #38 mergeada; no ar, função versão 3):** Seu dia completo (tarefas, hábitos, estudos, treino com exercícios, compromissos e metas com data) e novos endpoints GET /v1/habits, POST /v1/habits/:id/done, POST /v1/habits/:id/progress, GET /v1/goals e GET /v1/study, no mesmo `supabase/functions/raiz-api/index.ts`; contrato em `docs/API.md`. Sequência de hábito recalculada dentro da função, com a mesma regra do front-end. Sem mudança de banco na v2 e sem chave nova: a chave kafka continua valendo.

- **Refinamento visual, lote 1 (ChatGPT, ramo `chatgpt/refinamento-visual`):** CSS atualizado com paleta, contraste do calendário, botões, foco visível, tamanhos e espaçamentos. Aprovado por Matheus e publicado em 16/12.

- **Refinamento visual, lote 2 (ChatGPT, mesmo ramo):** largura por módulo, grades semanais e quadro de metas adaptáveis, calendário limitado e gráfico de estudos ampliado. Aprovado por Matheus.
- **Refinamento visual, lote 3 (ChatGPT, mesmo ramo):** rótulos, foco da ficha, calendário por teclado, botões e textos. Build OK, lint com os mesmos 3 avisos anteriores. Componentes testados no Chromium com dados simulados. Aprovado por Matheus.
- **Lote 3.1 (15/12, ChatGPT, chatgpt/refinamento-visual):** calendário alinhado, autenticação por teclado, rótulos, títulos, abas, seletores de cor e textos. Build OK, mesmos 3 avisos de lint. Chromium local com dados fictícios, 44 capturas antes e 44 depois. Alinhamento com desvio de 0 px em 320/390/768/1366/1440 nos dois temas. Prévia externa ainda sem confirmação.
- **Lote 4A (15/12, ChatGPT, chatgpt/refinamento-visual, cdcc2f1):** ações prioritárias em verde, abas sublinhadas, seletores locais segmentados, indicadores, estados vazios e consulta do Perfil. Build OK e mesmos 3 avisos de lint. Chromium local com dados simulados, teclado, toque emulado e temas claro e escuro. 66 pares de capturas contra 31fffed. Prévia externa sem confirmação.

- **Lote 4B (15/12, ChatGPT, chatgpt/refinamento-visual, 854247a):** composição dos dez módulos por dispositivo, controles de toque e marcador do horário restrito à régua de Seu dia. Build OK, mesmos 3 avisos de lint. Chromium com dados fictícios e Inter via Fontsource, 320/390/768/1366/1440, dois temas e menu lateral aberto/recolhido no desktop. 102 comparações com cdcc2f1 no Drive. Prévia externa sem confirmação (proxy 403).

- **Lote 4C aprovado visualmente por Matheus** em `chatgpt/refinamento-visual` (485fd21 a 921ff98). Selos, níveis, broto, ícones, mensagens e movimento validados em Chromium com dados fictícios. ZIP preservado, envio ao Drive pendente.
- **Manual oficial criado** em [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md). Consulta obrigatória por todas as IAs. A auditoria do Lote 5 foi concluída sem alterações no aplicativo.

- **Lote 5.1 (ChatGPT, `chatgpt/refinamento-visual`, e39294c)** A01 a A03 implementados em App.jsx, Sidebar.jsx e index.css. Menu móvel modal, foco e contraste dos campos (mínimos de 3,29:1 no claro e 4,15:1 no escuro). Chromium com dados fictícios nas cinco larguras e dois temas. Build OK e três avisos de lint preexistentes.

- **Lote 5.2 (ChatGPT, `chatgpt/refinamento-visual`, 540bba8)** Matheus aprovou o 5.1. M01 a M04 e B01 implementados. Datas por extenso, erros e confirmações de autenticação, gráfico de saldo, avisos e toque nas grades. Build OK, mesmos três avisos de lint. Chromium com dados fictícios nas cinco larguras e dois temas, incluindo regressão do menu e contraste. Exceção de largura a 320 px registrada no manual. Pendentes Safari, aparelhos físicos e leitores de tela.

- **Lote 5.4 (ChatGPT, `chatgpt/refinamento-visual`, 77de2a6)** Após auditoria 5.3, P01 corrigida no service worker e ícone maskable de R04 incluído. [Testes e limites](docs/PWA.md). Build e lint passaram com os avisos anteriores.

- **Ajustes desktop, Parte 1 (ChatGPT, `chatgpt/ajustes-desktop`, base aeab0dd)** Coluna útil de 860 px, exceções para Semana e Quadro, Perfil, barra de nível, ações, carregamento e calendário claro. Desvio de 0 px entre títulos no Chromium a 1366 e 1536 px, nos dois temas e estados da lateral. Build OK e três avisos anteriores de lint.

- **Ajustes desktop, Parte 2 (ChatGPT, `chatgpt/ajustes-desktop`)** Itens 5 a 11. Textos e barras de Finanças, horários de Rotina e Estudos, faixa móvel, Seu dia, Conquistas e alinhamento de Remover. Chromium com dados fictícios, dois temas e lateral aberta/recolhida no desktop. Build OK e três avisos anteriores de lint.

- **Ajustes desktop, itens 12 a 14 (ChatGPT, `chatgpt/ajustes-desktop`)** Gráfico semanal com 8 px livres, cartão do dia e selo compartilhado de treino. Chromium com dados fictícios em cinco larguras e dois temas. Contraste mínimo de 9,17:1 nos selos. Build OK, três avisos anteriores de lint.

- **Ajustes móveis, itens 15 e 16 (ChatGPT, `chatgpt/ajustes-desktop`)** Ficha acima das barras com fechamento sempre visível e etiqueta hábito inteira. Chromium com toque e área segura emulados, ficha em 390 × 667 e 390 × 844 e etiquetas em 320 e 390 px, ambos os temas. Build OK e três avisos anteriores de lint.

- **Figuras do Treino (16/12, Claude, `claude/figuras-treino`, base 3fce665)** 36 figuras antigas com traço cinza fino reforçadas para o peso das novas (script `registro/etapa-9-treino-biblioteca/reforcar-tracos.py`). Cantos brancos no Safari corrigidos com recorte e isolamento do cartão. Cache de figuras v2. Inclui tudo de `chatgpt/ajustes-desktop`. Publicado em 16/12.

- **Proporções (ChatGPT, `chatgpt/proporcoes`, base `e61de31` de `claude/figuras-treino`)** Menu, barras, ações compactas, agenda, Perfil e Conquistas. Desenho separado do alvo de toque. Inclui a correção das tarefas em horas seguidas no Seu dia (`37cd176`). Publicado em 16/12.

- **Conector MCP do Raiz (18/12, Claude, `claude/conector-mcp`):** função `raiz-mcp` no ar em `https://hjpbvfcmhuhhpwvlhewv.supabase.co/functions/v1/raiz-mcp`, para adicionar no claude.ai como conector personalizado. Configurar: (1) Matheus gera a chave `claude` no SQL Editor do Supabase com o SQL de [docs/MCP.md](docs/MCP.md) (a chave aparece só na tela dele, nunca no chat); (2) claude.ai, Configurações > Conectores > Adicionar conector personalizado, URL acima, e em Configurações avançadas Client ID `raiz-claude` e Client Secret = a chave; (3) Conectar. Revogar: `update public.api_keys set revoked_at = now() where label = 'claude' and revoked_at is null;`. Google Agenda: o Claude cria os eventos com o conector do Google Agenda, com marcador `raiz:tarefa:<id>` para não duplicar.

## Retomada (para qualquer IA continuar)
- **Decisões de 16/12:** figuras do Treino (Lote B) e cardio/antebraço ficam para o futuro; Google Agenda segue adiado; site raizesagrada no Netlify fica como está, sem apagar. O próximo assunto é a **Etapa 7, preparar para vender**.
- **Ajustes desktop:** Parte 1 aprovada por Matheus em `6eb6f5a`. Matheus aprovou a Parte 2 (`583092c`) e os itens 12 a 14 (`bd944cf`). Itens 15 e 16 aprovados por Matheus em `3fce665`. Publicado em 16/12.
Matheus cola isto na IA que for continuar: *"Continuação do Raiz. Leia COLABORACAO.md no repositório matheusSfernandes/App-raiz, siga o Estado atual e a seção Retomada. Não trabalhe na main."*
- **Refinamento visual:** tudo na main desde 16/12, inclusive o 5.4 (modo sem internet). Pendentes PWA instalado e dispositivos físicos, inclusive o alvo Sair.
- **Pendências:** validar em aparelhos físicos, Safari e leitores de tela. Conferir datas em pt-BR nas configurações regionais dos dispositivos. Um possível refinamento botânico das medalhas depende de proposta e aprovação futura.
- **Outro assunto, fora do fluxo visual:** corrigir, se Matheus quiser, as figuras do Lote B acima (conferir uma a uma, ramo próprio, prévia). Senão, Matheus decide o próximo assunto (checklist do Raiz; Etapa 7, preparar para vender).
- **API do Raiz v2:** no ar. Falta só o teste ponta a ponta com a chave (dia, hábitos, progresso, metas, estudos, criar e concluir tarefa), por quem alcançar o host do Supabase; depois apagar a tarefa de teste e desmarcar o hábito de teste pelo app.
- **Quem não tem o Claude:** pode gerar figuras e conferir pelo prompt acima; mudanças no banco (Supabase) qualquer IA aplica se Matheus autorizar, e registra no Diário.
- **Regras de Matheus:** figuras em traço preto sobre fundo branco, mesma pessoa, só o músculo principal em vermelho #D64541; no portal da ABS nunca alterar nada; sem travessões nos textos.

## Em andamento
| Quem | Ramo | Arquivos | Desde |
|---|---|---|---|

## Diário
Formato: `### DD/MM · Quem · ramo`, 2 a 3 linhas.

### 18/12 · Claude · claude/conquista-na-tela
- Publicado na main com aprovação de Matheus. Conquista nova abre um cartão (`AchievementPopup.jsx`): o check vira o símbolo, confete de folhas (`LeafConfetti.jsx`) e som de marimba (`achievementSound.js`). O que já foi visto fica no aparelho. Sem notificação e sem mudança no banco. Nas prévias, `?testar-conquista` mostra o cartão sem alterar dados.
- **A verificar na Etapa 7:** leituras de treino (`workout_sets`) não são paginadas; acima do limite de linhas do Supabase, quilos e recordes saem errados.

### 18/12 · Claude · claude/conector-mcp
- Conector MCP do Raiz para o Claude: função `raiz-mcp` publicada no Supabase (versão 1, `verify_jwt` desligado), que repassa para a raiz-api v2. 10 ferramentas (dia, tarefas, hábitos, metas, estudos e itens com data para o Google Agenda). Login OAuth com a chave do agente como Client Secret. Arquivos: `supabase/functions/raiz-mcp/index.ts`, `docs/MCP.md`. Sem SQL novo.
- Matheus gerou a chave `claude` e conectou no claude.ai em 18/12; primeiro teste com a chave real OK (`raiz_dia` leu o dia certo).

### 16/12 · Claude · claude/erro-ao-marcar
- Publicado na main com aprovação de Matheus. Aviso quando marcar, apagar ou mudar a data não salva (`attempt()`); abertura pela cópia do aparelho (`lib/copy.js`); aviso fixo do que foi recusado após o modo sem internet; limpeza de versões antigas no `sw.js`; ícone de livro em Estudos. Detalhes em `docs/PWA.md` e no manual.

### 16/12 · Claude · claude/erro-ao-salvar
- Publicado na main com aprovação de Matheus. Formulários avisam e ficam abertos, com o texto, se o servidor recusar o salvamento (`must()` em `lib/must.js`).

### 16/12 · Claude · claude/carregamento-rapido
- Publicado na main com aprovação de Matheus, que testou no iPhone. Telas baixadas sob demanda e guardadas para uso sem internet (`docs/PWA.md`), fonte Inter em `public/fonts`, rascunho dos formulários (`lib/draft.js`), foco no campo com erro (`ui/FormHelp.jsx`) e tecla Enter do celular (`lib/enterKey.js`). Regras no manual, seção "Toque no celular e revisão de telas".

### 16/12 · Claude · claude/toque-no-celular
- Publicado na main com aprovação de Matheus, que testou no iPhone. Todo `:hover` só vale com mouse, resposta ao encostar o dedo e fim da piscada cinza (fim de `index.css`). Regras na seção "Toque no celular e revisão de telas" do manual; skills auxiliares em `.claude/skills/`.

### 16/12 · Claude · claude/desfoque-atras-da-logo
- Publicado na main com aprovação de Matheus. No app instalado, o iOS 26 borrava a logo e o menu; a faixa fixa e opaca `.top-edge` (12 px) serve para desligar esse efeito do sistema. Não remover. Matheus confirmou no iPhone em 16/12 que o borrão foi resolvido.

### 16/12 · Claude · claude/titulo-ao-lado e claude/barra-de-baixo
- Publicado na main com aprovação de Matheus. Celular: fora do Início, o título fica ao lado do botão do menu e rola com a página (só o botão é fixo). Barra de baixo com cinco itens; o Perfil abre só pelo menu. Regras em `docs/DESIGN-SYSTEM.md`.

### 16/12 · Claude · claude/habito-raiz-topo
- Publicado na main com aprovação de Matheus. O app passou a se chamar **Hábito Raiz** (login, menu, textos, ícone instalado). Exceções decididas por ele: a marca no topo do Início e os avisos do Supabase seguem "Raiz".
- Celular: no Início, plantinha e "Raiz" centralizados e fixos; nas outras telas o título volta ao corpo e só o botão do menu fica fixo; ao rolar, desfoque gradual no topo. Substitui a barra com nome da tela (`claude/menu-e-metas`). Regras em `docs/DESIGN-SYSTEM.md`.

### 16/12 · Claude · claude/saudacao-inicio
- Publicado na main com autorização de Matheus. No celular, data, saudação e frase do Início ficam no corpo da tela, não na barra (pedido dele); a barra do Início mostra a logo e "Raiz". Nas outras telas, o nome segue na barra.
- **Demanda para depois (não começar sem ele pedir):** primeira carga lenta de Metas e outras telas; guardar cópia dos dados no celular, mostrar na hora e atualizar por trás.

### 16/12 · Claude · claude/menu-e-metas
- Publicado na main com aprovação de Matheus. Celular: barra fixa com menu redondo e nome da tela, margem lateral de 20 px, letras de apoio menores e botões de criar em verde suave (fim de `index.css`); área vai na linha de baixo em Rotina e Hábitos. Matheus gosta do verde vivo e do contraste, mas achou o visual de 16/12 grande, apertado e com informação demais: manter o respiro.
- Metas mostra a última leitura da memória e atualiza por trás (`cachedGoals` em `goals.js`). `sw.js`: com internet fraca, abre a versão guardada após 2,5 s.

### 16/12 · Claude · claude/ajuste-iphone
- Publicado na main com aprovação de Matheus: contorno de foco some no toque e continua no teclado (`data-input` em `main.jsx`); no celular, topo, título, barra inferior e Seu dia recolhido mais compactos (fim de `index.css`). Não voltar às medidas antigas.

### 16/12 · Claude · chatgpt/proporcoes
- Publicado na main com aprovação de Matheus: visual novo, ajustes 1 a 16, figuras do Treino, proporções, lote 5.4 e correção da agenda do Seu dia. Build OK, lint com os 3 avisos anteriores. Próximas melhorias partem da main.

### 14/12 · Kafka · kafka/contraste-inicio e kafka/visual-geral-apple
- Visual novo na main: PR #41 (merge 980a94e) com contraste acima de 4,5:1 e sem a grade repetida da Início; PR #42 (merge c70c1b8) com os itens 3 a 7 da revisão feita com a apple-design-skill de terceiro (dickwu, não oficial da Apple), diagnóstico no workspace do Kafka. Detalhes e decisões do Matheus no Estado atual acima, não desfazer.
- PR #40 (piloto estilo Muse, cantos grandes) foi descartado pelo Matheus: não aplicar nem mergear.

### 11/12 · Claude · api-raiz (v2 no ar)
- Função `raiz-api` v2 publicada (versão 3 no Supabase, sem SQL novo, sem chave nova). Antes do deploy, juntei à v2 as correções que ela não tinha: roteador sem o prefixo `/raiz-api` e `horizon` nunca nulo no POST e no PATCH. Rótulo de chave passou a ser único só entre ativas (`sql/2026-12-10-raiz-api.sql`). Qualquer IA pode mexer no Supabase com autorização do Matheus (regras acima).
- **Falta:** teste ponta a ponta da v2 com a chave kafka. O ambiente do Claude não alcança o host do Supabase.

### 11/12 · Kafka · kafka/api-raiz-v2
- PR aberta, não mergeada: API v2 com Seu dia completo (tarefas, hábitos, estudos, treino com exercícios, compromissos e metas com data). Novos endpoints GET /v1/habits, POST /v1/habits/:id/done, POST /v1/habits/:id/progress, GET /v1/goals e GET /v1/study. Sequência de hábito recalculada na função, sem mudança de banco. Arquivos: `supabase/functions/raiz-api/index.ts`, `docs/API.md`.
- PR #38 aprovada e mergeada (merge 2539516). Deploy registrado na entrada de 11/12 do Claude.

### 10/12 · Kafka · kafka/api-raiz
- PR #36 aberta, não mergeada: API v1 só tarefas e Seu dia (GET /v1/health, /v1/day, /v1/tasks, POST /v1/tasks, PATCH /v1/tasks/:id). Chave por agente em `public.api_keys`, hash SHA-256, revogação individual. Arquivos: `supabase/functions/raiz-api/index.ts`, `docs/API.md`, `sql/2026-12-10-raiz-api.sql` (não aplicado).

