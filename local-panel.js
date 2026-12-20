let localDatabaseReady = false;
let localCatalog = [];
let localImportPayload = null;
let editingLocalHero = false;
let originalLocalHeroKey = null;

async function localRequest(path, options = {}) {
  const response = await fetch(path, {cache:'no-store', ...options, headers:{'Content-Type':'application/json','X-MCOC-Local':'1',...options.headers}});
  const data = await response.json();
  if (!response.ok) {
    const message = Array.isArray(data.detail) ? data.detail.map(item => item.msg).join(' · ') : data.detail;
    throw Error(message || 'Não foi possível concluir a operação.');
  }
  return data;
}
async function detectLocalDatabase() {
  if (!['127.0.0.1','localhost'].includes(location.hostname)) return;
  try {
    const status = await localRequest('/api/status');
    if (status.mode !== 'local') return;
    const catalog = await localRequest('/api/catalog');
    localCatalog = catalog.champions;
    localDatabaseReady = true;
    document.documentElement.classList.add('local-app');
    const toolbar=document.createElement('div');toolbar.className='desktop-toolbar';
    toolbar.innerHTML='<span class="desktop-mode">BANCO LOCAL</span><button type="button" id="desktopSettings">⚙ Gerenciar elenco</button>';
    document.querySelector('.topbar').append(toolbar);
    document.querySelector('#desktopSettings').addEventListener('click',openRosterSettings);
  } catch { /* Static previews keep the existing GitHub flow. */ }
}

function showSettingsDialog(dialog) {
  document.body.classList.add('settings-modal-open');
  dialog.addEventListener('close',()=>{
    document.body.classList.remove('settings-modal-open');
    dialog.classList.remove('hero-wizard-open');
    dialog.scrollTop=0;
    clearTimeout(publicationTimer);
    publicationTimer=undefined;
    clearPublicationPanel(dialog);
  },{once:true});
  if(!dialog.dataset.modalBehavior){
    dialog.addEventListener('cancel',event=>event.preventDefault());
    dialog.addEventListener('click',event=>{if(event.target===dialog)event.stopPropagation();});
    dialog.dataset.modalBehavior='locked';
  }
  dialog.showModal();
  dialog.scrollTop=0;
}

function clearPublicationPanel(root=document) {
  const panel=root.querySelector('.publication-panel');
  if(!panel)return;
  panel.hidden=true;
  panel.querySelector('#localPublishStatus').textContent='';
  panel.querySelector('#localPublishLog').replaceChildren();
  const button=panel.parentElement.querySelector('#localPublish');
  if(button)button.disabled=false;
}

function prepareSettingsCarousel(dialog) {
  const home=document.createElement('div');home.className='settings-home';
  const nav=document.createElement('nav');nav.className='settings-carousel-nav';nav.setAttribute('aria-label','Seções da configuração');
  const names=['Conta e publicação','Progressão','Importação'];
  nav.innerHTML=names.map((name,index)=>`<button type="button" data-settings-tab="${index}" aria-pressed="${index===0}"><span>0${index+1}</span>${name}</button>`).join('');
  const viewport=document.createElement('div');viewport.className='settings-carousel-viewport';
  const track=document.createElement('div');track.className='settings-carousel-track';
  names.forEach((name,index)=>{const slide=document.createElement('section');slide.className='settings-carousel-slide';slide.dataset.settingsSlide=index;slide.setAttribute('aria-label',name);track.append(slide);});
  viewport.append(track);home.append(nav,viewport);
  const account=dialog.querySelector(':scope > p'),actions=dialog.querySelector('.settings-actions'),help=dialog.querySelector(':scope > .settings-help');
  const progression=dialog.querySelector('#progressionForm'),publication=dialog.querySelector('.publication-panel');
  const importFile=dialog.querySelector('#localImportFile'),preview=dialog.querySelector('#localImportPreview');
  const slides=track.querySelectorAll('.settings-carousel-slide');
  [account,actions,help,publication].filter(Boolean).forEach(node=>slides[0].append(node));
  if(progression)slides[1].append(progression);
  const importHeading=document.createElement('div');importHeading.className='import-carousel-heading';importHeading.innerHTML='<h3>Importar campeões</h3><p>Escolha um arquivo JSON. A prévia aparecerá aqui para você conferir antes de gravar.</p>';
  slides[2].append(importHeading,importFile,preview);
  dialog.querySelector('#localHeroForm').after(home);
  let current=0;
  const show=index=>{current=Math.max(0,Math.min(2,index));track.style.transform=`translateX(-${current*100/3}%)`;nav.querySelectorAll('[data-settings-tab]').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===current)));slides.forEach((slide,i)=>{slide.setAttribute('aria-hidden',String(i!==current));slide.inert=i!==current;});};
  nav.querySelectorAll('[data-settings-tab]').forEach(button=>button.addEventListener('click',()=>show(Number(button.dataset.settingsTab))));
  show(0);
  return {show,home};
}

