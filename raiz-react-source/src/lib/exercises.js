// Biblioteca de exercícios do Raiz (fica dentro do app, funciona sem internet).
// O histórico e o gráfico de carga juntam os exercícios pelo nome, por isso os modelos
// usam sempre estes nomes padrão. "fig" é o nome da figura em public/exercicios/ (p = figurinha, g = ficha).

export const GROUPS = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Pernas', 'Glúteos', 'Panturrilha', 'Abdômen'];

export const EXERCISES = [
  { name: 'Supino reto', group: 'Peito', equipment: 'Barra e banco reto', fig: 'supino-reto', aka: ['supino'],
    tips: ['Pés firmes no chão e escápulas encaixadas no banco.', 'Desça a barra controlando até a linha do peito.', 'Empurre para cima sem travar os cotovelos.'] },
  { name: 'Supino inclinado', group: 'Peito', equipment: 'Barra e banco inclinado', fig: 'supino-inclinado',
    tips: ['Banco entre 30 e 45 graus.', 'Desça a barra até a parte de cima do peito.', 'Mantenha os ombros para trás durante toda a série.'] },
  { name: 'Supino declinado', group: 'Peito', equipment: 'Barra e banco declinado', fig: 'supino-declinado',
    tips: ['Prenda bem as pernas no apoio antes de tirar a barra.', 'Desça até a parte de baixo do peito.', 'Peça ajuda para tirar e devolver a barra.'] },
  { name: 'Supino reto com halteres', group: 'Peito', equipment: 'Halteres e banco', fig: 'supino-reto-halteres', aka: ['supino halteres', 'supino com halter', 'supino reto halter'],
    tips: ['Pés firmes no chão e ombros encaixados no banco.', 'Desça os halteres até a linha do peito, cotovelos a cerca de 45 graus do corpo.', 'Suba aproximando os halteres acima do peito, sem bater um no outro.'] },
  { name: 'Supino inclinado com halteres', group: 'Peito', equipment: 'Halteres e banco inclinado', fig: 'supino-inclinado-halteres', aka: ['supino inclinado halteres', 'supino inclinado com halter'],
    tips: ['Banco entre 30 e 45 graus.', 'Desça os halteres até a parte de cima do peito.', 'Suba em linha reta acima dos ombros, sem tirar as costas do banco.'] },
  { name: 'Pullover', group: 'Peito', equipment: 'Halter e banco reto', fig: 'pullover', aka: ['pullover com halter', 'pull over', 'pullover halter'],
    tips: ['Deitado atravessado no banco, só a parte alta das costas apoiada, quadril baixo.', 'Segure um halter com as duas mãos e leve atrás da cabeça, com os cotovelos levemente dobrados.', 'Volte até acima do peito, controlando a descida e sem arquear demais as costas.'] },
  { name: 'Supino na máquina', group: 'Peito', equipment: 'Máquina (chest press)', fig: 'supino-maquina', aka: ['chest press', 'supino maquina', 'supino sentado na máquina'],
    tips: ['Ajuste o banco para os pegadores ficarem na altura do meio do peito.', 'Costas apoiadas no encosto e ombros para trás.', 'Empurre até quase esticar os braços e volte devagar, sem deixar o peso bater.'] },
  { name: 'Fly', group: 'Peito', equipment: 'Halteres e banco', fig: 'fly', aka: ['crucifixo', 'crucifixo reto', 'fly com halteres'],
    tips: ['Cotovelos levemente dobrados do início ao fim.', 'Abra os braços até sentir o peito alongar, sem forçar o ombro.', 'Feche como se abraçasse uma árvore.'] },
  { name: 'Fly inclinado', group: 'Peito', equipment: 'Halteres e banco inclinado', fig: 'fly-inclinado', aka: ['crucifixo inclinado', 'fly inclinado com halteres'],
    tips: ['Banco entre 30 e 45 graus.', 'Cotovelos levemente dobrados do início ao fim, palmas uma de frente para a outra.', 'Abra até sentir a parte de cima do peito alongar, sem forçar o ombro, e feche acima do peito.'] },
  { name: 'Voador', group: 'Peito', equipment: 'Máquina (peck deck)', fig: 'voador', aka: ['peck deck', 'pec deck', 'fly na máquina', 'fly maquina', 'crucifixo na máquina', 'crucifixo maquina', 'voador máquina'],
    tips: ['Ajuste o banco para os pegadores ficarem na altura do peito.', 'Costas apoiadas no encosto e cotovelos levemente dobrados do início ao fim.', 'Feche à frente do peito sem bater os pegadores e volte devagar, sem passar da linha dos ombros.'] },
  { name: 'Crossover', group: 'Peito', equipment: 'Polia (cross)', fig: 'crossover', aka: ['cross over', 'crucifixo na polia'],
    tips: ['Um pé à frente e tronco levemente inclinado.', 'Traga as mãos juntas à frente do corpo, abaixo do peito.', 'Volte devagar, sem deixar o peso puxar os braços.'] },
  { name: 'Crossover polia baixa', group: 'Peito', equipment: 'Polia (cross)', fig: 'crossover-polia-baixa', aka: ['crossover baixo', 'crossover de baixo para cima', 'cross polia baixa'],
    tips: ['Polias na posição mais baixa e um passo à frente delas.', 'Suba as mãos em arco até a altura do peito, cotovelos levemente dobrados.', 'Volte devagar, sem deixar o peso puxar os braços para trás.'] },
  { name: 'Flexão', group: 'Peito', equipment: 'Peso do corpo', fig: 'flexao', aka: ['flexao de braco', 'flexão de braço'],
    tips: ['Corpo reto da cabeça aos pés, abdômen firme.', 'Mãos um pouco mais abertas que os ombros.', 'Desça até o peito quase encostar no chão.'] },

  { name: 'Puxada aberta', group: 'Costas', equipment: 'Polia alta (pulley)', fig: 'puxada-aberta', aka: ['puxada frontal', 'pulldown'],
    tips: ['Pegada mais aberta que os ombros.', 'Puxe a barra até a parte de cima do peito, peito estufado.', 'Não jogue o tronco para trás para ajudar.'] },
  { name: 'Puxada fechada', group: 'Costas', equipment: 'Polia alta e triângulo', fig: 'puxada-fechada', aka: ['puxada triângulo', 'puxada triangulo', 'puxada com triângulo', 'pulldown fechado'],
    tips: ['Coxas presas no apoio e tronco levemente inclinado para trás.', 'Puxe o triângulo até o alto do peito, levando os cotovelos para baixo e junto ao corpo.', 'Suba devagar até esticar os braços, sem tirar o quadril do banco.'] },
  { name: 'Pulldown com braços estendidos', group: 'Costas', equipment: 'Polia alta e barra reta', fig: 'pulldown-bracos-estendidos', aka: ['pulldown braços estendidos', 'pullover na polia', 'pulldown reto', 'straight arm pulldown'],
    tips: ['Tronco levemente inclinado à frente e quadril para trás.', 'Braços quase esticados: desça a barra em arco até as coxas.', 'Suba devagar até a altura dos ombros, sem dobrar os cotovelos.'] },
  { name: 'Barra fixa', group: 'Costas', equipment: 'Barra fixa', fig: 'barra-fixa', aka: ['barra'],
    tips: ['Comece com os braços estendidos.', 'Suba até o queixo passar da barra.', 'Desça controlando, sem balançar o corpo.'] },
  { name: 'Remada curvada', group: 'Costas', equipment: 'Barra', fig: 'remada-curvada',
    tips: ['Tronco inclinado à frente e coluna reta.', 'Puxe a barra em direção ao umbigo.', 'Aperte as escápulas no fim do movimento.'] },
  { name: 'Remada aberta', group: 'Costas', equipment: 'Barra T ou máquina com apoio', fig: 'remada-aberta', aka: ['remada cavalinho', 'remada t'],
    tips: ['Pegada aberta, cotovelos apontando para fora.', 'Puxe até a barra chegar perto do peito.', 'Mantenha a coluna reta, sem arredondar as costas.'] },
  { name: 'Remada baixa', group: 'Costas', equipment: 'Polia baixa', fig: 'remada-baixa', aka: ['remada sentada'],
    tips: ['Sente com a coluna reta e joelhos levemente dobrados.', 'Puxe o triângulo até o abdômen.', 'Volte devagar, sem curvar as costas.'] },
  { name: 'Remada baixa aberta', group: 'Costas', equipment: 'Polia baixa e barra reta longa', fig: 'remada-baixa-aberta', aka: ['remada aberta polia', 'remada sentada aberta', 'remada aberta na polia', 'remada baixa pegada aberta'],
    tips: ['Sentado com os pés na plataforma e as costas retas.', 'Pegada mais larga que os ombros, puxando a barra até o peito.', 'Cotovelos abertos para os lados e juntando as escápulas, sem balançar o tronco.'] },
  { name: 'Remada na máquina articulada', group: 'Costas', equipment: 'Máquina articulada', fig: 'remada-articulada', aka: ['remada articulada', 'remada máquina', 'remada maquina', 'remada hammer'],
    tips: ['Peito apoiado no encosto da frente durante toda a série.', 'Puxe os pegadores levando os cotovelos para trás e aproxime as escápulas.', 'Dá para fazer com os dois braços ou um de cada vez; volte devagar até esticar.'] },
  { name: 'Remada unilateral', group: 'Costas', equipment: 'Halter e banco', fig: 'remada-unilateral', aka: ['serrote'],
    tips: ['Apoie joelho e mão do mesmo lado no banco.', 'Puxe o halter em direção ao quadril.', 'Costas paralelas ao chão durante toda a série.'] },
  { name: 'Levantamento terra', group: 'Costas', equipment: 'Barra', fig: 'levantamento-terra', aka: ['terra'],
    tips: ['Barra perto da canela e coluna reta.', 'Suba empurrando o chão com as pernas.', 'Termine em pé, sem jogar o tronco para trás.'] },
  { name: 'Hiperextensão', group: 'Costas', equipment: 'Banco de hiperextensão', fig: 'hiperextensao', aka: ['extensão lombar', 'banco romano', 'cadeira romana', 'lombar', 'hiperextensão lombar'],
    tips: ['Quadril na beirada da almofada, pés presos e braços cruzados no peito.', 'Desça com as costas retas e suba até o corpo ficar alinhado, sem passar disso.', 'Movimento controlado, sem balançar nem estender demais a lombar.'] },

  { name: 'Desenvolvimento', group: 'Ombros', equipment: 'Halteres e banco', fig: 'desenvolvimento', aka: ['desenvolvimento com halteres'],
    tips: ['Costas apoiadas no banco.', 'Comece com os halteres na altura das orelhas.', 'Empurre para cima sem bater um halter no outro.'] },
  { name: 'Desenvolvimento na máquina', group: 'Ombros', equipment: 'Máquina de desenvolvimento', fig: 'desenvolvimento-maquina', aka: ['desenvolvimento máquina', 'desenvolvimento maquina', 'shoulder press', 'desenvolvimento articulado'],
    tips: ['Ajuste o banco para os pegadores começarem na altura dos ombros.', 'Costas apoiadas no encosto, sem arquear a lombar.', 'Empurre para cima sem travar os cotovelos e desça devagar.'] },
  { name: 'Desenvolvimento com barra', group: 'Ombros', equipment: 'Barra e banco com encosto', fig: 'desenvolvimento-barra', aka: ['desenvolvimento barra', 'desenvolvimento militar', 'militar', 'desenvolvimento sentado com barra'],
    tips: ['Costas apoiadas no encosto e pés firmes no chão.', 'Pegada um pouco mais larga que os ombros.', 'Empurre a barra para cima da cabeça sem arquear as costas e desça até a altura do queixo.'] },
  { name: 'Elevação lateral', group: 'Ombros', equipment: 'Halteres', fig: 'elevacao-lateral',
    tips: ['Cotovelos levemente dobrados.', 'Suba os braços até a altura dos ombros.', 'Desça devagar, sem dar impulso com o corpo.'] },
  { name: 'Elevação lateral na polia', group: 'Ombros', equipment: 'Polia baixa', fig: 'elevacao-lateral-polia', aka: ['elevação lateral polia', 'elevação lateral no cabo', 'lateral na polia', 'elevacao lateral polia'],
    tips: ['Fique de lado para a polia, com o cabo passando à frente do corpo.', 'Suba o braço para o lado até a altura do ombro, cotovelo levemente dobrado.', 'Segure no aparelho com a outra mão e desça devagar, sem balançar o corpo.'] },
  { name: 'Elevação frontal', group: 'Ombros', equipment: 'Halteres', fig: 'elevacao-frontal',
    tips: ['Suba o braço à frente até a altura dos ombros.', 'Tronco parado, sem balançar.', 'Pode alternar os braços ou subir os dois juntos.'] },
  { name: 'Remada alta', group: 'Ombros', equipment: 'Barra reta', fig: 'remada-alta', aka: ['remada alta com barra', 'remada vertical', 'upright row'],
    tips: ['Pegada fechada, na largura dos ombros ou um pouco menos.', 'Suba a barra rente ao corpo, com os cotovelos acima das mãos.', 'Pare na altura do peito e desça devagar, sem balançar o tronco.'] },
  { name: 'Crucifixo inverso', group: 'Ombros', equipment: 'Máquina (peck deck)', fig: 'crucifixo-inverso', aka: ['crucifixo invertido', 'voador invertido'],
    tips: ['Sentado de frente para o apoio, peito encostado e coluna ereta.', 'Abra os braços para trás e para os lados até a linha dos ombros.', 'Trabalha a parte de trás do ombro: use pouco peso e volte devagar.'] },
  { name: 'Crucifixo inverso com halteres', group: 'Ombros', equipment: 'Halteres', fig: 'crucifixo-inverso-halteres', aka: ['crucifixo inverso halteres', 'elevação posterior', 'elevacao posterior', 'voador invertido com halteres'],
    tips: ['Joelhos levemente dobrados e tronco inclinado à frente, costas retas.', 'Abra os braços para os lados com cotovelos levemente dobrados, até a altura dos ombros.', 'Use carga leve e desça devagar, sem dar impulso com o tronco.'] },
  { name: 'Face pull', group: 'Ombros', equipment: 'Polia alta com corda', fig: 'face-pull', aka: ['facepull', 'puxada para o rosto', 'puxada de corda para o rosto'],
    tips: ['Polia na altura do rosto e um passo atrás para o cabo ficar esticado.', 'Puxe a corda em direção ao rosto, abrindo as mãos para os lados das orelhas.', 'Cotovelos altos e abertos; leve não é problema, o movimento é de ombro e não de braço.'] },
  { name: 'Encolhimento', group: 'Ombros', equipment: 'Halteres', fig: 'encolhimento',
    tips: ['Braços estendidos ao lado do corpo.', 'Suba os ombros em direção às orelhas.', 'Segure um segundo em cima e desça devagar.'] },

  { name: 'Rosca direta', group: 'Bíceps', equipment: 'Barra (reta ou W)', fig: 'rosca-direta',
    tips: ['Cotovelos colados ao corpo.', 'Suba a barra sem balançar o tronco.', 'Desça até quase estender os braços.'] },
  { name: 'Rosca na polia', group: 'Bíceps', equipment: 'Polia baixa e barra reta', fig: 'rosca-polia', aka: ['rosca polia', 'rosca no cabo', 'rosca direta na polia'],
    tips: ['De frente para a polia baixa, um passo atrás para o cabo ficar esticado.', 'Palmas para cima e cotovelos colados ao corpo.', 'Suba até contrair o bíceps e desça devagar, sem balançar o tronco.'] },
  { name: 'Rosca martelo', group: 'Bíceps', equipment: 'Halteres', fig: 'rosca-martelo',
    tips: ['Palmas das mãos viradas uma para a outra.', 'Cotovelos parados ao lado do corpo.', 'Suba e desça controlando.'] },
  { name: 'Rosca scott', group: 'Bíceps', equipment: 'Banco scott e barra W', fig: 'rosca-scott',
    tips: ['Parte de trás do braço apoiada no banco.', 'Não estenda o braço todo na descida.', 'Suba sem tirar o cotovelo do apoio.'] },
  { name: 'Rosca scott na máquina', group: 'Bíceps', equipment: 'Máquina scott', fig: 'rosca-scott-maquina', aka: ['scott máquina', 'scott maquina', 'rosca scott máquina', 'rosca scott maquina', 'scott na máquina'],
    tips: ['Ajuste o banco para a parte de trás dos braços ficar toda apoiada na almofada.', 'Palmas para cima, cotovelos parados no apoio.', 'Suba até contrair o bíceps e desça sem estender os braços por completo.'] },
  { name: 'Rosca alternada', group: 'Bíceps', equipment: 'Halteres', fig: 'rosca-alternada',
    tips: ['Um braço de cada vez.', 'Gire a palma para cima enquanto sobe.', 'Cotovelos parados ao lado do corpo.'] },
  { name: 'Rosca inclinada', group: 'Bíceps', equipment: 'Halteres e banco inclinado', fig: 'rosca-inclinada', aka: ['rosca inclinada com halteres', 'rosca no banco inclinado'],
    tips: ['Banco inclinado e costas apoiadas, com os braços caindo para trás do tronco.', 'Palmas para cima e cotovelos parados.', 'Suba sem tirar o ombro do encosto e desça até esticar quase por completo.'] },
  { name: 'Rosca concentrada', group: 'Bíceps', equipment: 'Halter e banco', fig: 'rosca-concentrada', aka: ['rosca concentrada com halter', 'concentrada'],
    tips: ['Sentado, apoie o cotovelo na parte de dentro da coxa.', 'Palma para cima: suba o halter em direção ao ombro sem tirar o cotovelo do lugar.', 'Desça devagar até quase esticar o braço.'] },

  { name: 'Tríceps corda', group: 'Tríceps', equipment: 'Polia alta com corda', fig: 'triceps-corda', aka: ['triceps na corda'],
    tips: ['Cotovelos colados ao corpo.', 'Estenda os braços e abra a corda no final.', 'Volte só até o antebraço passar da linha do cotovelo.'] },
  { name: 'Tríceps na polia com barra', group: 'Tríceps', equipment: 'Polia alta e barra reta', fig: 'triceps-polia-barra', aka: ['triceps polia', 'tríceps pulley', 'triceps pulley', 'tríceps barra', 'pushdown'],
    tips: ['De frente para a polia alta, palmas para baixo.', 'Cotovelos colados ao corpo e parados: só os antebraços se mexem.', 'Empurre até esticar os braços e volte até a linha do peito, sem deixar os cotovelos subirem.'] },
  { name: 'Supino fechado', group: 'Tríceps', equipment: 'Barra e banco reto', fig: 'supino-fechado', aka: ['supino pegada fechada', 'supino fechado com barra', 'close grip', 'supino close grip'],
    tips: ['Mãos na barra na largura dos ombros, não mais perto que isso.', 'Cotovelos próximos ao corpo na descida.', 'Desça a barra até a parte baixa do peito e empurre até esticar os braços.'] },
  { name: 'Tríceps francês', group: 'Tríceps', equipment: 'Halter', fig: 'triceps-frances', aka: ['frances'],
    tips: ['Segure o halter com as duas mãos acima da cabeça.', 'Desça atrás da cabeça dobrando só os cotovelos.', 'Cotovelos apontando para cima, perto da cabeça.'] },
  { name: 'Tríceps francês na polia', group: 'Tríceps', equipment: 'Polia baixa com corda', fig: 'triceps-frances-polia', aka: ['frances polia', 'francês na polia', 'triceps frances polia', 'tríceps francês no cabo', 'frances no cabo'],
    tips: ['De costas para a polia baixa, corda segurada atrás da cabeça e um pé um pouco à frente.', 'Cotovelos apontando para cima, perto da cabeça, e parados.', 'Estenda os braços acima da cabeça e volte devagar, só dobrando os cotovelos.'] },
  { name: 'Tríceps testa', group: 'Tríceps', equipment: 'Barra W e banco', fig: 'triceps-testa',
    tips: ['Deitado, braços apontando para o teto.', 'Desça a barra em direção à testa dobrando os cotovelos.', 'Mexa só os antebraços, cotovelos parados.'] },
  { name: 'Tríceps testa na polia', group: 'Tríceps', equipment: 'Polia alta com corda', fig: 'triceps-testa-polia', aka: ['testa polia', 'testa na polia', 'triceps testa polia', 'tríceps testa no cabo', 'testa no cabo'],
    tips: ['De costas para a polia alta, uma perna à frente e o tronco levemente inclinado.', 'Corda atrás da cabeça, cotovelos apontando para a frente e parados.', 'Estenda os braços para a frente e para cima, e volte devagar sem abrir os cotovelos.'] },
  { name: 'Tríceps coice', group: 'Tríceps', equipment: 'Halter e banco', fig: 'triceps-coice', aka: ['coice', 'triceps coice', 'kickback', 'tríceps kickback'],
    tips: ['Uma mão e um joelho no banco, costas retas e quase paralelas ao chão.', 'Braço de trabalho parado junto ao corpo, paralelo ao chão.', 'Estenda o halter para trás até o braço ficar reto e volte devagar.'] },
  { name: 'Mergulho no banco', group: 'Tríceps', equipment: 'Banco', fig: 'mergulho-no-banco', aka: ['triceps banco'],
    tips: ['Mãos no banco atrás do corpo, dedos para a frente.', 'Desça até os cotovelos formarem um ângulo reto.', 'Quadril perto do banco.'] },
  { name: 'Mergulho nas paralelas', group: 'Tríceps', equipment: 'Barras paralelas', fig: 'mergulho-paralelas', aka: ['paralelas', 'mergulho paralelas', 'dips', 'mergulho'],
    tips: ['Corpo suspenso pelos braços, pernas dobradas e cruzadas atrás.', 'Desça com os cotovelos apontando para trás até os braços ficarem paralelos ao chão.', 'Tronco mais reto trabalha mais o tríceps; inclinado à frente, mais o peito.'] },

  { name: 'Leg press', group: 'Pernas', equipment: 'Leg press 45', fig: 'leg-press',
    tips: ['Pés na largura dos ombros no meio da plataforma.', 'Desça até os joelhos formarem um ângulo reto.', 'Não trave os joelhos no fim e não tire o quadril do banco.'] },
  { name: 'Agachamento livre', group: 'Pernas', equipment: 'Barra', fig: 'agachamento-livre', aka: ['agachamento'],
    tips: ['Pés na largura dos ombros, pontas levemente para fora.', 'Desça como se fosse sentar, peito aberto.', 'Joelhos na direção dos pés.'] },
  { name: 'Agachamento hack', group: 'Pernas', equipment: 'Máquina hack', fig: 'agachamento-hack', aka: ['hack'],
    tips: ['Costas e ombros bem apoiados na máquina.', 'Desça até as coxas ficarem paralelas à plataforma.', 'Suba empurrando com o pé inteiro.'] },
  { name: 'Agachamento no Smith', group: 'Pernas', equipment: 'Smith (barra guiada)', fig: 'agachamento-smith', aka: ['agachamento smith', 'smith agachamento', 'agachamento guiado', 'agachamento na barra guiada'],
    tips: ['Pés um pouco à frente da barra, na largura dos ombros.', 'Desça até as coxas ficarem paralelas ao chão, com as costas retas.', 'Suba empurrando o chão e sem travar os joelhos no final.'] },
  { name: 'Agachamento búlgaro', group: 'Pernas', equipment: 'Halteres e banco', fig: 'agachamento-bulgaro', aka: ['bulgaro', 'búlgaro', 'agachamento bulgaro', 'split squat'],
    tips: ['Peito do pé de trás apoiado no banco e a perna da frente bem à frente.', 'Desça reto até o joelho de trás quase tocar o chão.', 'Suba empurrando com o pé da frente inteiro, tronco firme.'] },
  { name: 'Agachamento sumô', group: 'Pernas', equipment: 'Halter', fig: 'agachamento-sumo', aka: ['sumo', 'sumô', 'agachamento sumo'],
    tips: ['Pés bem mais afastados que os ombros, pontas viradas para fora.', 'Segure o halter com as duas mãos entre as pernas, tronco reto.', 'Desça com os joelhos na direção das pontas dos pés e suba apertando os glúteos.'] },
  { name: 'Cadeira extensora', group: 'Pernas', equipment: 'Cadeira extensora', fig: 'cadeira-extensora', aka: ['extensora'],
    tips: ['Ajuste o encosto para o joelho ficar alinhado ao eixo.', 'Estenda as pernas e segure um segundo em cima.', 'Desça devagar.'] },
  { name: 'Mesa flexora', group: 'Pernas', equipment: 'Mesa flexora', fig: 'mesa-flexora', aka: ['flexora deitada'],
    tips: ['Quadril colado no banco.', 'Traga o rolo em direção ao glúteo.', 'Desça devagar, sem deixar o peso bater.'] },
  { name: 'Cadeira flexora', group: 'Pernas', equipment: 'Cadeira flexora', fig: 'cadeira-flexora', aka: ['flexora sentada'],
    tips: ['Prenda bem as coxas com o apoio.', 'Dobre os joelhos levando o rolo para baixo e para trás.', 'Volte devagar. O músculo trabalhado fica na parte de trás da coxa.'] },
  { name: 'Adutora', group: 'Pernas', equipment: 'Cadeira adutora', fig: 'adutora', aka: ['cadeira adutora'],
    tips: ['Costas apoiadas no encosto.', 'Feche as pernas apertando a parte interna da coxa.', 'Abra devagar até onde for confortável.'] },
  { name: 'Abdutora', group: 'Glúteos', equipment: 'Cadeira abdutora', fig: 'abdutora', aka: ['cadeira abdutora'],
    tips: ['Costas apoiadas no encosto.', 'Abra as pernas empurrando para fora.', 'Volte devagar, sem deixar as placas baterem.'] },
  { name: 'Stiff', group: 'Pernas', equipment: 'Barra', fig: 'stiff',
    tips: ['Joelhos levemente dobrados e parados.', 'Desça a barra rente às pernas levando o quadril para trás.', 'Coluna reta; sinta alongar a parte de trás da coxa.'] },
  { name: 'Afundo', group: 'Pernas', equipment: 'Peso do corpo ou halteres', fig: 'afundo', aka: ['passada'],
    tips: ['Dê um passo à frente e desça o joelho de trás.', 'Joelho da frente alinhado com o pé.', 'Tronco reto.'] },
  { name: 'Afundo com halteres', group: 'Pernas', equipment: 'Halteres', fig: 'afundo-halteres', aka: ['avanço com halteres', 'passada com halteres', 'afundo halteres', 'avanço halter', 'afundo com halter'],
    tips: ['Um halter em cada mão, ao lado do corpo, tronco reto.', 'Passo largo à frente e desça até o joelho da frente formar um ângulo reto.', 'Joelho de trás quase toca o chão; empurre com o pé da frente para voltar.'] },
  { name: 'Elevação pélvica', group: 'Glúteos', equipment: 'Barra e banco', fig: 'elevacao-pelvica', aka: ['hip thrust'],
    tips: ['Parte de cima das costas apoiada no banco.', 'Suba o quadril até o corpo ficar reto dos ombros aos joelhos.', 'Aperte o glúteo em cima.'] },
  { name: 'Glúteo na máquina', group: 'Glúteos', equipment: 'Máquina de glúteo', fig: 'gluteo-maquina', aka: ['extensão de quadril', 'extensão de quadril na máquina', 'glúteo máquina', 'gluteo maquina', 'glute kickback'],
    tips: ['Peito apoiado no encosto e mãos nas alças.', 'Empurre a plataforma para trás com o calcanhar, contraindo o glúteo.', 'Sem arquear a lombar; volte devagar sem apoiar o peso.'] },
  { name: 'Glúteo na polia', group: 'Glúteos', equipment: 'Polia baixa e tornozeleira', fig: 'gluteo-polia', aka: ['coice na polia', 'gluteo polia', 'glúteo coice', 'extensão de quadril no cabo', 'kickback glúteo'],
    tips: ['De frente para a polia baixa, tornozeleira presa ao cabo e mãos apoiadas no aparelho.', 'Leve a perna estendida para trás apertando o glúteo, sem arquear a lombar.', 'Volte devagar, sem deixar o peso bater.'] },
  { name: 'Panturrilha em pé', group: 'Panturrilha', equipment: 'Máquina ou degrau', fig: 'panturrilha-em-pe', aka: ['panturrilha'],
    tips: ['Ponta dos pés no degrau, calcanhar livre.', 'Suba o máximo que conseguir.', 'Desça devagar até alongar.'] },
  { name: 'Panturrilha sentado', group: 'Panturrilha', equipment: 'Máquina de panturrilha sentado', fig: 'panturrilha-sentado', aka: ['panturrilha sentada', 'gêmeos sentado', 'gemeos sentado', 'sóleo'],
    tips: ['Apoio bem encaixado sobre as coxas, perto dos joelhos.', 'Ponta dos pés na plataforma: suba os calcanhares o máximo que der.', 'Desça devagar até alongar bem a panturrilha.'] },

  { name: 'Abdominal supra', group: 'Abdômen', equipment: 'Colchonete', fig: 'abdominal-supra', aka: ['abdominal'],
    tips: ['Mãos atrás da cabeça sem puxar o pescoço.', 'Tire só os ombros do chão.', 'Solte o ar enquanto sobe.'] },
  { name: 'Abdominal infra', group: 'Abdômen', equipment: 'Colchonete', fig: 'abdominal-infra', aka: ['elevação de pernas', 'elevacao de pernas', 'infra', 'abdominal inferior'],
    tips: ['Deitado de costas, mãos no chão ao lado do corpo.', 'Suba as pernas estendidas até a vertical, sem dar impulso.', 'Desça devagar sem deixar a lombar sair do chão.'] },
  { name: 'Abdominal na polia', group: 'Abdômen', equipment: 'Polia alta com corda', fig: 'abdominal-polia', aka: ['crunch na polia', 'abdominal na corda', 'abdominal corda', 'crunch corda', 'abdominal no cabo'],
    tips: ['Ajoelhado de frente para a polia, corda ao lado da cabeça.', 'Curve o tronco para baixo, aproximando o peito do quadril.', 'O quadril fica parado: o movimento é só do abdômen, não dos braços.'] },
  { name: 'Abdominal oblíquo', group: 'Abdômen', equipment: 'Colchonete', fig: 'abdominal-obliquo', aka: ['abdominal bicicleta', 'bicicleta', 'abdominal cruzado', 'oblíquo bicicleta'],
    tips: ['Deitado, mãos atrás da cabeça sem puxar o pescoço.', 'Leve um cotovelo ao joelho oposto enquanto a outra perna estica.', 'Alterne os lados devagar, girando o tronco e não só mexendo os cotovelos.'] },
  { name: 'Prancha', group: 'Abdômen', equipment: 'Colchonete', fig: 'prancha', unit: 's',
    tips: ['Cotovelos abaixo dos ombros.', 'Corpo reto, sem levantar ou baixar o quadril.', 'Repetições aqui são segundos parado.'] },
  { name: 'Prancha lateral', group: 'Abdômen', equipment: 'Colchonete', fig: 'prancha-lateral', unit: 's', aka: ['prancha de lado', 'oblíquos', 'obliquos'],
    tips: ['Apoie o antebraço com o cotovelo embaixo do ombro.', 'Quadril elevado: corpo em linha reta dos pés à cabeça.', 'Segure o tempo combinado e troque de lado.'] },
];

