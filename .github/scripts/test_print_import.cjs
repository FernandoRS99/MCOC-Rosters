const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes={};const get=id=>nodes[id]||=(
 {value:'',dataset:{},hidden:false,disabled:false,addEventListener(n,fn){this[n]=fn;},
 reset(){},querySelectorAll(){return [];},showModal(){},close(){}});
const context={document:{querySelector:get},URLSearchParams,location:{hostname:'localhost'},AbortSignal,
 renderNav(){},renderProfile(){},renderTop5(){},renderRoster(){}};
vm.createContext(context);
vm.runInContext(fs.readFileSync('rosters.js','utf8')+fs.readFileSync('portraits.js','utf8')+`
 let activeAccount=accounts.find(a=>a.id==='slimcrazy99');
 const normalize=s=>s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const canonicalRosterName=name=>name;
 const escapeHtml=s=>String(s).replace(/[&<>"']/g,'');
 const powerFor=h=>h.power;
`+fs.readFileSync('champion-register.js','utf8')+fs.readFileSync('print-import.js','utf8'),context);
context.data={schemaVersion:1,reviewed:true,accountId:'slimcrazy99',heroes:[{name:'Novo campeão',stars:7,power:12000,rank:6}]};
const validate=()=>vm.runInContext("validatePrintImport(data,'slimcrazy99')",context);
assert.equal(validate()[0].rank,undefined,'Screenshot fields cannot change rank');
context.data.reviewed=false;assert.throws(validate,/revisão/);context.data.reviewed=true;
context.data.accountId='tensa.slim';assert.throws(validate,/outra conta/);context.data.accountId='slimcrazy99';
context.data.heroes.push({...context.data.heroes[0]});assert.throws(validate,/repetido/);context.data.heroes.pop();
context.data.heroes[0].power=NaN;assert.throws(validate,/Confira/);context.data.heroes[0].power=12000;
vm.runInContext("rosterLoaded=true;printImport={accountId:data.accountId,heroes:validatePrintImport(data,data.accountId)};openPrintImport()",context);
assert.equal(get('#championForm').dataset.printImport,'yes');
assert.equal(get('#championSubmit').disabled,false);
let payload=vm.runInContext("championPayload(document.querySelector('#championForm'))",context);
assert.equal(payload.heroes.length,1);
vm.runInContext('activeAccount.heroes.push(...printImport.heroes)',context);
assert.throws(()=>vm.runInContext("championPayload(document.querySelector('#championForm'))",context),/já estão/);
vm.runInContext('openChampionForm()',context);assert.equal(get('#championForm').dataset.printImport,'no');
vm.runInContext("printImport.heroes=Array.from({length:100},(_,i)=>({name:'Campeão de nome muito longo para teste '.repeat(2)+i,stars:6,power:20000}))",context);
payload=vm.runInContext('printImportGroups()',context);
assert.ok(payload.batch.length>0 && payload.batch.length<=30);
assert.ok(new URLSearchParams({body:JSON.stringify({accountId:'slimcrazy99',heroes:payload.batch})}).toString().length<=4500);
vm.runInContext('openPrintImport()',context);
const before=vm.runInContext('printImportBatch.map(h=>h.name)',context);
vm.runInContext('activeAccount.heroes.push(printImportBatch[0])',context);
payload=vm.runInContext("championPayload(document.querySelector('#championForm'))",context);
assert.equal(payload.heroes.length,before.length-1);
assert.equal(payload.heroes.every(h=>before.includes(h.name)),true,'Sync cannot add unseen heroes to the reviewed lot');
vm.runInContext("activeAccount=accounts.find(a=>a.id==='tensa-slim')",context);
assert.throws(()=>vm.runInContext('printImportGroups()',context),/outra conta/);
console.log('OK: conta, revisão obrigatória, duplicatas, PI válido, preservação de campos, lotes e reimportação idempotente.');

(async()=>{
 vm.runInContext("activeAccount=accounts.find(a=>a.id==='slimcrazy99')",context);
 context.fetch=async()=>({ok:true,text:async()=>fs.readFileSync('rosters.js','utf8')});
 const fixture={schemaVersion:1,reviewed:true,accountId:'slimcrazy99',heroes:[{name:'Campeão novo para teste',stars:6,power:6065},{name:'Shuri',stars:6,power:28179}]};
 const piButton={dataset:{importPi:'0'},addEventListener(n,fn){this[n]=fn;}};
 get('#championBatch').querySelectorAll=()=>[piButton];
 let edited;
 context.openRankForm=hero=>{edited=hero;get('#heroRank').value='5';get('#heroLevel').value='65';};
 const input={files:[{size:400,text:async()=>JSON.stringify(fixture)}],value:'test.json'};
 await get('#printImportFile').change({currentTarget:input});
 assert.equal(input.value,'');
 assert.match(get('#printImportStatus').textContent,/Nada foi gravado/);
 assert.match(get('#championBatch').innerHTML,/Campeão novo para teste/);
 assert.match(get('#championBatch').innerHTML,/Revisar PI/);
 piButton.click();
 assert.equal(edited.name,'Shuri');assert.equal(edited.stars,6);
 assert.equal(get('#heroPower').value,28179);
 assert.equal(get('#heroRank').value,'5');assert.equal(get('#heroLevel').value,'65');
 console.log('OK: leitura do arquivo e consulta do elenco, revisão de PI e preservação dos demais campos; nenhuma issue enviada.');
})().catch(error=>{console.error(error);process.exitCode=1;});
