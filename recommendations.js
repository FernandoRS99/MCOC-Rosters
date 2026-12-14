const recommendationSources = [
  {title: 'ChampSidekick — história e missões', url: 'https://champsidekick.com/tier-list/questing/'},
  {title: 'MCOC Guide Blog — ataque por classe', url: 'https://www.mcocguideblog.com/p/mcoc-offense-and-defense-tier-list.html'}
];
// Candidates fill vacancies only after a previous priority has no rank/ascension pending.
const recommendationReserves = {
  'kakashi-slim': [
    {name:'Jean Grey',stars:6,reason:'Alternativa mutante da lista preliminar para comparar com os campeões já desenvolvidos.',caveat:'Confirme o registro, rank e despertar antes de investir.'},
    {name:'Fantasma',stars:6,reason:'Alternativa tecnológica para a fila de evolução.',caveat:'Depende de domínio da jogabilidade; confirmar rank e ascensão.'}
  ],
  slimcrazy: [
    {name:'Shocker',stars:7,reason:'Alternativa tecnológica para diversificar as classes.',caveat:'Prioridade depende de rank, despertar e missão.'},
    {name:'Senhor Sinistro',stars:7,reason:'Alternativa mutante já presente no elenco.',caveat:'Confira rank e despertar antes de usar os materiais.'}
  ],
  slimcrazy99: [
    {name:'Yelena Belova',stars:7,reason:'Alternativa de habilidade para comparar com Chee’ilth no caminho escolhido.',caveat:'Confira o nível de habilidade e a adaptação à jogabilidade antes de decidir o investimento.'},
    {name:'Porco-Aranha',stars:7,reason:'Alternativa de ciência para comparar com Conde Nefaria antes de gastar materiais.',caveat:'Use os ranks e o despertar registrados para avaliar o próximo investimento.'},
    {name:'Fóton',stars:7,reason:'Alternativa de ciência para caminhos que favoreçam suas ferramentas.',caveat:'Compare com Conde Nefaria e Porco-Aranha; a composição depende dos nós.'},
    {name:'Wiccano',stars:7,reason:'Alternativa mística para comparar com Lobisomem na Noite.',caveat:'A missão, o rank e a prática com cada campeão podem mudar a prioridade.'},
    {name:'Karolina Dean',stars:6,reason:'Alternativa cósmica 6★ quando abrir espaço na seleção de prioridades.',caveat:'Confira rank e ascensão e compare o custo com os 7★.'},
    {name:'Hércules',stars:6,reason:'Alternativa cósmica para caminhos da história.',caveat:'Confira despertar, rank e ascensão antes de investir.'}
  ],
  'tensa-slim': [
    {name:'Chee’ilth',stars:6,reason:'Alternativa da classe habilidade para complementar o elenco.',caveat:'Confira rank e ascensão.'},
    {name:'Peni Parker',stars:6,reason:'Alternativa tecnológica já registrada nesta conta.',caveat:'Compare o custo com os primeiros candidatos e a missão.'}
  ],
  slimcrazyx: [
    {name:'Galan',stars:6,reason:'Alternativa cósmica com ascensão identificada no print.',caveat:'Informar o rank antes de decidir o próximo investimento.'},
    {name:'Tocha Humana',stars:6,reason:'Alternativa de ciência para caminhos específicos.',caveat:'Confira rank e ascensão e compare com Porco-Aranha 7★.'}
  ]
};
// Curated shortlist for the supplied rosters; order remains provisional until ranks are known.
const recommendations = {
  slimcrazyx: [
    {name:'Jean Grey', stars:7, reason:'Prioridade mutante para desenvolver uma atacante da classe no elenco de história.', caveat:'Prioridade inicial para evolução; compare com Shuri e Porco-Aranha conforme materiais e despertar.'},
    {name:'Shuri', stars:7, reason:'Prioridade tecnológica para compor a equipe de missões.', caveat:'O perfil mostra rank 3/6. Confirme se continua assim antes de investir.'},
    {name:'Porco-Aranha', stars:7, reason:'Opção de ciência para ampliar a cobertura de classes.', caveat:'O perfil mostra rank 2/6. Compare o custo do próximo rank com Shuri e Jean Grey.'},
    {name:'América Chavez', stars:7, reason:'Opção mística para complementar os atacantes anteriores.', caveat:'A missão e o rank podem mudar sua posição na lista.'},
    {name:'Fanático', stars:7, reason:'Alternativa mística para comparar com América Chavez e diversificar suas opções.', caveat:'Evite gastar em dois místicos ao mesmo tempo sem conferir ranks e recursos.'}
  ],
  'tensa-slim': [
    {name:'Cassandra Nova', stars:7, reason:'Desenvolver a única 7★ da conta, mantendo uma opção mutante para a história.', caveat:'Prioridade inicial; compare o rank com os 6★ já desenvolvidos.'},
    {name:'Knull', stars:6, reason:'Opção cósmica para complementar a equipe nas missões.', caveat:'Só há a versão 6★ registrada nesta conta. Informar rank e despertar.'},
    {name:'Kate Bishop', stars:6, reason:'Opção de habilidade para ampliar as respostas da equipe.', caveat:'Informar rank e despertar antes de gastar materiais.'},
    {name:'Massacre (Onslaught)', stars:6, reason:'Segundo atacante mutante, identificado no print como Massacre.', caveat:'Não confundir com o Massacre da classe habilidade. Compare o custo com Cassandra Nova.'},
    {name:'Tigresa Branca', stars:6, reason:'Completar a cobertura de classes com uma opção mística.', caveat:'Prioridade provisória; os nós da missão podem favorecer outro campeão do elenco.'}
  ],
  'kakashi-slim': [
    {name:'Hulkling', stars:6, reason:'Opção cósmica para ampliar as respostas da equipe nas missões.', caveat:'Só há 6★ registrado nesta conta; confirme o registro preliminar antes de gastar recursos.'},
    {name:'Kushala', stars:6, reason:'Prioridade mística para avançar na história e diversificar o ataque.', caveat:'Versão 6★ na lista preliminar. Informar rank e despertar.'},
    {name:'Cassandra Nova', stars:7, reason:'Uma das opções 7★ da conta para desenvolver a classe mutante.', caveat:'A ordem entre ela e os 6★ depende dos ranks e dos materiais disponíveis.'},
    {name:'Fóton', stars:6, reason:'Opção de ciência para completar a cobertura de classes.', caveat:'É 6★ nesta conta. Informar rank e despertar.'},
    {name:'Peni Parker', stars:7, reason:'Opção tecnológica 7★ já registrada, com investimento de longo prazo.', caveat:'Compare o custo com os atacantes anteriores; não é uma ordem para gastar recursos imediatamente.'}
  ],
  slimcrazy: [
    {name:'Kushala', stars:7, reason:'Manter a prioridade mística já escolhida para a história.', caveat:'PI 20.280 no print; PI não informa o rank.'},
    {name:'Knull', stars:7, reason:'Desenvolver uma opção cósmica para missões.', caveat:'A prioridade final depende do rank atual e do despertar.'},
    {name:'Nico Minoru', stars:7, reason:'Outra opção mística forte, para comparar com Kushala conforme a missão.', caveat:'Evite concentrar todos os materiais na mesma classe sem conferir seus outros ranks.'},
    {name:'Fóton', stars:7, reason:'Completar a equipe com uma atacante de ciência.', caveat:'Informar rank e despertar antes de definir o próximo investimento.'},
    {name:'Shathra', stars:7, reason:'Ampliar as opções místicas para caminhos diferentes.', caveat:'Como há três místicos na seleção, use os ranks para decidir qual desenvolver primeiro.'}
  ],
  slimcrazy99: [
    {name:'Jean Grey', stars:7, reason:'Manter a prioridade mutante para a história e completar o nível do rank atual antes de avaliar o próximo.', caveat:'Consulte o nível registrado; habilidade, materiais e caminho podem mudar a ordem de investimento.'},
    {name:'Conde Nefaria', stars:7, reason:'Prioridade de ciência para missões e chefes.', caveat:'Informar rank e despertar para ajustar o investimento.'},
    {name:'Bastião', stars:7, reason:'Prioridade tecnológica para desenvolver junto da cobertura que Shuri 6★ já oferece.', caveat:'Compare o rank atual com Solvarch e o custo com Shuri antes de usar os materiais.'},
    {name:'Chee’ilth', stars:7, reason:'Candidata de habilidade para ampliar as respostas da equipe com Cleanse, Tranquilizar e sangramentos.', caveat:'Vaga provisória: confirme rank e despertar e compare com Yelena Belova 7★ antes de gastar materiais.'},
    {name:'Lobisomem na Noite', stars:7, reason:'Candidato místico incorporado à prioridade após a revisão do elenco completo.', caveat:'Vaga provisória: confirme rank e despertar e compare com Wiccano conforme os nós e sua prática.'}
  ]
};
