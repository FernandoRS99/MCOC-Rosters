// Checked 2026-12-12. An announced ceiling is not a promise of current availability.
const gameRules = {
  verifiedAt:'12/12/2026',
  levelCaps:{6:[25,35,45,55,65],7:[25,35,45,55,65,75]},
  ascensionCeiling:{6:1,7:6},
  sources:{
    launch:'https://forums.playcontestofchampions.com/en/discussion/411731/everything-about-7-star-ascension-so-far',
    september:'https://forums.playcontestofchampions.com/en/discussion/418879/stream-recap-september-4-2026',
    december:'https://playcontestofchampions.com/news/december-4th-livestream-summary/',
    shuri:'https://playcontestofchampions.com/events/',
    portraits:'https://help.kabamsupport.com/hc/en-us/articles/44256413933339-First-Appearance-Champion-Portraits',
    levels:'https://cerebro-bot.com/quests/towers/class_skill?block=87&modifier=avx_hp_pct3000'
  }
};
const ascensionAvailability = {};
// Positive confirmations only. Omission is unknown, not proof that a champion cannot ascend.
for (const name of ['Adam Warlock','Pantera Negra (Guerra Civil)','Lady Deathstrike','Bispo','Mojo','Patriota','Homem de Ferro (Infame)','Kindred','Senhor Cavaleiro','Pantera Jabari','Terrax','Groxo','Nova','Tempestade','Capitão América (Sam Wilson)','Homem-Coisa','Gentil','Sersi','O Destruidor','Korg','Peni Parker','Howard, o Pato','Chee’ilth','Emma Frost','Visão (Aarkus)']) {
  ascensionAvailability[name]={eligible:'yes',source:gameRules.sources.launch,description:'Confirmado no grupo de lançamento da Ascensão+; nível liberado depende dos materiais/eventos.'};
}
for (const name of ['Corvus Glaive','Arcade','Dani Moonstar','Hit-Monkey','Espiral']) {
  ascensionAvailability[name]={eligible:'yes',source:gameRules.sources.launch,description:'Confirmado na Super-Duper Ascension Box de lançamento.'};
}
for (const name of ['Dominó','Hiperion','Sentinela Ômega','Senhor Cavaleiro','Purgatório']) {
  ascensionAvailability[name]={eligible:'yes',source:gameRules.sources.september,description:'Liberação mencionada na atualização de setembro de 2026.'};
}
ascensionAvailability.Shuri={eligible:'yes',source:gameRules.sources.shuri,description:'Shuri Ascension Chase da Saga Empire of Doom, novembro de 2026 a janeiro de 2027.'};
ascensionAvailability['Doutor Estranho']={eligible:'yes',source:gameRules.sources.launch,description:'Incluído explicitamente no anúncio de Ascensão+.'};
ascensionAvailability['Marvel Azul']={eligible:'yes',source:gameRules.sources.launch,description:'Incluído explicitamente no anúncio de Ascensão+.'};

// Later releases: source is a community recap of the November Kabam livestream.
for (const name of ['Blade','Capitão América (Guerra Infinita)','Homem de Ferro (Guerra Infinita)','Elsa Bloodstone','Wong','Tempestade','Homem de Gelo','O Líder','Capitã Marvel']) {
  ascensionAvailability[name]={eligible:'yes',source:'https://forums.playcontestofchampions.com/en/discussion/420432/stream-recap-november-2-2026/p1',description:'Ascensão incluída no resumo da transmissão de novembro de 2026. Confirmar materiais e nível disponível.'};
}
