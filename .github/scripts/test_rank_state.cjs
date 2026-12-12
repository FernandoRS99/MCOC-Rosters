const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const context = {document:{querySelector:()=>({addEventListener(){}})},activeAccount:{id:'kakashi-slim'}};
vm.createContext(context);
vm.runInContext(fs.readFileSync('game-rules.js','utf8'),context);
vm.runInContext(fs.readFileSync('rank-editor.js','utf8') + `
globalThis.check=(records,hero)=>{
  permanentRanks={version:1,records};
  return {label:rankLabel(hero),evolution:evolutionLabel(hero),ready:!!readyForUse(hero),action:nextAction(hero)};
};
globalThis.leaders=(records,heroes,declared)=>{
  permanentRanks={version:1,records};
  activeAccount.heroes=heroes;
  activeAccount.profile={currentLeader:declared};
  return profileLeaders().map(h=>h.name);
};`, context);
const hero = {name:'Hulkling',stars:6};
const key = 'kakashi-slim|Hulkling|6';
let state = context.check({[key]:{rank:5,awakened:'yes'}},hero);
assert.equal(state.label,'R5/5 · editado por você');
assert.equal(state.ready,false);
assert.match(state.evolution,/Ascensão: a informar/);
assert.match(state.action,/informar ascensão/);
state=context.check({[key]:{rank:5,level:65,awakened:'no',ascended:'yes'}},hero);
assert.equal(state.ready,true);
assert.match(state.evolution,/Despertado: não/);
assert.match(state.evolution,/Ascensão: sim/);
state=context.check({[key]:{rank:5,awakened:'yes',ascended:'no'}},hero);
assert.equal(state.ready,false);
assert.match(state.action,/recursos para ascender/);
state=context.check({}, {...hero,observedAscension:{value:'yes'}});
assert.equal(state.ready,false); // Ascension is not a rank.
state=context.check({[key]:{rank:null,awakened:'unknown',ascended:'unknown'}},
  {...hero,observedRank:{rank:5,maximum:5},observedAscension:{value:'yes'}});
assert.equal(state.label,'Rank não informado');
assert.match(state.evolution,/Ascensão: a informar/);
state=context.check({}, {name:'Shuri',stars:7,observedRank:{rank:3,maximum:6}});
assert.equal(state.label,'R3/6 · perfil enviado');
const shuri={name:'Shuri',stars:7,verification:'screenshot',power:30000};
const hulkling={name:'Hulkling',stars:6};
assert.deepEqual(Array.from(context.leaders({[key]:{rank:5,awakened:'yes'}},[shuri,hulkling])),['Shuri']);
assert.deepEqual(Array.from(context.leaders({[key]:{rank:5,awakened:'yes',power:40000}},[shuri,hulkling])),['Hulkling','Shuri']);
assert.deepEqual(Array.from(context.leaders({[key]:{rank:5,awakened:'yes',power:20000}},[shuri,hulkling])),['Shuri','Hulkling']);
assert.deepEqual(Array.from(context.leaders({},[shuri,hulkling],{name:'Hulkling',stars:6})),['Hulkling','Shuri']);
console.log('OK: rank, despertar e ascensão independentes; R5 desconhecido não é concluído; edits têm precedência.');
console.log('OK: destaques ordenados pelo PI, sem deduzir PI do rank; declaração sem PI é identificada.');
const nodes = {};
context.document.querySelector = id => nodes[id] ||= {innerHTML:'',addEventListener(){},querySelectorAll(){return []},clientWidth:500};
context.escapeHtml = value => String(value);
context.imageFor = () => 'test.png';
vm.runInContext(fs.readFileSync('rosters.js','utf8'),context);
vm.runInContext(fs.readFileSync('recommendations.js','utf8'),context);
vm.runInContext(`activeAccount=accounts[0]; permanentRanks={version:1,records:{'kakashi-slim|Hulkling|6':{rank:5,level:65,awakened:'yes',ascended:'yes'}}};renderTop5();`,context);
const html = nodes['#top5'].innerHTML;
assert.equal((html.match(/class="priority-card"/g)||[]).length,5);
assert.ok(!html.split('class="ready-champions"')[0].includes('Hulkling'));
assert.ok(html.split('class="ready-champions"')[1].includes('Hulkling'));
assert.match(html, /Jean Grey/); // Reserve fills the completed champion's vacancy.
console.log('OK: R5 ascendido sai do carrossel, segue visível e abre vaga para candidato de reserva.');
state=context.check({[key]:{rank:5,level:30,awakened:'yes',ascended:'yes'}},hero);
assert.equal(state.ready,false);
assert.match(state.action,/nível 65/);
state=context.check({'kakashi-slim|Peni Parker|7':{rank:6,level:75,awakened:'yes',ascensionLevel:0}},{name:'Peni Parker',stars:7});
assert.equal(state.ready,false);
assert.match(state.evolution,/Ascensão\+: A0/);
state=context.check({'kakashi-slim|Peni Parker|7':{rank:3,level:20,awakened:'yes',ascensionLevel:2}},{name:'Peni Parker',stars:7});
assert.match(state.action,/nível 45/);
state=context.check({[key]:{rank:5,level:null,awakened:'yes',ascended:'yes'}},{...hero,observedRank:{rank:5,maximum:5},observedLevel:{value:65}});
assert.equal(state.ready,false);
assert.match(state.action,/Informar nível/);
console.log('OK: nível atual não é deduzido do rank; 7 estrelas A0 não é concluído; reset do nível tem precedência.');

vm.runInContext(`globalThis.portraitCheck=(stars,level)=>{
  activeAccount={id:'test'};
  permanentRanks={version:1,records:{[rankKey('test',{name:'Adam Warlock',stars})]:{ascensionLevel:level,ascended:'yes'}}};
  return championPortrait({name:'Adam Warlock',stars});
};`,context);
assert.match(context.portraitCheck(7,1),/ascended-seven/);
assert.match(context.portraitCheck(7,2),/portrait-ascension">A2/);
assert.ok(!context.portraitCheck(7,0).includes('ascended-seven'));
assert.ok(!context.portraitCheck(7,null).includes('ascended-seven'));
assert.ok(!context.portraitCheck(6,1).includes('ascended-seven'));
console.log('OK: moldura acompanha Ascensão+ somente em 7 estrelas; A0 e desconhecido mantêm retrato comum.');
