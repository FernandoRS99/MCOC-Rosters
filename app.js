const app = document.querySelector('#app');
const accountNav = document.querySelector('#accountNav');
const folderInput = document.querySelector('#folderInput');
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const selectedImages = new Map();
let query = '';
let filter = 'all';
let sortOrder = 'desc';
const classFilters = new Set();
let activeAccount;
const rosterFilterStoragePrefix = 'slim-rosters-filters-v1:';
const lastAccountStorageKey = 'slim-rosters-last-account-v1';

function lastSelectedAccountId() {
  try { return localStorage.getItem(lastAccountStorageKey); }
  catch (_) { return null; }
}

function savedRosterFilters(accountId) {
  try {
    const saved = JSON.parse(localStorage.getItem(rosterFilterStoragePrefix + accountId));
    const allowedClasses = new Set(championClassOptions.map(option => option.id));
    return {
      query: typeof saved?.query === 'string' ? saved.query.slice(0, 120) : '',
      filter: ['all', '6', '7', 'unknown'].includes(saved?.filter) ? saved.filter : 'all',
      sortOrder: ['asc', 'desc'].includes(saved?.sortOrder) ? saved.sortOrder : 'desc',
      classes: Array.isArray(saved?.classes) ? saved.classes.filter(id => allowedClasses.has(id)) : []
    };
  } catch (_) {
    return {query:'', filter:'all', sortOrder:'desc', classes:[]};
  }
}
function saveRosterFilters() {
  if (!activeAccount) return;
  try {
    localStorage.setItem(rosterFilterStoragePrefix + activeAccount.id,
      JSON.stringify({query, filter, sortOrder, classes:[...classFilters]}));
  } catch (_) { /* Browsers with disabled storage retain filters until this tab closes. */ }
}

