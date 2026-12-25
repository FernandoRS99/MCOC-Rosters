// Verified team synergies from ChampSidekick champion pages, reviewed 2026-12-24.
// Names use the English identities from sidekick-catalog.json; roster-name-aliases.js
// resolves each account's localized display name before matching.
const teamSynergiesReviewedAt = '24/12/2026';
const teamSynergies = [
  {members:['Jean Grey','Count Nefaria'],title:'Back from the Dead',benefit:'A regeneração é ativada ao começar a luta com 20% ou 40% de vida; recupera 12,5% da vida perdida em 6 s.',weight:16,source:'https://champsidekick.com/champions/jean-grey/'},
  {members:['Kushala',"Chee'ilth"],title:'First / Family',benefit:'Chee’ilth pode bloquear especiais Imbloqueáveis com 8+ Cleanse Passives; Kushala reduz ainda mais a taxa de poder do oponente. A dupla também recebe +6% de vida.',weight:18,source:'https://champsidekick.com/champions/kushala/'},
  {members:['Bastion','Peni Parker'],title:'Players of the Game',benefit:'Os especiais de Bastion ativam efeitos de Infection da Peni mesmo antes de Infection começar; até 2 vezes por luta.',weight:16,source:'https://champsidekick.com/champions/bastion/'},
  {members:["Chee'ilth",'Hulk (Immortal)'],title:'If You Don’t Talk, You Won’t Know Them',benefit:'Chee’ilth começa com Cleanse Passives extras, especialmente útil contra nós de penalidades; contra Gamma, recebe 8.',weight:14,source:'https://champsidekick.com/champions/cheeilth/'},
  {members:['Knull','Shathra'],title:'Synergy de missão',benefit:'Shathra começa cada luta com Wasps; o primeiro ataque pesado pode roubar poder.',weight:15,source:'https://champsidekick.com/champions/shathra/'},
  {members:['America Chavez','Kate Bishop'],title:'Dimensões e Trick Arrows',benefit:'Cada dimensão aberta encurta os bônus Indestrutível e Regeneração do defensor; Kate também acumula uma vez a mais cada Trick Arrow.',weight:14,source:'https://champsidekick.com/champions/america-chavez/'},
  {members:['Nico Minoru','Karolina Dean'],title:'Siphon',benefit:'Nico ganha o feitiço Siphon para roubar poder depois dos especiais.',weight:14,source:'https://champsidekick.com/champions/nico-minoru/'},
  {members:['Hulkling','Captain Marvel'],title:'Charges adicionais',benefit:'Hulkling mantém mais Charges; bônus útil, sem ser essencial.',weight:7,source:'https://champsidekick.com/champions/hulkling/'},
  {members:['Peni Parker','Spider-Gwen'],title:'Spider-Sense',benefit:'Peni começa cada luta com 4 cargas de Spider-Sense.',weight:10,source:'https://champsidekick.com/champions/peni-parker/'},
  {members:['Shuri','Okoye'],title:'Choques prolongados',benefit:'Os Choques da Shuri duram mais; bônus pequeno.',weight:6,source:'https://champsidekick.com/champions/shuri/'},
  {members:['Spider-Ham','Mojo'],title:'Poppers',benefit:'Os especiais que acionam muitos Poppers causam bem menos dano ao Mojo; pode ajudar contra chefes.',weight:9,source:'https://champsidekick.com/champions/spider-ham/'},
  {members:['Juggernaut','Colossus'],title:'Unstoppable inicial',benefit:'Juggernaut começa cada luta com 3 bônus Unstoppable.',weight:12,source:'https://champsidekick.com/champions/juggernaut/'},
  {members:['Knull','Gorr'],title:'Bleed extra',benefit:'Os ataques leves adicionam Bleed durante Corruption.',weight:12,source:'https://champsidekick.com/champions/knull/'},
  {members:['Werewolf By Night','Dracula'],title:'Children of the Night',benefit:'Chilling Howl concede a Werewolf By Night uma Fúria Passiva de +15% por 20 s.',weight:13,source:'https://champsidekick.com/champions/werewolf-by-night/'}
];
