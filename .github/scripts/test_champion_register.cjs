const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

(async () => {
  const nodes = {};
  const get = id => nodes[id] ||= {value:'',dataset:{},hidden:false,disabled:false,
    addEventListener(name,fn){this[name]=fn;},reset(){},reportValidity(){return true;},showModal(){this.open=true;},close(){this.open=false;}};
  const context = {document:{querySelector:get}, location:{hostname:'localhost'}, AbortSignal,
    renderNav(){},renderProfile(){},renderTop5(){},renderRoster(){}};
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('rosters.js','utf8') + fs.readFileSync('portraits.js','utf8') + `
    let activeAccount = accounts.find(a=>a.id==='slimcrazy99');
    const normalize = v=>v.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
    const escapeHtml = v=>String(v).replace(/[&<>"']/g,'');
  ` + fs.readFileSync('champion-register.js','utf8'), context);
  // Recreate the original review fixture independently of the live roster.
  vm.runInContext("activeAccount.heroes=activeAccount.heroes.filter(h=>!observedAdditions.heroes.some(n=>n.name===h.name && n.stars===h.stars));rosterLoaded=true;openChampionForm(7)", context);
  let prevented=false;
  const submit = () => { prevented=false;get('#championForm').submit({currentTarget:get('#championForm'),preventDefault(){prevented=true;}}); };
  const payload = () => JSON.parse(get('#championIssueBody').value.match(/```json\n(.*)\n```/s)[1]);
  submit();
  assert.equal(prevented,false);
  assert.equal(payload().accountId,'slimcrazy99');
  assert.equal(payload().heroes.length,8);
  assert.equal(payload().heroes.find(h=>h.name==='Hulk Imortal').power,18658);
  assert.equal(payload().powerCorrections[0].power,14920);
  assert.ok(new URLSearchParams({body:get('#championIssueBody').value}).toString().length < 6000);
  vm.runInContext('openChampionForm(6)',context);submit();
  const firstBatch=payload();
  assert.equal(firstBatch.heroes.length,30);
  assert.equal(firstBatch.heroes.every(h=>h.stars===6),true);
  assert.equal(firstBatch.powerCorrections[0].portrait,'assets/portraits/antman_future.png');
  assert.ok(new URLSearchParams({body:get('#championIssueBody').value}).toString().length < 6000);
  context.firstBatch=firstBatch;
  vm.runInContext('activeAccount.heroes.push(...firstBatch.heroes);openChampionForm(6)',context);submit();
  assert.equal(payload().heroes.length,30);
  assert.equal(payload().heroes.some(h=>firstBatch.heroes.some(old=>h.name===old.name)),false);
  vm.runInContext('openChampionForm()',context);
  get('#newChampionName').value='Jean Grey';get('#newChampionStars').value='7';get('#newChampionPower').value='';submit();
  assert.equal(prevented,true);
  assert.match(get('#championFormStatus').textContent,/já está nesta conta/);
  get('#newChampionName').value='Campeão novo';submit();
  assert.equal(prevented,false);
  assert.equal(payload().heroes[0].power,null);
  get('#newChampionName').value='<script>';submit();assert.equal(prevented,true);
  const source=fs.readFileSync('rosters.js','utf8');
  context.fetch=async()=>({ok:true,text:async()=>source});
  await vm.runInContext('refreshRoster()',context);
  assert.equal(vm.runInContext('pendingAdditions(6).length',context),0);
  context.fetch=async()=>({ok:true,text:async()=>source+';globalThis.bad=true;'});
  await assert.rejects(vm.runInContext('refreshRoster()',context));
  assert.equal(context.bad,undefined);
  console.log('OK: formulário de issue sem envio, conta, raridade, lotes sucessivos, PI opcional, duplicatas, tamanho do link e sincronização sem executar código remoto.');
})().catch(error=>{console.error(error);process.exitCode=1;});
