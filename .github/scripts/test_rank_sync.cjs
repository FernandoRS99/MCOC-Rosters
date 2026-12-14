const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

(async () => {
  const nodes = {};
  const events = {};
  let timer, calls = 0, renders = 0, pending;
  let data = {version:1, records:{'slimcrazy|Okoye|6':{rank:5,level:65,power:31023}}};
  const context = {
    document:{visibilityState:'visible', querySelector:id => nodes[id] ||= {addEventListener(){},scrollLeft:120},
      addEventListener:(name,fn)=>{events[name]=fn;}},
    window:{addEventListener:(name,fn)=>{events[name]=fn;}},
    location:{hostname:'fernandors99.github.io'}, AbortSignal,
    setInterval:(fn,ms)=>{assert.equal(ms,30000);timer=fn;},
    fetch:async (url, options)=>{
      calls++;
      assert.match(url,/raw.githubusercontent.com.*updated=/);
      assert.equal(options.cache,'no-store');
      if (pending) await pending;
      return {ok:true,json:async()=>data};
    },
    renderNav(){},renderProfile:()=>{renders++;},renderTop5(){},renderCards(){},
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('rank-editor.js','utf8'),context);
  await vm.runInContext('startRankSync()',context);
  assert.equal(renders,1);
  await timer();
  assert.equal(renders,1,'unchanged data must not rebuild cards');
  data = {version:1,records:{'slimcrazy|Okoye|6':{rank:5,level:65,power:32000}}};
  let release;
  pending = new Promise(resolve=>{release=resolve;});
  const first=events.focus();
  const second=events.visibilitychange();
  assert.equal(first,second,'overlapping events share one request');
  release(); await first; pending=null;
  assert.equal(renders,2);
  assert.equal(nodes['#top5Track'].scrollLeft,120);
  context.document.visibilityState='hidden';
  const previousCalls=calls;
  await timer(); assert.equal(calls,previousCalls);
  context.document.visibilityState='visible';
  context.fetch=async()=>{throw Error('offline');};
  await events.online();
  assert.equal(vm.runInContext('ranksLoaded',context),true);
  assert.match(nodes['#rankSyncStatus'].textContent,/Últimos dados mantidos/);
  context.fetch=async()=>({ok:true,json:async()=>data});
  await timer();
  assert.match(nodes['#rankSyncStatus'].textContent,/Atualizado às/);
  console.log('OK: atualização inicial, periódica, foco, deduplicação, pausa em aba oculta, recuperação e preservação dos dados.');
})().catch(error=>{console.error(error);process.exitCode=1;});
