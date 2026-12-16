# Raiz offline | Lote 5.4

A correção de P01 e do ícone de R04 está em [public/sw.js](../raiz-react-source/public/sw.js), commit `77de2a6`. Base `2cb052d`. Aguardando aprovação de Matheus.

## Comportamento e manutenção

Antes, toda navegação bem-sucedida escrevia em `/` e excluía os arquivos de /assets/ ausentes na página. Ao consultar Termos ou Privacidade, o documento ocupava a raiz e a lista de recursos do aplicativo ficava vazia. A reprodução local e os registros links.txt e offline.png do 5.3 confirmaram a falha.

- A versão v4 usa seu próprio cache. A instalação requer uma cópia válida da aplicação antes da ativação. Uma instalação v3 já danificada precisa de conexão para receber a correção.
- Navegações para / e /index.html consultam a raiz pela rede sem usar o cache HTTP. Consultas simultâneas compartilham uma atualização. Parâmetros de navegação permanecem na URL do navegador e não entram na chave do cache.
- O HTML precisa ter status 200, tipo HTML, elemento raiz, fechamento e referências de módulo JS e folha CSS no formato atual do Vite. Cada recurso novo precisa de resposta 200 sem redirecionamento, MIME compatível e corpo legível, não vazio e sem início de marcação HTML. Reutilizamos caminhos com hash já guardados. A última gravação é o HTML em /, depois da conclusão das gravações dos recursos. Falhas mantêm a cópia anterior. Uma nova abertura com rede tenta novamente.
- Termos e Privacidade usam entradas distintas, /termos.html e /privacidade.html, incluindo os respectivos caminhos sem extensão. Cada documento fica disponível offline após consulta válida. Outras páginas não escrevem na raiz.
- Manifesto e ícones, incluindo o maskable 512, entram no pré-cache opcional. As figuras usam raiz-figuras-v2 (16/12); ao ativar, o worker apaga só os caches de figuras anteriores. Os dados, a sessão e a fila de sincronização continuam sob controle do aplicativo. O backup consulta dados remotos e o XLSX continua carregado sob demanda. Planeje usar rede para exportar.

## Telas sob demanda | 16/12

Cada tela, menos o Início, é um arquivo separado (`lib/lazyView.js`), baixado logo depois que o app abre. O `vite.config.js` escreve a lista desses arquivos em `<meta name="raiz-assets">`, e o worker guarda todos antes de trocar de versão. Assim as telas ainda não abertas também funcionam sem internet. O XLSX segue fora. Se uma tela não baixar, o app recarrega uma vez e depois mostra "Tentar de novo". A fonte `/fonts/inter-latin-5.woff2` entra no pré-cache e é lida primeiro da cópia local; ao trocar o arquivo, mude o nome.

## Abertura pela cópia, recusas e limpeza | 16/12

- **Abertura rápida (`lib/copy.js`):** Início, Rotina, Semana, Hábitos, Metas, Treino, Finanças, Estudos e o calendário do Histórico mostram a cópia do IndexedDB e atualizam por trás. A cópia só aparece se todas as consultas da tela estiverem guardadas. Na primeira abertura do dia, as tarefas de hoje mostram "Carregando tarefas…" até o servidor responder.
- **Sem voltar ao estado antigo:** só a leitura mais nova é aplicada. Se a pessoa fizer algo durante a atualização, os dados são lidos de novo. Marcar hábito espera a primeira atualização, porque a sequência depende dos congelamentos do dia. Gravações aceitas também atualizam a cópia (`patchCopies`).
- **Recusas:** gravação feita sem internet e recusada pelo servidor sai da fila e entra na lista `refused`, mostrada em `OfflineBar.jsx` até "Entendi". Erros 408, 429 e 5xx continuam na fila para nova tentativa.
- **Limpeza (`cleanAssets` no `sw.js`):** ficam os arquivos da versão atual e da anterior. A primeira execução só registra; a limpeza começa na abertura seguinte. Caches `raiz-*` de nomes antigos são apagados na ativação.

## Evidências locais

Chromium 156.0.8078.79 com Playwright, servidor local sem cache HTTP, rede externa bloqueada ou simulada e dados fictícios. Para o modo offline, o servidor também interrompeu as respostas.

| Verificação | Resultado |
|---|---|
| Primeira visita online e nova aba offline após controle pelo worker | Login renderizado em ambas |
| Link de cada documento no login, fechamento da aba e reabertura offline | Antes, a raiz mostrava o documento. Agora mostra o login e cada URL legal reabre seu próprio texto |
| Atualização com worker v4 entre builds de produção b7e75ba e 77de2a6 | JS index-sQBZrv0m e CSS index-5FLKmuKi preservados. Após reconectar, JS index-EmuhbZvz e CSS index-OHnpZEpD disponíveis offline |
| HTML legal em /, HTML no lugar de JS e corte na transferência do JS | Versão anterior abriu nos três cenários e na reabertura sem rede |
| Atualização do próprio worker de 2cb052d para v4 | Mudança de controlador e login offline |
| Recursos offline | 165 respostas 200 com SHA-256 igual ao build, incluindo manifesto, seis ícones e 158 WebP |
| Autenticação e módulos | Validação de envio vazio, login simulado, recarga da sessão offline. Navegação, seleção e conteúdo nos dez módulos online e offline a 1366 × 850 |
| Build e lint | Sucesso. Aviso de pacote acima de 500 kB e três avisos anteriores em MetasView.jsx, cards.js e AppDataContext.jsx |

## Limites

A primeira instalação precisa de rede e espaço disponível. Manter a versão anterior evita invalidar abas abertas. O navegador pode remover caches. Os testes de integridade por SHA-256 foram feitos no ensaio local. O worker verifica estrutura e tipos, sem executar ou autenticar o conteúdo do pacote. Rever a validação se o Vite mudar a marcação ou passar a exigir dependências adicionais para iniciar.

A regressão cobre abertura e navegação. Não foram exercitados PWA instalado, aparelhos físicos, Safari, prévia remota, sessão real, sincronização, exportação ou notificações. Não houve alteração visual ou nova auditoria de acessibilidade.
