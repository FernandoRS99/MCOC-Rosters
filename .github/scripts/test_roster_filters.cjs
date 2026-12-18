const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const nodes = {};
const savedFilters = new Map();
const buttons = ['class','rarity','rank','sort'].flatMap(kind => {
  const ids = kind === 'class' ? ['all','science','skill','mutant','cosmic','tech','mystic','unknown'] :
    kind === 'rarity' ? ['all','7','6','unknown'] : kind === 'rank' ? ['all','1','2','3','4','5','6','unknown'] : ['desc','asc'];
  return ids.map(id => ({dataset:{[kind]:id},attributes:{},count:{textContent:''},
    querySelector(selector){return selector === 'small' && id !== 'all' && kind !== 'sort' ? this.count : null;},
    addEventListener(event, callback){this[event] = callback;},
    setAttribute(key,value){this.attributes[key] = value;}}));
});
const node = id => nodes[id] ||= {value:'',innerHTML:'',textContent:'',
  addEventListener(event,callback){this[event] = callback;},focus(){this.focused = true;}};
const button = (kind,id) => buttons.find(item => item.dataset[kind] === id);
const ranks = JSON.parse(fs.readFileSync('ranks.json','utf8')).records;
const context = vm.createContext({
  document:{querySelector:node,querySelectorAll:selector => selector.split(',').flatMap(part => {
    const match = part.trim().match(/^\[data-(class|rarity|rank|sort)\]$/);
    return match ? buttons.filter(item => match[1] in item.dataset) : [];
  })},
  window:{addEventListener(){}},location:{hash:'#slimcrazy',hostname:'localhost'},
  localStorage:{getItem:key=>savedFilters.get(key) ?? null,setItem:(key,value)=>savedFilters.set(key,value)},
  pendingAdditions:()=>[],bindRankButtons(){},startRankSync(){},loadRanks(){},loadTopTierCatalog(){},
  powerFor:hero=>hero.power ?? null,rankFor:()=>null,rankLabel:()=>'',levelLabel:()=>'',
  currentRank:hero=>ranks[`${vm.runInContext('activeAccount.id',context)}|${hero.name}|${hero.stars}`]?.rank ?? hero.observedRank?.rank,
  evolutionLabel:()=>'',nextAction:()=>'',eligibilityLabel:()=>'',
  championPortrait:()=>'',visualBadges:()=>'',editRankButton:()=>''
});
for (const name of ['rosters.js','portraits.js','class-catalog.js','champion-classes.js']) vm.runInContext(fs.readFileSync(name,'utf8'),context);
vm.runInContext(fs.readFileSync('app.js','utf8').replace(/^selectAccount\(\);$/m,''),context);
const run = code => vm.runInContext(code,context);
run("activeAccount=accounts.find(a=>a.id==='slimcrazy'); renderRoster()");
assert.match(node('#app').innerHTML,/data-rarity="7"/);
assert.match(node('#app').innerHTML,/data-rank="6"/);
assert.match(node('#app').innerHTML,/data-rank="unknown"/);
assert.doesNotMatch(node('#app').innerHTML,/id="rarityRoster"|id="sortRoster"/);

button('class','mystic').click();
button('rarity','7').click();
button('rank','2').click();
const expected = run("activeAccount.heroes.filter(h=>classFor(h)==='mystic' && h.stars===7 && rosterRank(h)==='2').length");
assert.equal(node('#resultCount').textContent,`${expected} de ${run('activeAccount.heroes.length')} registros`);
assert.match(node('#heroGrid').innerHTML,/Nico Minoru/);
assert.doesNotMatch(node('#heroGrid').innerHTML,/Kushala/);
button('rank','3').click();
assert.match(node('#heroGrid').innerHTML,/Kushala/);
button('rarity','6').click();
assert.equal(run('rarityFilters.size'),2);
assert.equal(button('rarity','all').attributes['aria-pressed'],'false');
button('sort','asc').click();
assert.equal(run('sortOrder'),'asc');
node('#searchRoster').input({target:{value:'nico'}});
assert.equal(node('#resultCount').textContent,`1 de ${run('activeAccount.heroes.length')} registros`);
run('renderRoster()');
assert.equal(node('#searchRoster').value,'nico');
assert.equal(button('rank','2').attributes['aria-pressed'],'true');
run("renderNav=()=>{};renderProfile=()=>{};renderTop5=()=>{};location.hash='#kakashi-slim';selectAccount()");
assert.equal(run('rankFilters.size'),0);
run("location.hash='#slimcrazy';selectAccount()");
assert.equal(run('rankFilters.size'),2);
assert.equal(run('rarityFilters.size'),2);
assert.equal(run('sortOrder'),'asc');
button('rank','all').click();
assert.equal(run('rankFilters.size'),0);
node('#resetRosterFilters').click();
assert.equal(run('classFilters.size+rarityFilters.size+rankFilters.size'),0);
assert.equal(run('sortOrder'),'desc');
assert.equal(node('#searchRoster').value,'');
assert.equal(node('#searchRoster').focused,true);
run("location.hostname='fernandors99.github.io';renderRoster()");
assert.doesNotMatch(node('#app').innerHTML,/id="(?:rosterSettings|addChampion|importPrints|pickFolder)"/);
console.log('Filtros aprovados: classes, raridades e ranks combináveis; busca, ordem, persistência, limpeza e vitrine.');
