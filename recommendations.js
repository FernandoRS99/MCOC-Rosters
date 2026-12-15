const recommendationSources = [
  {title: 'ChampSidekick — história e missões', url: 'https://champsidekick.com/tier-list/questing/'},
  {title: 'MCOC Guide Blog — ataque por classe', url: 'https://www.mcocguideblog.com/p/mcoc-offense-and-defense-tier-list.html'}
];
// Editorial priorities and reserves also provide fallbacks for the 7-star consensus catalog.
const recommendationReserves = {
  'kakashi-slim': [
    {name:'Jean Grey',stars:6,reason:'Alternativa mutante da lista preliminar para comparar com os campeões já desenvolvidos.',caveat:'Confirme a posse deste registro preliminar antes de investir.'},
    {name:'Fantasma',stars:6,reason:'Alternativa tecnológica para a fila de evolução.',caveat:'Depende de domínio da jogabilidade; compare com os outros tecnológicos.'}
  ],
  slimcrazy: [
    {name:'Shocker',stars:7,reason:'Alternativa tecnológica para diversificar as classes.',caveat:'Compare suas ferramentas com as dos outros tecnológicos no caminho escolhido.'},
    {name:'Senhor Sinistro',stars:7,reason:'Alternativa mutante já presente no elenco.',caveat:'Avalie o custo do próximo investimento conforme os materiais disponíveis.'}
  ],
  slimcrazy99: [
    {name:'Yelena Belova',stars:7,reason:'Alternativa de habilidade para comparar com Chee’ilth no caminho escolhido.',caveat:'Confira o nível de habilidade e a adaptação à jogabilidade antes de decidir o investimento.'},
    {name:'Porco-Aranha',stars:7,reason:'Alternativa de ciência para comparar com Conde Nefaria antes de gastar materiais.',caveat:'Use os ranks e o despertar registrados para avaliar o próximo investimento.'},
    {name:'Fóton',stars:7,reason:'Alternativa de ciência para caminhos que favoreçam suas ferramentas.',caveat:'Compare com Conde Nefaria e Porco-Aranha; a composição depende dos nós.'},
    {name:'Wiccano',stars:7,reason:'Alternativa mística para comparar com Lobisomem na Noite.',caveat:'A missão, o rank e a prática com cada campeão podem mudar a prioridade.'},
    {name:'Karolina Dean',stars:6,reason:'Alternativa cósmica 6★ quando abrir espaço na seleção de prioridades.',caveat:'Compare o custo com os 7★ da conta.'},
    {name:'Hércules',stars:6,reason:'Alternativa cósmica para caminhos da história.',caveat:'Escolha conforme os nós e os materiais disponíveis.'}
  ],
  'tensa-slim': [
    {name:'Chee’ilth',stars:6,reason:'Alternativa da classe habilidade para complementar o elenco.',caveat:'Compare suas ferramentas com as de Kate Bishop no caminho escolhido.'},
    {name:'Peni Parker',stars:6,reason:'Alternativa tecnológica já registrada nesta conta.',caveat:'Compare o custo com os primeiros candidatos e a missão.'}
  ],
  slimcrazyx: [
    {name:'Galan',stars:6,reason:'Alternativa cósmica com ascensão identificada no print.',caveat:'Compare o custo do próximo investimento com os 7★ da conta.'},
    {name:'Tocha Humana',stars:6,reason:'Alternativa de ciência para caminhos específicos.',caveat:'Compare com Porco-Aranha 7★ conforme os defensores da missão.'}
  ]
};
// Curated shortlist for the supplied rosters; order remains provisional until ranks are known.
const recommendations = {
  slimcrazyx: [
    {name:'Jean Grey', stars:7, reason:'Prioridade mutante para desenvolver uma atacante da classe no elenco de história.', caveat:'Prioridade inicial para evolução; compare com Shuri e Porco-Aranha conforme materiais e despertar.'},
    {name:'Shuri', stars:7, reason:'Prioridade tecnológica para compor a equipe de missões.', caveat:'Compare seu próximo investimento com Porco-Aranha e Jean Grey.'},
    {name:'Porco-Aranha', stars:7, reason:'Opção de ciência para ampliar a cobertura de classes.', caveat:'Compare o custo do próximo investimento com Shuri e Jean Grey.'},
    {name:'América Chavez', stars:7, reason:'Opção mística para complementar os atacantes anteriores.', caveat:'A missão e o rank podem mudar sua posição na lista.'},
    {name:'Fanático', stars:7, reason:'Alternativa mística para comparar com América Chavez e diversificar suas opções.', caveat:'Evite gastar em dois místicos ao mesmo tempo sem conferir ranks e recursos.'}
  ],
  'tensa-slim': [
    {name:'Cassandra Nova', stars:7, reason:'Desenvolver a única 7★ da conta, mantendo uma opção mutante para a história.', caveat:'Compare o custo de evoluir a 7★ com o avanço imediato dos 6★ já desenvolvidos.'},
    {name:'Knull', stars:6, reason:'Opção cósmica para complementar a equipe nas missões.', caveat:'Compare o próximo investimento com Cassandra Nova e os demais cósmicos conforme a missão.'},
    {name:'Kate Bishop', stars:6, reason:'Opção de habilidade para ampliar as respostas da equipe.', caveat:'Aproveite as flechas especiais e compare sua jogabilidade com Chee’ilth.'},
    {name:'Massacre (Onslaught)', stars:6, reason:'Segundo atacante mutante, identificado no print como Massacre.', caveat:'Não confundir com o Massacre da classe habilidade. Compare o custo com Cassandra Nova.'},
    {name:'Tigresa Branca', stars:6, reason:'Completar a cobertura de classes com uma opção mística.', caveat:'Prioridade provisória; os nós da missão podem favorecer outro campeão do elenco.'}
  ],
  'kakashi-slim': [
    {name:'Hulkling', stars:6, reason:'Opção cósmica para ampliar as respostas da equipe nas missões.', caveat:'Só há 6★ registrado nesta conta; confirme o registro preliminar antes de gastar recursos.'},
    {name:'Kushala', stars:6, reason:'Prioridade mística para avançar na história e diversificar o ataque.', caveat:'Versão 6★ na lista preliminar; confirme a posse antes de investir.'},
    {name:'Cassandra Nova', stars:7, reason:'Uma das opções 7★ da conta para desenvolver a classe mutante.', caveat:'A ordem entre ela e os 6★ depende dos ranks e dos materiais disponíveis.'},
    {name:'Fóton', stars:6, reason:'Opção de ciência para completar a cobertura de classes.', caveat:'É 6★ nesta conta; escolha conforme os nós do caminho.'},
    {name:'Peni Parker', stars:7, reason:'Opção tecnológica 7★ já registrada, com investimento de longo prazo.', caveat:'Compare o custo com os atacantes anteriores; não é uma ordem para gastar recursos imediatamente.'}
  ],
  slimcrazy: [
    {name:'Kushala', stars:7, reason:'Manter a prioridade mística já escolhida para a história.', caveat:'Compare seu próximo investimento com Nico Minoru conforme a missão.'},
    {name:'Knull', stars:7, reason:'Desenvolver uma opção cósmica para missões.', caveat:'Compare o custo do próximo investimento com os outros atacantes da conta.'},
    {name:'Nico Minoru', stars:7, reason:'Outra opção mística forte, para comparar com Kushala conforme a missão.', caveat:'Evite concentrar todos os materiais na mesma classe antes de avaliar o caminho.'},
    {name:'Fóton', stars:7, reason:'Completar a equipe com uma atacante de ciência.', caveat:'Compare suas respostas com as dos outros atacantes de ciência da conta.'},
    {name:'Shathra', stars:7, reason:'Ampliar as opções místicas para caminhos diferentes.', caveat:'Como há três místicos na seleção, use os ranks para decidir qual desenvolver primeiro.'}
  ],
  slimcrazy99: [
    {name:'Jean Grey', stars:7, reason:'Manter a prioridade mutante para a história.', caveat:'Materiais e nós do caminho podem mudar a ordem do próximo investimento.'},
    {name:'Conde Nefaria', stars:7, reason:'Prioridade de ciência para missões e chefes.', caveat:'Compare suas respostas com as de Porco-Aranha e Fóton conforme a missão.'},
    {name:'Bastião', stars:7, reason:'Prioridade tecnológica para desenvolver junto da cobertura que Shuri 6★ já oferece.', caveat:'Compare o rank atual com Solvarch e o custo com Shuri antes de usar os materiais.'},
    {name:'Chee’ilth', stars:7, reason:'Candidata de habilidade para ampliar as respostas da equipe com Cleanse, Tranquilizar e sangramentos.', caveat:'Vaga provisória: compare com Yelena Belova 7★ antes de investir.'},
    {name:'Lobisomem na Noite', stars:7, reason:'Candidato místico incorporado à prioridade após a revisão do elenco completo.', caveat:'Vaga provisória: compare com Wiccano conforme os nós e sua prática.'}
  ]
};