function heroKey(hero) { return `${activeAccount.id}|${hero.name}|${hero.stars ?? 'unknown'}`; }
function imageFor(hero) { return selectedImages.get(heroKey(hero)) || hero.portrait || portraits[hero.name] || ''; }
function selectAccount() {
  const id = location.hash.slice(1);
  activeAccount = accounts.find(a => a.id === id) ||
    accounts.find(a => a.id === lastSelectedAccountId()) ||
    accounts.find(a => a.id === 'slimcrazy99') || accounts[0];
  try { localStorage.setItem(lastAccountStorageKey, activeAccount.id); } catch (_) {}
  document.querySelector('#headerAccount').textContent = activeAccount.name;
  const saved = savedRosterFilters(activeAccount.id);
  query = saved.query; filter = saved.filter; sortOrder = saved.sortOrder;
  classFilters.clear(); saved.classes.forEach(id => classFilters.add(id));
  renderNav(); renderProfile(); renderTop5(); renderRoster();
}
function profileAvatar(account, size) {
  const leader = profileLeaders(account)[0];
  const src = leader && (selectedImages.get(`${account.id}|${leader.name}|${leader.stars ?? 'unknown'}`) || leader.portrait || portraits[leader.name]);
  if (src) {
    const power = powerFor(leader, account.id);
    const label = `Destaque de ${account.name}: ${leader.name} ${leader.stars}★ · ${power ? 'PI '+power.toLocaleString('pt-BR') : 'PI a informar'}`;
    return `<span class="summoner-avatar summoner-avatar-leader" style="width:${size}px;height:${size}px" title="${escapeHtml(label)}"><img src="${escapeHtml(src)}" alt="${escapeHtml(label)}"></span>`;
  }
  const profile = account.profile;
  if (!profile?.image || !profile.avatar) return `<span class="avatar-initial">${escapeHtml(account.name[0])}</span>`;
  const a = profile.avatar, scale = size / a.size;
  return `<span class="summoner-avatar" role="img" aria-label="Avatar de ${escapeHtml(account.name)}" style="width:${size}px;height:${size}px;background-image:url('${profile.image}');background-size:${a.width*scale}px ${a.height*scale}px;background-position:${-a.x*scale}px ${-a.y*scale}px"></span>`;
}
function progressionCard(progression) {
  if (!progression?.title) return '';
  const allowed = new Set(['conqueror','collector','knight','thronebreaker','exemplar','valiant','custom']);
  const seal = (id,label) => { const safe=allowed.has(id)?id:'custom'; return `<span class="progression-emblem emblem-${safe}" role="img" aria-label="Emblema ${escapeHtml(label)}"><img src="assets/progression/${safe}.svg" alt="" aria-hidden="true"></span>`; };
  const progress = Number.isInteger(progression.nextProgress) ? `<span>${progression.nextProgress}% concluída</span>` : '';
  return `<section class="progression-card" aria-label="Progressão da conta"><div class="progression-current">${seal(progression.emblem,progression.title)}<div><small>TÍTULO DE PROGRESSÃO</small><h3>${escapeHtml(progression.title)}</h3></div></div>${progression.nextTitle ? `<div class="progression-next">${seal(progression.nextEmblem,progression.nextTitle)}<div><small>PRÓXIMO TÍTULO · ${escapeHtml(progression.nextTitle)}</small>${progress}<p>${escapeHtml(progression.requirement || 'Requisito ainda não informado.')}</p></div></div>` : ''}${progression.storyProgress ? `<p class="story-progress">História atual: ${escapeHtml(progression.storyProgress)}</p>` : ''}</section>`;
}
function renderProfile() {
  const account = activeAccount, p = account.profile;
  const container = document.querySelector('#accountProfile');
  if (!p) {container.innerHTML = ''; return;}
  container.innerHTML = `<div class="summoner-summary">${profileAvatar(account, 80)}<div><div class="eyebrow">PERFIL DO RECRUTADOR</div><h2>${escapeHtml(account.name)}</h2><p class="summoner-title">${escapeHtml(p.title || 'Título não informado no print')}</p></div><span class="summoner-level">Nível ${p.level}</span></div>${progressionCard(account.progression)}<dl class="profile-facts"><div><dt>Aliança</dt><dd>[${escapeHtml(p.allianceTag)}] ${escapeHtml(p.allianceName)}</dd></div><div><dt>Cargo na aliança</dt><dd>${escapeHtml(p.role)}</dd></div><div><dt>Avaliação da aliança</dt><dd>${p.allianceRating.toLocaleString('pt-BR')}</dd></div></dl><section class="profile-leaders"><h3>Maiores PIs registrados</h3><div class="profile-leader-grid">${profileLeaders().map((hero,index)=>`<article>${championPortrait(hero)}<div><strong>${index+1}. ${escapeHtml(hero.name)} ${hero.stars}★</strong><p>${powerFor(hero) ? 'PI '+powerFor(hero).toLocaleString('pt-BR') : 'Destaque informado por você · PI a informar'}</p><p>${rankLabel(hero)}</p>${editRankButton(hero)}</div></article>`).join('')}</div></section><details class="account-ascension-list"><summary>Ascensão+ dos 7★ desta conta</summary><p>Campeões com capacidade de ascender confirmada por você ou nas fontes consultadas:</p><ul>${account.heroes.filter(hero=>hero.stars===7 && eligibilityFor(hero)==='yes').map(hero=>`<li>${escapeHtml(hero.name)}${rankFor(hero)?.ascensionEligible === 'yes' ? ' — informado por você' : ascensionAvailability[hero.name] ? ` — <a href="${ascensionAvailability[hero.name].source}" target="_blank" rel="noopener">fonte da liberação</a>` : ' — nível de ascensão informado por você'}</li>`).join('') || '<li>Nenhuma confirmação registrada nesta pesquisa.</li>'}</ul><p>Sem Ascensão+ marcada ou com liberação a confirmar: ${account.heroes.filter(hero=>hero.stars===7 && eligibilityFor(hero)!=='yes').map(hero=>escapeHtml(hero.name)).join(', ') || 'nenhum'}. A lista é datada e pode mudar com novos eventos.</p></details><details class="profile-capture"><summary>Ver print histórico do perfil</summary><a href="${p.image}" target="_blank" rel="noopener"><img src="${p.image}" alt="Perfil de ${escapeHtml(account.name)} enviado pelo usuário" loading="lazy"></a></details>`;
  bindRankButtons(container);
}
function renderNav() {
  accountNav.innerHTML = accounts.map(a => `<a href="#${a.id}" class="account-tab ${a.id === activeAccount.id ? 'active' : ''}" ${a.id === activeAccount.id ? 'aria-current="page"' : ''}><span class="tab-mark">${profileAvatar(a, 40)}</span><span>${escapeHtml(a.name)}</span><small>Nível ${a.profile?.level ?? '?'} · ${a.heroes.length ? a.heroes.length+' registros' : 'Elenco pendente'}</small></a>`).join('');
}
function sortedRosterHeroes(heroes, direction = sortOrder) {
  return heroes.map((hero, index) => ({hero, index, power: powerFor(hero)})).sort((a, b) => {
    if (a.power == null) return b.power == null ? a.index - b.index : 1;
    if (b.power == null) return -1;
    return (direction === 'asc' ? a.power - b.power : b.power - a.power) || a.index - b.index;
  }).map(item => item.hero);
}
function renderCards() {
  const expanded = new Set(Array.from(document.querySelectorAll('.hero-details[open]'), detail => detail.dataset.key));
  const visible = sortedRosterHeroes(activeAccount.heroes.filter(h => matchesRosterFilters(h, query, filter, classFilters)));
  updateClassCounts();
  document.querySelector('#resultCount').textContent = `${visible.length} de ${activeAccount.heroes.length} registros`;
  document.querySelector('#heroGrid').innerHTML = visible.map(h => {
    const src = imageFor(h);
    const status = h.verification === 'local' ? 'Cadastro no banco local' : h.verification === 'owner' ? 'Cadastro confirmado no GitHub' : h.verification === 'screenshot' ? 'Lido no print' : h.stars === 6 ? 'Lista preliminar' : 'Registro do histórico';
    const power = powerFor(h);
    const saved = rankFor(h);
    const savedSource = typeof localDatabaseReady !== 'undefined' && localDatabaseReady ? 'Dados do banco local' : 'Edição confirmada no GitHub';
    const rankSource = saved ? savedSource : h.observedRank ? 'Observado no print do perfil' : 'Ainda não informado';
    const powerSource = saved?.power != null ? savedSource : h.observedPower ? 'Observado no print do perfil' : power ? status : 'Ainda não informado';
    return `<article class="hero-card rarity-${h.stars || 'unknown'}"><div class="portrait ${src ? 'has-image' : ''}">${championPortrait(h, true)}${visualBadges(h)}<span class="star-tag">${h.stars ? h.stars+'★' : '★?'}</span></div><div class="hero-info"><div class="hero-heading"><h2>${escapeHtml(h.name)}</h2>${classSymbol(classFor(h))}</div><p class="power ${power ? '' : 'power-pending'}"><span>PI</span> <strong>${power ? power.toLocaleString('pt-BR') : 'A informar'}</strong></p><div class="hero-stats"><p class="saved-rank">${rankLabel(h)}</p><p class="level-status">${levelLabel(h)}</p></div><p class="evolution-status">${evolutionLabel(h)}</p><p class="next-action">${nextAction(h)}</p><div class="hero-actions">${editRankButton(h)}<details class="hero-details" data-key="${escapeHtml(heroKey(h))}"${expanded.has(heroKey(h)) ? ' open' : ''}><summary aria-label="Mais detalhes de ${escapeHtml(h.name)} ${h.stars || ''} estrelas">Mais detalhes</summary><div class="hero-detail-content"><p class="record-status">Elenco: ${status}</p><p>PI: ${powerSource}</p><p>Rank: ${rankSource}</p>${eligibilityLabel(h) ? `<p class="eligibility-status">${eligibilityLabel(h)}</p>` : ''}${h.imageNote ? `<p>${escapeHtml(h.imageNote)}</p>` : ''}${h.note ? `<p>${escapeHtml(h.note)}</p>` : ''}${location.hostname.endsWith('github.io') ? '' : `<label class="upload-one">Escolher imagem<input type="file" accept="image/*" data-key="${escapeHtml(heroKey(h))}" aria-label="Imagem de ${escapeHtml(h.name)} ${h.stars || ''} estrelas"></label>`}</div></details></div></div></article>`;
  }).join('') || '<p class="empty">Nenhum campeão encontrado com esse filtro.</p>';
  document.querySelectorAll('#heroGrid .hero-card').forEach((card, index) => {
    const hero = visible[index];
    const guide = championGuides[hero.name];
    if (!guide) return;
    const awakening = guide.awakening && rankFor(hero)?.awakened === 'yes' ? `<p>${escapeHtml(guide.awakening)}</p>` : '';
    card.querySelector('.hero-detail-content').insertAdjacentHTML('beforeend', `<div class="hero-rotation"><strong>Rotação resumida</strong><p>${escapeHtml(guide.rotation)}</p>${awakening}<a href="${escapeHtml(guide.source)}" target="_blank" rel="noopener noreferrer">Guia do campeão ↗</a></div>`);
  });
  bindRankButtons(document.querySelector('#heroGrid'));
  document.querySelectorAll('.upload-one input').forEach(input => input.addEventListener('change', event => {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const key = event.target.dataset.key;
    if (selectedImages.has(key)) URL.revokeObjectURL(selectedImages.get(key));
    selectedImages.set(key, URL.createObjectURL(file));
    renderCards();
  }));
}
function classFilterMarkup() {
  return `<section class="roster-filters" aria-label="Filtros de classe"><div class="filter-heading"><span>Classes</span><small>Combine classes, estrelas e busca</small><button type="button" id="resetRosterFilters">Limpar filtros</button></div><div class="class-shortcuts" role="group" aria-label="Selecionar classes"><button type="button" data-class="all" aria-pressed="${!classFilters.size}">Todas as classes</button>${championClassOptions.filter(option => option.id !== 'unknown' || activeAccount.heroes.some(hero => classFor(hero) === 'unknown')).map(option => `<button type="button" class="class-${option.id}" data-class="${option.id}" aria-pressed="${classFilters.has(option.id)}">${classSymbol(option.id, false)}<span>${option.name}</span><small>${classCount(option.id)}</small></button>`).join('')}</div></section>`;
}
function classCount(id) {
  return activeAccount.heroes.filter(hero => classFor(hero) === id && matchesRosterFilters(hero, query, filter, new Set())).length;
}
function updateClassCounts() {
  document.querySelectorAll('[data-class]').forEach(button => {
    const count = button.querySelector('small');
    if (count) count.textContent = classCount(button.dataset.class);
  });
}
function bindClassFilters() {
  document.querySelectorAll('[data-class]').forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.class;
    if (id === 'all') classFilters.clear();
    else if (classFilters.has(id)) classFilters.delete(id);
    else classFilters.add(id);
    saveRosterFilters();
    document.querySelectorAll('[data-class]').forEach(item => item.setAttribute('aria-pressed', item.dataset.class === 'all' ? String(!classFilters.size) : String(classFilters.has(item.dataset.class))));
    renderCards();
  }));
  document.querySelector('#resetRosterFilters').addEventListener('click', () => {
    query = ''; filter = 'all'; sortOrder = 'desc'; classFilters.clear();
    saveRosterFilters();
    renderRoster();
    document.querySelector('#searchRoster').focus();
  });
}
function renderRoster() {
  const readOnly = location.hostname.endsWith('github.io');
  const seven = activeAccount.heroes.filter(h => h.stars === 7).length;
  const six = activeAccount.heroes.filter(h => h.stars === 6).length;
  app.innerHTML = `<section class="profile-head"><div><div class="eyebrow">CONTA SELECIONADA</div><h1>${escapeHtml(activeAccount.name)}</h1><p>${escapeHtml(activeAccount.status)}</p></div><div class="count-badge"><strong>${activeAccount.heroes.length}</strong><span>registros</span></div></section><p class="rarity-summary">${seven} campeões 7★ · ${six} campeões 6★ · ${activeAccount.heroes.length-seven-six} com raridade a confirmar</p><p class="source-note">${escapeHtml(activeAccount.sourceNote || 'Dados recuperados da conversa. A lista de 6★ aguarda sua revisão; os prints originais não foram reavaliados. Nomes sem variante confirmada ficam sem retrato automático.')}</p>${activeAccount.progressNote ? `<p class="source-note">${escapeHtml(activeAccount.progressNote)}</p>` : ''}<section class="tools"><label class="searchbox"><span aria-hidden="true">⌕</span><input id="searchRoster" type="search" placeholder="Buscar campeão" aria-label="Buscar campeão"></label><label class="selectbox"><span>Raridade</span><select id="rarityRoster"><option value="all">Todas</option><option value="7">7 estrelas</option><option value="6">6 estrelas</option><option value="unknown">A confirmar</option></select></label>${readOnly ? '' : `<button type="button" id="rosterSettings" class="settings-gear" aria-label="Configurar elenco" title="Configurar elenco">⚙</button><button type="button" id="addChampion">Adicionar campeão</button><button type="button" id="importPrints">Importar leitura de prints</button>${pendingAdditions(7).length ? `<button type="button" id="reviewChampions">Revisar ${pendingAdditions(7).length} novos 7★</button>` : ''}${pendingAdditions(6).length ? `<button type="button" id="reviewSixChampions">Revisar ${pendingAdditions(6).length} novos 6★</button>` : ''}<button class="image-folder" id="pickFolder">Carregar outras imagens</button>`}</section>${classFilterMarkup()}${readOnly ? '' : '<p class="image-note">Imagens escolhidas manualmente valem apenas nesta sessão.</p>'}<p id="resultCount" role="status" aria-live="polite"></p><section id="heroGrid" class="hero-grid"></section>`;
  document.querySelector('.tools .selectbox').insertAdjacentHTML('afterend', '<label class="selectbox sortbox"><span>Ordenar por PI</span><select id="sortRoster" aria-label="Ordenar por PI"><option value="desc">Maior primeiro</option><option value="asc">Menor primeiro</option></select></label>');
  document.querySelector('#searchRoster').value = query;
  document.querySelector('#rarityRoster').value = filter;
  document.querySelector('#sortRoster').value = sortOrder;
  bindClassFilters();
  document.querySelector('#searchRoster').addEventListener('input', event => { query = event.target.value; saveRosterFilters(); renderCards(); });
  document.querySelector('#rarityRoster').addEventListener('change', event => { filter = event.target.value; saveRosterFilters(); renderCards(); });
  document.querySelector('#sortRoster').addEventListener('change', event => { sortOrder = event.target.value; saveRosterFilters(); renderCards(); });
  document.querySelector('#rosterSettings')?.addEventListener('click', () => openRosterSettings());
  document.querySelector('#addChampion')?.addEventListener('click', () => typeof localDatabaseReady !== 'undefined' && localDatabaseReady ? openRosterSettings() : openChampionForm());
  document.querySelector('#importPrints')?.addEventListener('click', () => { if (typeof localDatabaseReady !== 'undefined' && localDatabaseReady) { openRosterSettings(); document.querySelector('#localImportFile').click(); } else document.querySelector('#printImportFile').click(); });
  document.querySelector('#reviewChampions')?.addEventListener('click', () => openChampionForm(7));
  document.querySelector('#reviewSixChampions')?.addEventListener('click', () => openChampionForm(6));
  document.querySelector('#pickFolder')?.addEventListener('click', () => folderInput.click());
  renderCards();
}
folderInput.addEventListener('change', event => {
  const files = Array.from(event.target.files || []).filter(f => f.type.startsWith('image/'));
  // Only match exact normalized names; substring matching confused champion variants.
  for (const account of accounts) for (const hero of account.heroes) {
    const file = files.find(f => normalize(f.name.replace(/\.[^.]+$/, '')) === normalize(hero.name));
    if (!file) continue;
    const key = `${account.id}|${hero.name}|${hero.stars ?? 'unknown'}`;
    if (selectedImages.has(key)) URL.revokeObjectURL(selectedImages.get(key));
    selectedImages.set(key, URL.createObjectURL(file));
  }
  renderCards();
});
window.addEventListener('hashchange', selectAccount);
selectAccount();
loadTopTierCatalog();

document.querySelector('#syncRanks').addEventListener('click', loadRanks);
startRankSync();
