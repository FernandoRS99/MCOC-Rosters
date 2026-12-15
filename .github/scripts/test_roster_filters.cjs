const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const nodes = {};
const savedFilters = new Map();
const buttons = ['all','science','skill','mutant','cosmic','tech','mystic','unknown'].map(id => ({dataset:{class:id}, attributes:{}, count:{textContent:''}, querySelector(selector){return selector==='small' && id!=='all' ? this.count : null;},addEventListener(event,callback){this[event]=callback;},setAttribute(key,value){this.attributes[key]=value;}}));
const node = id => nodes[id] ||= {value:'',innerHTML:'',textContent:'',addEventListener(event,callback){this[event]=callback;},insertAdjacentHTML(){},focus(){this.focused=true;}};
const context = vm.createContext({
  document:{querySelector:node,querySelectorAll:selector=>selector==='[data-class]' ? buttons : []},
  window:{addEventListener(){}},location:{hash:'#slimcrazy99',hostname:'localhost'},
  localStorage:{getItem:key=>savedFilters.get(key) ?? null,setItem:(key,value)=>savedFilters.set(key,value)},
  pendingAdditions:()=>[],bindRankButtons(){},startRankSync(){},loadRanks(){},loadTopTierCatalog(){},
  powerFor:hero=>hero.power ?? null,rankFor:()=>null,rankLabel:()=>'',levelLabel:()=>'',
  evolutionLabel:()=>'',nextAction:()=>'',eligibilityLabel:()=>'',
  championPortrait:()=>'',visualBadges:()=>'',editRankButton:()=>''
});
for (const name of ['rosters.js','portraits.js','class-catalog.js','champion-classes.js']) vm.runInContext(fs.readFileSync(name,'utf8'),context);
const app = fs.readFileSync('app.js','utf8').replace(/^selectAccount\(\);$/m,'');
vm.runInContext(app,context);
const run = code => vm.runInContext(code,context);
run("activeAccount=accounts.find(a=>a.id==='slimcrazy99'); renderRoster()");
assert.equal(run('activeAccount.heroes.length'),258);
assert.equal(run("activeAccount.heroes.filter(h=>classFor(h)==='unknown').length"),0);
assert.equal(run("classFor({name:'Homem-Formiga',portrait:'assets/portraits/antman_future.png'})"),'tech');
assert.equal(run("classFor({name:'Homem-Formiga (clássico)'})"),'science');
assert.equal(run("classFor({name:'Homem-Formiga',imageNote:'Retrato ilustrativo'})"),'unknown');
assert.equal(run("classFor({name:'Campeão futuro'})"),'unknown');
buttons.find(b=>b.dataset.class==='mystic').click();
node('#rarityRoster').change({target:{value:'6'}});
node('#searchRoster').input({target:{value:'america'}});
assert.equal(node('#resultCount').textContent,'1 de 258 registros');
assert.match(node('#heroGrid').innerHTML,/America Chavez/);
assert.match(node('#heroGrid').innerHTML,/aria-label="Classe: Místico"/);
assert.doesNotMatch(node('#heroGrid').innerHTML,/>Místico</);
run('renderRoster()'); // Rebuild after refreshed roster data must preserve all controls.
assert.equal(node('#searchRoster').value,'america');
assert.equal(node('#rarityRoster').value,'6');
assert.equal(node('#sortRoster').value,'desc');
assert.equal(run("classFilters.has('mystic')"),true);
node('#searchRoster').input({target:{value:''}});
buttons.find(b=>b.dataset.class==='tech').click();
assert.equal(run("classFilters.size"),2);
assert.equal(buttons.find(b=>b.dataset.class==='all').attributes['aria-pressed'],'false');
const expected = run("activeAccount.heroes.filter(h=>h.stars===6 && ['tech','mystic'].includes(classFor(h))).length");
assert.equal(node('#resultCount').textContent,`${expected} de 258 registros`);
node('#resetRosterFilters').click();
assert.equal(node('#resultCount').textContent,'258 de 258 registros');
assert.equal(node('#searchRoster').value,'');
assert.equal(node('#rarityRoster').value,'all');
assert.equal(node('#sortRoster').value,'desc');
assert.equal(run('classFilters.size'),0);
assert.equal(node('#searchRoster').focused,true);
run("classFilters.add('tech');query='shuri';filter='7';renderNav=()=>{};renderProfile=()=>{};renderTop5=()=>{};location.hash='#slimcrazy';selectAccount()");
assert.equal(run('classFilters.size'),0);
assert.equal(run('query'),'');
assert.equal(run('filter'),'all');
assert.equal(node('#resultCount').textContent,`${run('activeAccount.heroes.length')} de ${run('activeAccount.heroes.length')} registros`);
const ordered = run("sortedRosterHeroes([{name:'sem PI',power:null},{name:'baixo',power:10},{name:'alto',power:30},{name:'igual',power:10}], 'desc').map(hero=>hero.name).join(',')");
assert.equal(ordered,'alto,baixo,igual,sem PI');
assert.equal(run("sortedRosterHeroes([{name:'sem PI',power:null},{name:'baixo',power:10},{name:'alto',power:30},{name:'igual',power:10}], 'asc').map(hero=>hero.name).join(',')"),'baixo,igual,alto,sem PI');
node('#sortRoster').change({target:{value:'asc'}});
assert.equal(run('sortOrder'),'asc');
run('renderRoster()');
assert.equal(node('#sortRoster').value,'asc');
buttons.find(b=>b.dataset.class==='science').click();
node('#rarityRoster').change({target:{value:'7'}});
node('#searchRoster').input({target:{value:'photon'}});
run("location.hash='#slimcrazy';selectAccount()"); // Simulates closing and reopening the same account.
assert.equal(node('#searchRoster').value,'photon');
assert.equal(node('#rarityRoster').value,'7');
assert.equal(node('#sortRoster').value,'asc');
assert.equal(run("classFilters.has('science')"),true);
run("location.hash='#kakashi-slim';selectAccount()");
assert.equal(node('#rarityRoster').value,'all'); // Each account has its own saved choice.
run("location.hash='#slimcrazy';selectAccount()");
assert.equal(node('#searchRoster').value,'photon');
assert.equal(node('#sortRoster').value,'asc');
run("location.hash='';selectAccount()"); // The desktop launcher now opens without a forced account hash.
assert.equal(run('activeAccount.id'),'slimcrazy');
assert.equal(node('#rarityRoster').value,'7');
node('#resetRosterFilters').click();
run('selectAccount()');
assert.equal(node('#searchRoster').value,'');
assert.equal(node('#rarityRoster').value,'all');
assert.equal(node('#sortRoster').value,'desc');
assert.equal(run('classFilters.size'),0);
run("filter='7';renderCards()");
assert.equal(Number(buttons.find(b=>b.dataset.class==='mutant').count.textContent),13);
run("filter='all';renderCards()");
assert.equal(Number(buttons.find(b=>b.dataset.class==='mutant').count.textContent),14);
run("query='Jean';filter='7';renderCards()");
assert.equal(Number(buttons.find(b=>b.dataset.class==='mutant').count.textContent),1);
console.log('Filtros aprovados: classe + estrelas + busca, múltipla seleção, variantes, símbolos acessíveis, atualização, limpeza e troca de conta.');

run("location.hostname='fernandors99.github.io';renderRoster()");
assert.doesNotMatch(node('#app').innerHTML,/id="(?:rosterSettings|addChampion|importPrints|pickFolder)"/);
assert.doesNotMatch(node('#heroGrid').innerHTML,/type="file"/);
console.log('Pages aprovado como vitrine: sem cadastro, importação ou troca de imagens.');