function prepareHeroWizard(dialog) {
  const form=dialog.querySelector('#localHeroForm');
  const name=form.querySelector('label:has(#localHeroName)'),stars=form.querySelector('label:has(#localHeroStars)');
  const classes=form.querySelector('.local-class-field'),grid=form.querySelector('.local-form-grid');
  const ascended=form.querySelector('#localAscendedField'),ascension=form.querySelector('#localAscension7Fields'),help=form.querySelector('.settings-help');
  const status=form.querySelector('#localHeroStatus'),save=form.querySelector('#localSaveHero');
  const datalist=form.querySelector('#localChampionNames');
  const portraitPreview=document.createElement('div');
  portraitPreview.id='localCatalogPreview';portraitPreview.className='local-catalog-preview';portraitPreview.hidden=true;
  const dataGrid=document.createElement('div');dataGrid.className='wizard-data-grid';
  [...grid.children,ascended,ascension].filter(Boolean).forEach(node=>dataGrid.append(node));
  const steps=[
    {label:'Campeão',hint:'Escolha a versão e a raridade.',items:[name,datalist,portraitPreview,stars,classes]},
    {label:'Dados do jogo',hint:'Preencha somente valores conferidos no jogo.',items:[dataGrid,help]},
    {label:'Confirmar',hint:'Revise os dados antes de salvar neste PC.',items:[]}
  ];
  const track=document.createElement('div');track.className='hero-wizard-viewport';track.innerHTML=`<div class="hero-wizard-track">${steps.map((step,index)=>`<section class="hero-wizard-slide" data-wizard-slide="${index}" aria-label="Etapa ${index+1}: ${step.label}"><p class="wizard-hint">${step.hint}</p>${index===2?'<dl class="hero-review-list" id="heroReviewList"></dl>':''}</section>`).join('')}</div>`;
  steps.forEach((step,index)=>step.items.filter(Boolean).forEach(node=>track.querySelector(`[data-wizard-slide="${index}"]`).append(node)));
  grid.remove();
  const controls=document.createElement('div');controls.className='hero-wizard-controls';controls.innerHTML=`<div class="wizard-progress" aria-label="Progresso do cadastro">${steps.map((step,index)=>`<button type="button" data-wizard-dot="${index}" aria-label="Etapa ${index+1}: ${step.label}"><span>${index+1}</span><small>${step.label}</small></button>`).join('')}</div><div class="wizard-actions"><button type="button" id="heroWizardCancel">Voltar à configuração</button><div><button type="button" id="heroWizardPrevious">Anterior</button><button type="button" id="heroWizardNext">Continuar</button></div></div>`;
  const remove=document.createElement('button');
  remove.type='button';remove.id='localDeleteHero';remove.hidden=true;
  remove.textContent='🗑 Excluir este campeão da conta';
  form.append(track,controls,status,save,remove);
  remove.addEventListener('click',deleteLocalHero);
  form.hidden=true;
  save.textContent='Confirmar e salvar neste PC';
  let current=0;
  const updateReview=()=>{
    const value=id=>form.querySelector(`#${id}`)?.value?.trim()||'A informar';
    const className=championClassOptions.find(option=>option.id===value('localHeroClass'))?.name||'A confirmar';
    const pairs=[['Campeão',`${value('localHeroName')} · ${value('localHeroStars')}★`],['Classe',className],['PI',value('localHeroPower')],['Rank e nível',`R${value('localHeroRank')} · ${value('localHeroLevel')}`],['Despertado',value('localHeroAwakened')],['Ascensão',value('localHeroStars')==='6'?value('localHeroAscended'):`${value('localHeroEligible')} · A${value('localHeroAscension')}`]];
    form.querySelector('#heroReviewList').innerHTML=pairs.map(([label,text])=>`<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(text)}</dd></div>`).join('');
  };
  const showStep=index=>{
    current=Math.max(0,Math.min(steps.length-1,index));
    track.querySelector('.hero-wizard-track').style.transform=`translateX(-${current*100/steps.length}%)`;
    track.querySelectorAll('.hero-wizard-slide').forEach((slide,i)=>{slide.setAttribute('aria-hidden',String(i!==current));slide.inert=i!==current;});
    controls.querySelectorAll('[data-wizard-dot]').forEach((dot,i)=>{dot.classList.toggle('active',i===current);dot.classList.toggle('complete',i<current);});
    controls.querySelector('#heroWizardPrevious').disabled=current===0;
    controls.querySelector('#heroWizardNext').hidden=current===steps.length-1;
    save.hidden=current!==steps.length-1;
    if(current===steps.length-1)updateReview();
  };
  form.addEventListener('input',updateReview);form.addEventListener('change',updateReview);
  controls.querySelector('#heroWizardPrevious').addEventListener('click',()=>showStep(current-1));
  controls.querySelector('#heroWizardNext').addEventListener('click',()=>{
    if(current===0&&!form.querySelector('#localHeroName').reportValidity())return;
    showStep(current+1);
  });
  controls.querySelectorAll('[data-wizard-dot]').forEach((dot,index)=>dot.addEventListener('click',()=>{if(index<=current)showStep(index);else if(index===current+1&&(current!==0||form.querySelector('#localHeroName').reportValidity()))showStep(index);}));
  controls.querySelector('#heroWizardCancel').addEventListener('click',()=>{dialog.classList.remove('hero-wizard-open');form.hidden=true;dialog.scrollTop=0;});
  dialog.querySelector('#localNewHero').addEventListener('click',()=>{
    form.reset();editingLocalHero=false;originalLocalHeroKey=null;setLocalClass('unknown');updateLocalRarity();
    portraitPreview.hidden=true;
    form.querySelector('#localFormTitle').textContent='Cadastrar campeão';form.querySelector('#localHeroName').disabled=false;form.querySelector('#localHeroStars').disabled=false;form.querySelector('#localDeleteHero').hidden=true;status.textContent='';
    form.hidden=false;dialog.classList.add('hero-wizard-open');showStep(0);form.querySelector('#localHeroName').focus();
  });
  showStep(0);
  return {showStep,form};
}

