// One guide per champion and variant. Account ownership and rank remain in the roster/database.
// Rotations are short summaries of the linked community guides, reviewed on 2026-12-14.
const championGuides = {
  'Ossos Cruzados': {use:'As Fúrias aumentam o ataque e reduzem a precisão das habilidades defensivas; Nulificação pode atrapalhar a preparação.', rotation:'Acumule Fúrias nos acertos que seriam críticos → recue e segure o bloqueio para ativar Atropelo e renovar as Fúrias → use pesados para pausar a duração → E2 quando a pilha estiver alta.', source:'https://mcocchampguides.com/crossbones'},
  'Senhor Sinistro': {use:'Converte os próprios sangramentos em Degenerações no adversário; contra robôs, prefira o controle dos outros especiais.', rotation:'Carregue o pesado para obter Vicioso e acumular sangramentos próprios → E1 transfere esses efeitos como Degenerações → carregue o pesado para pausar as Degenerações → repita.', source:'https://mcocchampguides.com/mister-sinister'},
  'Pantera Negra (Guerra Civil)': {use:'Bloqueios alimentam Cargas de Reflexo; o pesado ou E2 converte a pilha em dano direto.', rotation:'Bloqueie ataques no tempo certo para acumular Cargas de Reflexo → recue depois de um golpe que não encerra o combo para renovar a pilha → E1 adiciona cargas e Cleanse → pesado ou E2 para gastar a pilha em dano.', source:'https://mcocchampguides.com/black-panther-civil-war'},
  'Jean Grey': {use:'Dano de Neuroshock e controle de comandos; útil em lutas longas.', rotation:'Ataques leves para Neuroshock → pesado para cargas → E1 converte em passivos → E2 para dano.', source:'https://mcocchampguides.com/jean-grey'},
  'Senhor Fantástico (Vitorioso)': {use:'Caminhos longos: as Cargas de Vitória fortalecem suas Fúrias entre lutas. Prefira adversários vulneráveis a Choque e Atordoamento.', rotation:'Médios aplicam Choque → carregue o pesado enquanto o alvo está chocado para atordoar → alterne segundo médio e pesado para manter Vulnerabilidade Física e Energética → E1 no tempo certo acumula Fúrias → E2 com Fúrias para dano.', source:'https://mcocchampguides.com/mister-fantastic-victorious'},
  'Shuri': {use:'Dano de Choque e ataques sem contato; rende mais após acumular efeitos.', rotation:'Bloqueios precisos para cargas → leves e médios aplicam Choques → E1 gera Precisão → pesado converte Choques em Choques Críticos → E2 amplia a pilha; E3 fecha lutas longas.', source:'https://mcocchampguides.com/shuri'},
  'Porco-Aranha': {use:'Castiga especiais do defensor com Porker Poppers; depende de ele usar poder.', rotation:'Ataques médios para aplicar Poppers → E1 para pausá-los e provocar o especial adversário.', source:'https://mcocchampguides.com/spider-ham'},
  'América Chavez': {use:'Controle de poder e de bônus do adversário; boa contra defensores cheios de bônus.', rotation:'Pesados para abrir dimensões diferentes → E1 acelera o poder → E2 para o dano principal.', source:'https://mcocchampguides.com/america-chavez'},
  'Fanático': {use:'Ataque agressivo com Imparável, dano e controle de bônus por pesado.', rotation:'Manter a Gema ativa → acumular Imparável → usar E2 no Momento Máximo.', source:'https://mcocchampguides.com/juggernaut'},
  'Cassandra Nova': {use:'Neuroshock e controle; ganha força quando consegue manter cargas de Daunted.', rotation:'Carregar pesado para acumular Daunted → com 12 ou mais, usar E1 para sustentação ou E2 para dano.', source:'https://mcocchampguides.com/cassandra-nova'},
  'Knull': {use:'Quebra Armadura, Degen e sustentação; rende mais com tempo para preparar a Corrupção.', rotation:'Ataques médios e pesados para Abismo Vivo → E1 aplica Corrupção → ataques leves prolongam a janela; E2 repõe Quebra Armadura.', source:'https://mcocchampguides.com/knull'},
  'Kate Bishop': {use:'Controle com flechas e Frio; exige acertar o disparo no tempo certo.', rotation:'Empurrar o defensor para a parede → E1 com disparo perfeito → renovar as flechas e manter o Frio.', source:'https://mcocchampguides.com/kate-bishop'},
  'Massacre (Onslaught)': {use:'Neuroshock, Degeneração e pressão contra defensores que permitem preparar cargas.', rotation:'E1 acumula Neuroshock → pesado fora de atordoamento prolonga efeitos → E2 converte em Degeneração.', source:'https://mcocchampguides.com/onslaught'},
  'Tigresa Branca': {use:'Roubo e controle de poder; favorecida contra adversários que ganham poder.', rotation:'Aproveitar o ganho de poder adversário → E1 acumula Fúria → repetir especiais → E2 para sangramento.', source:'https://mcocchampguides.com/white-tiger'},
  'Hulkling': {use:'Bônus, Imbloqueável e imunidades úteis em muitos caminhos.', rotation:'Deixar cargas de Metamorfose se recompor → converter em Aptidão e Perfuração → E2 durante Imbloqueável.', source:'https://mcocchampguides.com/hulkling'},
  'Kushala': {use:'Nulificação e dano contra defensores com muitos bônus.', rotation:'Leves para Ignições → E2 aplica Espinho da Alma → E1 nulifica bônus e aplica Incineração.', source:'https://mcocchampguides.com/kushala'},
  'Fóton': {use:'Dano de energia e controle; pode entrar na Forma de Luz Pura.', rotation:'Leves para vulnerabilidade e cargas → entrar na Luz Pura → E1 durante a forma.', source:'https://mcocchampguides.com/photon'},
  'Peni Parker': {use:'Controle de poder, Autobloqueio e dano de Incineração.', rotation:'Acumular cargas quando o defensor ganha poder → E1 para cargas extras → E2 com pelo menos 8 cargas.', source:'https://mcocchampguides.com/peni-parker'},
  'Nico Minoru': {use:'Imunidade a bônus e dano ao longo do tempo, com feitiço pré-luta conforme o caminho.', rotation:'Escolher feitiço pré-luta → pesado acumula Adrenalina → E2 aplica Veneno → E1 converte em dano.', source:'https://mcocchampguides.com/nico-minoru'},
  'Shathra': {use:'Controle de bônus e de poder com enxame, principalmente contra cósmicos com bônus.', rotation:'Leves e médios depositam Ovos → E1 forma Vespas → carregar pesado e cancelar em E2.', source:'https://mcocchampguides.com/shathra'},
  'Conde Nefaria': {use:'Reduz regeneração e ganho de poder após Sobrecarga; tem sustentação.', rotation:'Bloqueios precisos e E1 acumulam Cargas Iônicas → Sobrecarga em 100 → E2 para dano.', source:'https://mcocchampguides.com/count-nefaria'},
  'Bastião': {use:'Infecção e Desintegração, com vantagem especial contra mutantes.', rotation:'Médios e leves acumulam Vírus → Infecção em 30 → pesado aplica Desintegração → E1 para dano.', source:'https://mcocchampguides.com/bastion'},
  'Chee’ilth': {use:'Sangramento, Cleanse e Tranquilizar; pune pesados e especiais adversários.', rotation:'Bloqueios precisos e punições aceleram cargas → médios e pesados acumulam Sangramento → E1 para Grit ou E2 para controle.', source:'https://mcocchampguides.com/chee-ilth'},
  'Lobisomem na Noite': {use:'Ruptura e regeneração durante a Maldição; E1 pode remover certos bônus.', rotation:'Aplicar Ruptura com primeiro médio e último leve → Uivar para 10 cargas → E2 durante a Maldição.', source:'https://mcocchampguides.com/werewolf-by-night'}
};
const guideReviewedAt = '2026-12-15';
// ChampSidekick questing, version 59.1, published 2026-12-09. Mode-specific and subjective.
const questTiers = {
  'Jean Grey':'A', 'Senhor Fantástico (Vitorioso)':'A', 'Shuri':'B', 'Porco-Aranha':'A', 'América Chavez':'B', 'Fanático':'B',
  'Cassandra Nova':'A', 'Knull':'S', 'Kate Bishop':'A', 'Massacre (Onslaught)':'A',
  'Tigresa Branca':'A', 'Hulkling':'S', 'Kushala':'A', 'Fóton':'B', 'Peni Parker':'B',
  'Nico Minoru':'A', 'Shathra':'A', 'Conde Nefaria':'S', 'Bastião':'A',
  'Chee’ilth':'B', 'Lobisomem na Noite':'B', 'Ossos Cruzados':'A', 'Senhor Sinistro':'A', 'Pantera Negra (Guerra Civil)':'A'
};
const tierReferences = [
  {title:'ChampSidekick — missões', url:'https://champsidekick.com/tier-list/questing/', checked:'2026-12-14', published:'2026-12-09', version:'59.1'},
  {title:'MCOC Champ Guides — ataque por classe', url:'https://mcocchampguides.com/tier-list', checked:'2026-12-14', published:'2026-12-09'},
  {title:'MCOC.app — consenso de criadores', url:'https://mcoc.app/', checked:'2026-12-14', published:'2026-12-07'}
];
