const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'top-tier-catalog.json'), 'utf8'));
assert.equal(Object.keys(catalog.classes).length, 6);
for (const [classId, entries] of Object.entries(catalog.classes)) {
  assert.equal(entries.length, 10, `${classId}: devem existir dez opções`);
  assert.equal(new Set(entries.map(entry => entry[0])).size, 10, `${classId}: nomes repetidos`);
  for (const [name] of entries) assert.ok(Number.isInteger(catalog.consensusScores[name]), `${classId}: sem pontuação para ${name}`);
}

const editor = fs.readFileSync(path.join(root, 'rank-editor.js'), 'utf8');
const portraitSource = editor.slice(editor.indexOf('function championPortrait('), editor.indexOf('const readyForUse ='));
const badgeContext = {
  imageFor:()=> 'test.png', escapeHtml:value=>String(value), ascension7For:()=>null,
  eligibilityFor:()=> 'unknown', ascensionEmblem:()=>'', questTiers:{Hulkling:'S', Kushala:'A'}
};
vm.createContext(badgeContext);
vm.runInContext(`${portraitSource}\nthis.portrait = championPortrait;`, badgeContext);
assert.match(badgeContext.portrait({name:'Hulkling',stars:7}, false, 2, {score:100}), /class="priority-score"[^>]*>100 - S<\/span>/);
assert.match(badgeContext.portrait({name:'Kushala',stars:7}, false, 3, {score:100}), /class="priority-score"[^>]*>100 - A<\/span>/);
assert.match(badgeContext.portrait({name:'Sem tier',stars:7}, false, 4, {score:80}), /class="priority-score"[^>]*>80<\/span>/);
const selection = editor.slice(editor.indexOf('function topFiveCandidates('), editor.indexOf('const rankKey ='));
const context = {
  topTierCatalog: catalog,
  recommendations: {test: [
    {name:'Atual 1',stars:7}, {name:'Atual 2',stars:7}, {name:'Atual 3',stars:7},
    {name:'Atual 4',stars:7}, {name:'Atual 5',stars:7}
  ]},
  recommendationReserves: {},
  questTiers: {},
  championClassOptions:['science','skill','mutant','cosmic','tech','mystic'].map(id=>({id,name:id})),
  readyForUse: () => false,
  permanentRanks: {records:{}},
  gameRules: {levelCaps:{6:[25,35,45,55,65],7:[25,35,45,55,65,75]},ascensionCeiling:{7:6}},
};
vm.createContext(context);
vm.runInContext(`${selection}\nthis.select = topFiveCandidates; this.targets = metaTargets;`, context);
const baseHeroes = context.recommendations.test.map(pick => ({...pick,classId:'science'}));
const add = hero => context.select({id:'test',heroes:[...baseHeroes,hero]}).slice(0,5).map(pick => pick.name);
assert.ok(context.targets({id:'test',heroes:baseHeroes}).some(entry => entry.name === 'Knull'), 'Knull ausente deve aparecer nas metas');
assert.ok(!context.targets({id:'test',heroes:[...baseHeroes,{name:'Knull',stars:7,classId:'cosmic'}]}).some(entry => entry.name === 'Knull'), 'campeão cadastrado sai das metas');
assert.ok(context.select({id:'test',heroes:baseHeroes}).slice(0,5).every(pick => pick.score < catalog.consensusScores.Knull), 'a nota nova é maior que as cinco atuais');
assert.ok(add({name:'Knull',stars:7,classId:'cosmic'}).includes('Knull'), '7★ S do consenso deve entrar');
assert.ok(!add({name:'Knull',stars:6,classId:'cosmic'}).includes('Knull'), '6★ não deve entrar pelo catálogo');
assert.ok(!add({name:'Knull',stars:7,classId:'science'}).includes('Knull'), 'classe errada não deve entrar');
assert.ok(!add({name:'Senhor Fantástico (Vitorioso)',stars:7,classId:'science'}).includes('Senhor Fantástico (Vitorioso)'), 'sem consenso aprovado não deve entrar');
context.readyForUse = hero => hero.name === 'Knull';
assert.ok(!add({name:'Knull',stars:7,classId:'cosmic'}).includes('Knull'), 'evolução concluída sai da fila');
const live = {topTierCatalog:JSON.parse(JSON.stringify(catalog)), readyForUse:()=>false,
  permanentRanks:{records:{}},
  championClassOptions:['science','skill','mutant','cosmic','tech','mystic'].map(id=>({id,name:id}))};