function openRosterSettings() {
  let dialog = document.querySelector('#rosterSettingsDialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'rosterSettingsDialog';
    document.body.append(dialog);
  }
  dialog.innerHTML = `<div class="settings-heading"><h2>Configuração do elenco</h2><button type="button" id="closeRosterSettings" aria-label="Fechar configuração">×</button></div><p><strong>${escapeHtml(activeAccount.name)}</strong> · ${localDatabaseReady ? 'Banco local SQLite' : 'Site público · GitHub Pages'}</p>${localDatabaseReady ? `<div class="settings-actions"><button type="button" id="localNewHero">Cadastrar campeão</button><button type="button" id="localImportButton">Importar JSON</button><a href="/api/export/account/${encodeURIComponent(activeAccount.id)}" download>Exportar JSON da conta</a><a href="/api/export" download>Backup completo JSON</a><button type="button" id="localPublish">Publicar no GitHub Pages</button><a href="/api/export/site" download>Exportar arquivos manualmente</a></div><p class="settings-help">Cadastre e edite neste PC. Publicar no GitHub Pages exporta o banco, faz commit, envia ao GitHub e acompanha a publicação da vitrine.</p><form id="progressionForm" class="progression-form"><h3>Título e progresso desta conta</h3><p class="settings-help">Os campos pertencem somente a ${escapeHtml(activeAccount.name)}. O título do recrutador e o título de progressão são separados.</p><div class="local-form-grid"><label>Título atual<input id="progressionTitle" list="progressionTitleOptions" maxlength="48" required><datalist id="progressionTitleOptions"><option>Conquistador</option><option>O Não-Colecionado</option><option>Cavaleiro</option><option>Destruidor de Tronos</option><option>Exemplar</option><option>Valente</option></datalist></label><label>Ícone atual<div class="progression-icon-picker"><img id="progressionEmblemPreview" src="assets/progression/custom.svg" alt="Prévia do emblema atual"><select id="progressionEmblem"><option value="conqueror">Conquistador · dourado</option><option value="collector">O Não-Colecionado · prateado</option><option value="knight">Cavaleiro · magenta</option><option value="thronebreaker">Destruidor de Tronos · azul</option><option value="exemplar">Exemplar · verde</option><option value="valiant">Valente · violeta</option><option value="custom">Personalizado</option></select></div></label><label>Próximo título<input id="progressionNextTitle" list="progressionTitleOptions" maxlength="48"></label><label>Ícone do próximo título<div class="progression-icon-picker"><img id="progressionNextEmblemPreview" src="assets/progression/custom.svg" alt="Prévia do emblema do próximo título"><select id="progressionNextEmblem"><option value="conqueror">Conquistador · dourado</option><option value="collector">O Não-Colecionado · prateado</option><option value="knight">Cavaleiro · magenta</option><option value="thronebreaker">Destruidor de Tronos · azul</option><option value="exemplar">Exemplar · verde</option><option value="valiant">Valente · violeta</option><option value="custom">Personalizado</option></select></div></label><label>Progresso para o próximo título (%)<input id="progressionProgress" type="number" min="0" max="100" step="1" placeholder="Não informado"></label><label>História atual<input id="progressionStory" maxlength="100" placeholder="Ex.: Missão 2, Capítulo 2, Ato 7"></label></div><label>Requisito do próximo título<textarea id="progressionRequirement" maxlength="240" rows="3"></textarea></label><p id="progressionStatus" role="status"></p><button type="submit" id="saveProgression">Salvar perfil desta conta</button></form><section class="publication-panel" aria-label="Publicação"><p id="localPublishStatus" role="status" aria-live="polite"></p><pre id="localPublishLog"></pre></section><input type="file" id="localImportFile" accept=".json,application/json" hidden><section id="localImportPreview" hidden></section><form id="localHeroForm"><h3 id="localFormTitle">Novo campeão</h3><label>Nome e variante<input id="localHeroName" list="localChampionNames" minlength="2" maxlength="80" required autocomplete="off" placeholder="Ex.: Homem-Formiga (Futuro)"></label><datalist id="localChampionNames">${localCatalog.map(hero => `<option value="${escapeHtml(hero.name)}"></option>`).join('')}</datalist><label>Raridade<select id="localHeroStars"><option value="7">7 estrelas</option><option value="6">6 estrelas</option></select></label><fieldset class="local-class-field"><legend>Classe</legend><div class="class-shortcuts">${championClassOptions.map(option => `<button type="button" class="class-${option.id}" data-local-class="${option.id}" aria-pressed="${option.id === 'unknown'}">${classSymbol(option.id,false)}<span>${option.name}</span></button>`).join('')}</div><input type="hidden" id="localHeroClass" value="unknown"></fieldset><div class="local-form-grid"><label>PI atual<input id="localHeroPower" type="number" min="1" max="9999999" step="1"></label><label>Rank atual<input id="localHeroRank" type="number" min="1" max="6" step="1"></label><label>Nível atual<input id="localHeroLevel" type="number" min="1" max="75" step="1"></label><label>Despertado?<select id="localHeroAwakened"><option value="unknown">A informar</option><option value="yes">Sim</option><option value="no">Não</option></select></label></div><label id="localAscendedField" hidden>Ascendido? (6★)<select id="localHeroAscended"><option value="unknown">A informar</option><option value="yes">Sim</option><option value="no">Não</option></select></label><div id="localAscension7Fields"><label>Ascensão+ liberada? (7★)<select id="localHeroEligible"><option value="unknown">A confirmar</option><option value="yes">Sim</option><option value="no">Não</option></select></label><label>Nível de Ascensão+<select id="localHeroAscension"><option value="">A informar</option>${[0,1,2,3,4,5,6].map(level=>`<option value="${level}">A${level}</option>`).join('')}</select></label></div><p class="settings-help">Despertar e ascensão são independentes. PI em branco preserva o valor existente. Na edição, rank em branco limpa o rank; confirme o nível após trocar o rank.</p><p id="localHeroStatus" role="status"></p><button type="submit" id="localSaveHero">Salvar neste PC</button></form>` : `<p>Abra <strong>iniciar-local.cmd</strong> na pasta do projeto para usar o banco neste PC.</p><div class="settings-actions"><button type="button" id="publicAddHero">Cadastrar pelo GitHub</button><button type="button" id="publicImportJson">Importar JSON pelo GitHub</button></div>`}`;
  dialog.querySelector('#closeRosterSettings').addEventListener('click',()=>dialog.close());
  if (!localDatabaseReady) {
    dialog.querySelector('#publicAddHero').addEventListener('click',()=>{dialog.close();openChampionForm();});
    dialog.querySelector('#publicImportJson').addEventListener('click',()=>{dialog.close();document.querySelector('#printImportFile').click();});
    showSettingsDialog(dialog); return;
  }
  editingLocalHero = false;
  const settingsCarousel=prepareSettingsCarousel(dialog);
  prepareHeroWizard(dialog);
  const progression = activeAccount.progression || {};
  for (const [id,value] of Object.entries({Title:progression.title || '',Emblem:progression.emblem || 'custom',NextTitle:progression.nextTitle || '',NextEmblem:progression.nextEmblem || 'custom',Progress:progression.nextProgress ?? '',Story:progression.storyProgress || '',Requirement:progression.requirement || ''})) dialog.querySelector(`#progression${id}`).value = value;
  dialog.querySelector('#progressionForm').addEventListener('submit', saveLocalProgression);
  const syncEmblemPreview=(selectId,previewId)=>{const id=dialog.querySelector(`#${selectId}`).value;dialog.querySelector(`#${previewId}`).src=`assets/progression/${['conqueror','collector','knight','thronebreaker','exemplar','valiant','custom'].includes(id)?id:'custom'}.svg`;};
  for (const [selectId,previewId] of [['progressionEmblem','progressionEmblemPreview'],['progressionNextEmblem','progressionNextEmblemPreview']]) {syncEmblemPreview(selectId,previewId);dialog.querySelector(`#${selectId}`).addEventListener('change',()=>syncEmblemPreview(selectId,previewId));}
  dialog.querySelector('#localPublish').addEventListener('click', startLocalPublish);
  clearPublicationPanel(dialog);
  restoreActivePublicationStatus();
  dialog.querySelectorAll('[data-local-class]').forEach(button=>button.addEventListener('click',()=>setLocalClass(button.dataset.localClass)));
  const updateCatalogPreview=()=>{
    const hero = localCatalog.find(hero=>normalize(hero.name)===normalize(dialog.querySelector('#localHeroName').value));
    if (hero) setLocalClass(hero.class_id);
    const preview=dialog.querySelector('#localCatalogPreview');
    preview.replaceChildren();preview.hidden=!hero?.portrait;
    if(hero?.portrait){
      const image=document.createElement('img');image.src=hero.portrait;image.alt=`Retrato de ${hero.name}`;
      const caption=document.createElement('span');caption.textContent=`${hero.name} · imagem disponível no catálogo local`;
      preview.append(image,caption);
    }
  };
  dialog.querySelector('#localHeroName').addEventListener('change',updateCatalogPreview);
  dialog.querySelector('#localHeroName').addEventListener('input',updateCatalogPreview);
  dialog.querySelector('#localHeroStars').addEventListener('change',updateLocalRarity);
  dialog.querySelector('#localHeroRank').addEventListener('input',()=>{dialog.querySelector('#localHeroLevel').value='';});
  dialog.querySelector('#localHeroForm').addEventListener('submit',saveLocalHero);
  dialog.querySelector('#localImportButton').addEventListener('click',()=>dialog.querySelector('#localImportFile').click());
  dialog.querySelector('#localImportFile').addEventListener('change',previewLocalImport);
  dialog.querySelector('#localImportFile').addEventListener('change',()=>settingsCarousel.show(2));
  showSettingsDialog(dialog);
}
async function saveLocalProgression(event) {
  event.preventDefault();
  const get = id => document.querySelector(`#progression${id}`).value;
  const payload = {title:get('Title').trim(),emblem:get('Emblem'),nextTitle:get('NextTitle').trim(),nextEmblem:get('NextEmblem'),nextProgress:get('Progress')===''?null:Number(get('Progress')),storyProgress:get('Story').trim(),requirement:get('Requirement').trim()};
  const button=document.querySelector('#saveProgression'),status=document.querySelector('#progressionStatus'),accountId=activeAccount.id;
  button.disabled=true;
  try {
    await localRequest(`/api/accounts/${accountId}/progression`,{method:'PUT',body:JSON.stringify(payload)});
    const account=accounts.find(item=>item.id===accountId);
    account.progression=payload;
    renderNav();renderProfile();
    status.textContent=`Progressão de ${account.name} salva neste PC.`;
  } catch(error) {status.textContent=error.message;}
  finally {button.disabled=false;}
}
function setLocalClass(id) {
  document.querySelector('#localHeroClass').value = id;
  document.querySelectorAll('[data-local-class]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.localClass===id)));
}
function updateLocalRarity() {
  const six = document.querySelector('#localHeroStars').value === '6';
  document.querySelector('#localAscendedField').hidden = !six;
  document.querySelector('#localAscension7Fields').hidden = six;
  document.querySelector('#localHeroRank').max = six ? 5 : 6;
}
function openLocalHeroForm(hero) {
  openRosterSettings();
  editingLocalHero = true;
  originalLocalHeroKey = {name:hero.name,stars:hero.stars};
  const dialog=document.querySelector('#rosterSettingsDialog'),form=dialog.querySelector('#localHeroForm');
  const saved = rankFor(hero) || {};
  form.querySelector('#localFormTitle').textContent = `Editar ${hero.name} ${hero.stars}★`;
  for (const [id,value] of Object.entries({Name:hero.name,Stars:hero.stars,Power:powerFor(hero) ?? '',Rank:currentRank(hero) ?? '',Level:currentLevel(hero) ?? '',Awakened:saved.awakened || 'unknown',Ascended:saved.ascended || hero.observedAscension?.value || 'unknown',Eligible:saved.ascensionEligible || 'unknown',Ascension:saved.ascensionLevel ?? ''})) form.querySelector(`#localHero${id}`).value = value;
  form.querySelector('#localHeroName').disabled = false;
  form.querySelector('#localHeroStars').disabled = true;
  form.querySelector('#localDeleteHero').hidden = false;
  setLocalClass(classFor(hero)); updateLocalRarity();
  form.hidden=false;dialog.classList.add('hero-wizard-open');
}
async function deleteLocalHero() {
  if (!editingLocalHero || !originalLocalHeroKey || !localDatabaseReady) return;
  const {name,stars}=originalLocalHeroKey,accountId=activeAccount.id,accountName=activeAccount.name;
  const message=`Excluir ${name} ${stars}★ da conta ${accountName}?\n\nO campeão e todos os dados de evolução desta conta e raridade serão removidos do banco local. Alterações ainda não salvas neste formulário serão descartadas.`;
  if (!window.confirm(message)) return;
  const button=document.querySelector('#localDeleteHero'),save=document.querySelector('#localSaveHero'),status=document.querySelector('#localHeroStatus');
  button.disabled=true;save.disabled=true;status.textContent='Excluindo do banco local…';
  try {
    if (activeAccount.id!==accountId) throw Error('A conta mudou. Abra o campeão novamente.');
    await localRequest(`/api/accounts/${encodeURIComponent(accountId)}/heroes/${encodeURIComponent(name)}/${stars}`,{method:'DELETE'});
    const imageKey=`${accountId}|${name}|${stars}`;
    if(selectedImages.has(imageKey)){URL.revokeObjectURL(selectedImages.get(imageKey));selectedImages.delete(imageKey);}
    await loadRanks();
    editingLocalHero=false;originalLocalHeroKey=null;
    const dialog=document.querySelector('#rosterSettingsDialog');
    dialog.classList.remove('hero-wizard-open');dialog.querySelector('#localHeroForm').hidden=true;dialog.scrollTop=0;
    const publication=await localRequest('/api/publish');
    if(publication.state==='running') await updatePublicationStatus();
    else if(window.confirm(`${name} ${stars}★ foi excluído da conta ${accountName} neste PC. Deseja publicar agora no GitHub Pages?`)) await startLocalPublish();
  } catch(error) {status.textContent=error.message;}
  finally {button.disabled=false;save.disabled=false;}
}
async function saveLocalHero(event) {
  event.preventDefault();
  const form=event.currentTarget;
  const get = id=>document.querySelector(`#localHero${id}`).value;
  const number = id=>get(id)==='' ? null : Number(get(id));
  const stars = number('Stars');
  const hero = {name:get('Name').trim(),stars,classId:get('Class'),power:number('Power'),rank:number('Rank'),level:number('Level'),awakened:get('Awakened')};
  if (stars===6) hero.ascended=get('Ascended');
  else {hero.ascensionEligible=get('Eligible');hero.ascensionLevel=number('Ascension');}
  const button = document.querySelector('#localSaveHero'),status=document.querySelector('#localHeroStatus');
  button.disabled=true;
  try {
    const endpoint=editingLocalHero && originalLocalHeroKey
      ? `/api/accounts/${encodeURIComponent(activeAccount.id)}/heroes/${encodeURIComponent(originalLocalHeroKey.name)}/${originalLocalHeroKey.stars}`
      : `/api/accounts/${encodeURIComponent(activeAccount.id)}/heroes`;
    await localRequest(endpoint,{method:editingLocalHero?'PUT':'POST',body:JSON.stringify(hero)});
    await loadRanks();
    status.textContent=`${hero.name} ${stars}★ salvo no banco local.`;
    editingLocalHero=true;originalLocalHeroKey={name:hero.name,stars};document.querySelector('#localHeroName').disabled=false;document.querySelector('#localHeroStars').disabled=true;
    localCatalog=(await localRequest('/api/catalog')).champions;
    const dialog=document.querySelector('#rosterSettingsDialog');
    dialog.classList.remove('hero-wizard-open');form.hidden=true;dialog.scrollTop=0;
    const publication=await localRequest('/api/publish');
    if(publication.state==='running') {
      await updatePublicationStatus();
    } else if(window.confirm(`${hero.name} ${stars}★ foi salvo neste PC. Deseja publicar agora no GitHub Pages?`)) await startLocalPublish();
  } catch(error) {status.textContent=error.message;}
  finally {button.disabled=false;}
}
async function previewLocalImport(event) {
  const file=event.target.files?.[0];if(!file)return;
  const preview=document.querySelector('#localImportPreview');preview.hidden=false;
  localImportPayload=null;
  try {
    if(file.size>2*1024*1024)throw Error('O JSON deve ter até 2 MB.');
    const data=JSON.parse(await file.text());
    // Parser metadata belongs to the review, never to champion evolution.
    const allowed=['name','stars','classId','power','rank','level','awakened','ascended','ascensionLevel','ascensionEligible','portraitVariant'];
    if(data.schemaVersion!==1 || data.reviewed!==true || !Array.isArray(data.heroes) || data.updates!==undefined&&!Array.isArray(data.updates))throw Error('Use o JSON revisado do leitor ou o modelo documentado em BANCO-LOCAL.md.');
    const allowedFields=heroes=>heroes.map(hero=>Object.fromEntries(allowed.filter(key=>Object.hasOwn(hero,key)).map(key=>[key,hero[key]])));
    localImportPayload={schemaVersion:1,reviewed:true,accountId:data.accountId,heroes:allowedFields(data.heroes),updates:allowedFields(data.updates||[])};
    const result=await localRequest(`/api/accounts/${activeAccount.id}/import/preview`,{method:'POST',body:JSON.stringify(localImportPayload)});
    preview.innerHTML=`<h3>Revisar importação · ${escapeHtml(activeAccount.name)}</h3><p>${result.additions.length} novos · ${result.updates.length} atualizações revisadas · ${result.existing.length+result.unchangedUpdates.length} já iguais ou preservados.</p><ul>${result.additions.map(hero=>`<li>Novo: ${escapeHtml(hero.name)} · ${hero.stars}★</li>`).join('')}${result.updates.map(hero=>`<li>Atualizar: ${escapeHtml(hero.name)} · ${hero.stars}★</li>`).join('')}</ul><button type="button" id="confirmLocalImport" ${result.additions.length||result.updates.length?'':'disabled'}>Confirmar importação neste PC</button><p id="localImportStatus" role="status"></p>`;
    const accountId=activeAccount.id,payload=localImportPayload;
    document.querySelector('#confirmLocalImport').addEventListener('click',async event=>{
      const status=document.querySelector('#localImportStatus');event.target.disabled=true;
      try {
        if(activeAccount.id!==accountId)throw Error('A conta mudou. Selecione o JSON novamente.');
        const result=await localRequest(`/api/accounts/${accountId}/import`,{method:'POST',body:JSON.stringify(payload)});
        await loadRanks();status.textContent=`${result.saved} campeões novos; ${result.updated||0} atualizados; ${result.skipped} existentes preservados.`;
      }catch(error){status.textContent=error.message;event.target.disabled=false;}
    });
  }catch(error){localImportPayload=null;preview.textContent=error.message;}
  event.target.value='';
}
detectLocalDatabase();

let publicationTimer;
function renderPublicationLog(log, messages) {
  const siteUrlPattern = /(https:\/\/fernandors99\.github\.io\/MCOC-Rosters\/?)/g;
  log.replaceChildren();
  messages.forEach((message, index) => {
    if (index) log.append(document.createTextNode('\n'));
    let cursor = 0;
    for (const match of message.matchAll(siteUrlPattern)) {
      log.append(document.createTextNode(message.slice(cursor, match.index)));
      const link = document.createElement('a');
      link.href = 'https://fernandors99.github.io/MCOC-Rosters/';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = match[0];
      link.setAttribute('aria-label', 'Abrir o site publicado no GitHub Pages');
      log.append(link);
      cursor = match.index + match[0].length;
    }
    log.append(document.createTextNode(message.slice(cursor)));
  });
}
async function updatePublicationStatus() {
  try {
    const job=await localRequest('/api/publish');
    const status=document.querySelector('#localPublishStatus'),log=document.querySelector('#localPublishLog'),button=document.querySelector('#localPublish');
    if(!status||!document.querySelector('#rosterSettingsDialog')?.open)return;
    status.closest('.publication-panel').hidden=false;
    status.textContent=({idle:'Pronto para publicar.',running:job.queued?'Publicando; novas alterações estão na fila. Pode continuar editando.':'Publicando; pode continuar editando.',success:'Publicado no GitHub Pages.',error:'Publicação interrompida. Confira a mensagem abaixo.'})[job.state];
    renderPublicationLog(log,job.messages);button.disabled=false;
    clearTimeout(publicationTimer);
    if(job.state==='running')publicationTimer=setTimeout(updatePublicationStatus,2000);
    else if(job.state==='success') await loadRanks();
  }catch(error){const status=document.querySelector('#localPublishStatus');if(status)status.textContent=error.message;}
}
async function restoreActivePublicationStatus() {
  try {
    const job=await localRequest('/api/publish');
    if(job.state==='running'&&document.querySelector('#rosterSettingsDialog')?.open)await updatePublicationStatus();
  }catch(error){
    const dialog=document.querySelector('#rosterSettingsDialog');
    if(dialog?.open){const status=dialog.querySelector('#localPublishStatus');status.textContent=error.message;status.closest('.publication-panel').hidden=false;}
  }
}
async function startLocalPublish() {
  const button=document.querySelector('#localPublish');button.disabled=true;
  const panel=button.closest('.settings-carousel-slide').querySelector('.publication-panel');
  panel.hidden=false;
  try {await localRequest('/api/publish',{method:'POST'});await updatePublicationStatus();}
  catch(error){document.querySelector('#localPublishStatus').textContent=error.message;button.disabled=false;}
}