// Figura usada para um exercício personalizado, pelo grupo escolhido
export const GROUP_FIG = {
  Peito: 'supino-reto', Costas: 'puxada-aberta', Ombros: 'desenvolvimento', 'Bíceps': 'rosca-direta',
  'Tríceps': 'triceps-corda', Pernas: 'agachamento-livre', 'Glúteos': 'elevacao-pelvica', Panturrilha: 'panturrilha-em-pe', 'Abdômen': 'abdominal-supra',
};

const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const INDEX = new Map();
EXERCISES.forEach(e => {
  INDEX.set(norm(e.name), e);
  (e.aka || []).forEach(a => { if (!INDEX.has(norm(a))) INDEX.set(norm(a), e); });
});

// Busca por parte do nome ou apelido, opcionalmente só de um grupo
export function searchExercises(q, group) {
  const n = norm(q);
  return EXERCISES.filter(e => (!group || e.group === group)
    && (!n || norm(e.name).includes(n) || (e.aka || []).some(a => norm(a).includes(n))));
}

export function findExercise(name) {
  return INDEX.get(norm(name)) || null;
}

export function groupsOf(exercises) {
  const seen = [];
  exercises.forEach(x => { const g = findExercise(x.name)?.group || x.muscle_group; if (g && !seen.includes(g)) seen.push(g); });
  return seen;
}