vm.createContext(live);
for (const file of ['rosters.js','recommendations.js','champion-guides.js','recommendation-roster-snapshot.js','game-rules.js','roster-name-aliases.js']) vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),live);
vm.runInContext(`for (const entries of Object.values(topTierCatalog.classes)) for (const entry of entries) if (entry[2]) entry[2]=canonicalRosterName(entry[2]); for (const [name,rating] of Object.entries(topTierCatalog.additionalRatings)) topTierCatalog.additionalRatings[canonicalRosterName(name)]=rating;`,live);
vm.runInContext(`${selection}\nthis.testPick = topFiveCandidates; this.targets = metaTargets; this.preview = accounts.map(account => [account.id, topFiveCandidates(account).slice(0,5).map(pick => pick.name)]); this.missingGuides = this.preview.flatMap(([, picks]) => picks.filter(name => !championGuides[name])); this.missingRatings = accounts.flatMap(account => topFiveCandidates(account).slice(0,5).filter(pick => !communityRatingFor(account.heroes.find(hero => hero.name === pick.name && hero.stars === pick.stars))).map(pick => ({accountId:account.id,name:pick.name,stars:pick.stars,editorial:[...(recommendations[account.id]||[]),...(recommendationReserves[account.id]||[])].some(item => item.name === pick.name && item.stars === pick.stars)}))); this.victoriousRating = communityRatingFor({name:'Mister Fantastic (Victorious)',classId:'science'});`,live);
assert.deepEqual([...live.missingGuides], [], 'candidatos atuais devem ter guia e rotação');
assert.ok([...live.missingRatings].every(pick => pick.editorial), 'candidato automático sem pontuação não pode entrar no Top 5');
assert.deepEqual([...live.missingRatings].map(pick => `${pick.accountId}: ${pick.name}`), ["tensa-slim: Chee'ilth"], 'somente a escolha editorial conhecida pode ficar sem nota de consenso');
assert.equal(live.victoriousRating.score, 60, 'variante Vitorioso deve ter nota própria');
assert.equal(live.victoriousRating.ratedBy, 1, 'nota provisória do Vitorioso vem de um criador');
const slimcrazyTop = live.preview.find(([accountId]) => accountId === 'slimcrazy')[1];
assert.ok(slimcrazyTop.includes('Hulkling'), 'Hulkling 7★ Tier S e nota 100 deve entrar no Top 5 da Slimcrazy');
assert.ok(!slimcrazyTop.includes('Crossbones'), 'Tier A empatado deve ceder vaga ao Tier S');
for (const [accountId, picks] of live.preview) console.log(`${accountId}: ${picks.join(' · ')}`);
console.log('Catálogo e substituição automática: OK');

if (process.argv.includes('--sqlite-stdin')) {
  // Input comes from the in-memory SQLite copy created by test_top5_db_simulation.py.
  const {before, after} = JSON.parse(fs.readFileSync(0, 'utf8'));
  const beforeTop = live.testPick(before).slice(0,5).map(pick => pick.name);
  const afterTop = live.testPick(after).slice(0,5).map(pick => pick.name);
  assert.ok(!beforeTop.includes('Knull'));
  assert.ok(afterTop.includes('Knull'), 'novo Knull 7★ elegível deve entrar no Top 5 real da slimcrazy99');
  assert.equal(after.heroes.length, before.heroes.length+1);
  console.log('SQLite em memória, slimcrazy99:', beforeTop.join(' · '), '=>', afterTop.join(' · '));
}