export function repsLabel(min, max, unit) {
  const u = unit === 's' ? ' s' : '';
  return max && max > min ? `${min} a ${max}${u}` : `${min}${u}`;
}

// Lê "10", "10 a 12", "10-12" ou "10/12"
export function parseReps(text) {
  const nums = String(text ?? '').match(/\d+/g)?.map(Number) || [];
  const min = nums[0] || 0;
  const max = nums[1] && nums[1] > min ? nums[1] : null;
  return { min, max };
}

/* ---------- Modelos prontos ---------- */

const ex = (name, sets = 3, reps = 10, max = 12) => ({ name, sets, reps, max });

export const TEMPLATES = [
  {
    id: 'abcde', name: 'ABCDE', desc: '5 dias, um grupo por dia',
    plans: [
      { name: 'A: Peito e tríceps', exercises: ['Supino reto', 'Supino inclinado', 'Voador', 'Tríceps corda', 'Tríceps francês na polia', 'Tríceps testa na polia'].map(n => ex(n)) },
      { name: 'B: Costas e bíceps', exercises: ['Remada curvada', 'Remada baixa aberta', 'Puxada aberta', 'Rosca scott na máquina', 'Rosca martelo', 'Rosca direta'].map(n => ex(n)) },
      { name: 'C: Perna completo', exercises: ['Agachamento hack', 'Cadeira extensora', 'Adutora', 'Mesa flexora', 'Cadeira flexora', 'Leg press'].map(n => ex(n)) },
      { name: 'D: Ombro isolado', exercises: ['Crucifixo inverso', 'Elevação frontal', 'Elevação lateral', 'Desenvolvimento'].map(n => ex(n)) },
      { name: 'E: Bíceps e tríceps', exercises: ['Tríceps corda', 'Tríceps francês na polia', 'Tríceps testa na polia', 'Rosca direta', 'Rosca martelo', 'Rosca scott na máquina'].map(n => ex(n)) },
    ],
  },
  {
    id: 'abc', name: 'ABC clássico', desc: '3 dias, para quem treina de 3 a 6 vezes por semana',
    plans: [
      { name: 'A: Peito, ombro e tríceps', exercises: ['Supino reto', 'Supino inclinado', 'Crossover', 'Desenvolvimento', 'Elevação lateral', 'Tríceps corda'].map(n => ex(n)) },
      { name: 'B: Costas e bíceps', exercises: ['Puxada aberta', 'Remada baixa', 'Remada unilateral', 'Encolhimento', 'Rosca direta', 'Rosca martelo'].map(n => ex(n)) },
      { name: 'C: Pernas', exercises: [ex('Agachamento livre'), ex('Leg press'), ex('Cadeira extensora'), ex('Mesa flexora'), ex('Elevação pélvica'), ex('Panturrilha em pé', 3, 12, 15)] },
    ],
  },
  {
    id: 'fullbody', name: 'Corpo todo 3x por semana', desc: '1 treino, feito em 3 dias alternados',
    plans: [
      { name: 'Corpo todo', exercises: [ex('Agachamento livre'), ex('Supino reto'), ex('Remada curvada'), ex('Desenvolvimento'), ex('Stiff'), ex('Rosca direta'), ex('Tríceps corda'), ex('Prancha', 3, 30, 45)] },
    ],
  },
  {
    id: 'ppl', name: 'Empurrar, Puxar, Pernas', desc: '3 dias divididos por tipo de movimento',
    plans: [
      { name: 'Empurrar', exercises: ['Supino reto', 'Supino inclinado', 'Desenvolvimento', 'Elevação lateral', 'Tríceps corda', 'Tríceps francês'].map(n => ex(n)) },
      { name: 'Puxar', exercises: ['Puxada aberta', 'Remada baixa', 'Remada unilateral', 'Crucifixo inverso', 'Rosca direta', 'Rosca martelo'].map(n => ex(n)) },
      { name: 'Pernas', exercises: [ex('Agachamento livre'), ex('Leg press'), ex('Cadeira extensora'), ex('Mesa flexora'), ex('Elevação pélvica'), ex('Panturrilha em pé', 3, 12, 15)] },
    ],
  },
  {
    id: 'ul', name: 'Superior e Inferior', desc: '2 treinos alternados, 4 dias por semana',
    plans: [
      { name: 'Superior', exercises: ['Supino reto', 'Puxada aberta', 'Desenvolvimento', 'Remada baixa', 'Rosca direta', 'Tríceps corda'].map(n => ex(n)) },
      { name: 'Inferior', exercises: [ex('Agachamento livre'), ex('Stiff'), ex('Leg press'), ex('Cadeira flexora'), ex('Elevação pélvica'), ex('Panturrilha em pé', 3, 12, 15)] },
    ],
  },
];
