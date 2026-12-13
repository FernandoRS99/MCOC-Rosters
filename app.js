const app = document.querySelector('#app');
const accountNav = document.querySelector('#accountNav');
const folderInput = document.querySelector('#folderInput');
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const selectedImages = new Map();
let query = '';
let filter = 'all';
let activeAccount;

function heroKey(hero) { return `${activeAccount.id}|${hero.name}|${hero.stars ?? 'unknown'}`; }
function imageFor(hero) { return selectedImages.get(heroKey(hero)) || hero.portrait || portraits[hero.name] || ''; }
function selectAccount() {
  const id = location.hash.slice(1);
  activeAccount = accounts.find(a => a.id === id) || accounts[0];
  query = ''; filter = 'all';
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
function renderProfile() {
  const account = activeAccount, p = account.profile;
  const container = document.querySelector('#accountProfile');
  if (!p) {container.innerHTML = ''; return;}
  container.innerHTML = `<div class="summoner-summary">${profileAvatar(account, 80)}<div><div class="eyebrow">PERFIL DO RECRUTADOR</div><h2>${escapeHtml(account.name)}</h2><p class="profile-avatar-note">Avatar acompanha o destaque por PI registrado.</p><p class="summoner-title">${escapeHtml(p.title || 'Título não informado no print')}</p></div><span class="summoner-level">Nível ${p.level}</span></div><dl class="profile-facts"><div><dt>Aliança</dt><dd>[${escapeHtml(p.allianceTag)}] ${escapeHtml(p.allianceName)}</dd></div><div><dt>Cargo na aliança</dt><dd>${escapeHtml(p.role)}</dd></div><div><dt>Avaliação da aliança</dt><dd>${p.allianceRating.toLocaleString('pt-BR')}</dd></div></dl><section class="profile-leaders"><h3>Maiores PIs registrados</h3><p>A ordem acompanha os PIs que você informa. O site não consulta o jogo automaticamente.</p><div class="profile-leader-grid">${profileLeaders().map((hero,index)=>`<article>${championPortrait(hero)}<div><strong>${index+1}. ${escapeHtml(hero.name)} ${hero.stars}★</strong><p>${powerFor(hero) ? 'PI '+powerFor(hero).toLocaleString('pt-BR') : 'Destaque informado por você · PI a informar'}</p><p>${rankLabel(hero)}</p>${editRankButton(hero)}</div></article>`).join('')}</div></section><details class="account-ascension-list"><summary>Ascensão+ dos 7★ desta conta</summary><p>Liberação confirmada nas fontes consultadas; não significa que esta cópia já esteja ascendida:</p><ul>${account.heroes.filter(hero=>hero.stars===7 && eligibilityFor(hero)==='yes').map(hero=>`<li>${escapeHtml(hero.name)}${ascensionAvailability[hero.name] ? ` — <a href="${ascensionAvailability[hero.name].source}" target="_blank" rel="noopener">fonte da liberação</a>` : ' — nível de ascensão informado por você'}</li>`).join('') || '<li>Nenhuma confirmação registrada nesta pesquisa.</li>'}</ul><p>Liberação ainda não confirmada nesta pesquisa: ${account.heroes.filter(hero=>hero.stars===7 && eligibilityFor(hero)!=='yes').map(hero=>escapeHtml(hero.name)).join(', ') || 'nenhum'}. A lista é datada e pode mudar com novos eventos.</p></details><details class="profile-capture"><summary>Ver print do perfil enviado</summary><a href="${p.image}" target="_blank" rel="noopener"><img src="${p.image}" alt="Perfil de ${escapeHtml(account.name)} enviado pelo usuário" loading="lazy"></a><p>Dados do print enviado. Esta captura é histórica; os destaques acima usam os PIs informados. Toque na imagem para abrir em tamanho completo.</p></details>`;
  bindRankButtons(container);
}
function renderNav() {
  accountNav.innerHTML = accounts.map(a => `<a href="#${a.id}" class="account-tab ${a.id === activeAccount.id ? 'active' : ''}" ${a.id === activeAccount.id ? 'aria-current="page"' : ''}><span class="tab-mark">${profileAvatar(a, 40)}</span><span>${escapeHtml(a.name)}</span><small>Nível ${a.profile?.level ?? '?'} · ${a.heroes.length ? a.heroes.length+' registros' : 'Elenco pendente'}</small></a>`).join('');
}
function renderCards() {
  const visible = activeAccount.heroes.filter(h => normalize(h.name).includes(normalize(query)) && (filter === 'all' || String(h.stars ?? 'unknown') === filter));
  document.querySelector('#resultCount').textContent = `${visible.length} de ${activeAccount.heroes.length} registros`;
  document.querySelector('#heroGrid').innerHTML = visible.map(h => {
    const src = imageFor(h);
    const status = h.verification === 'screenshot' ? 'Lido no print' : h.stars === 6 ? 'Lista preliminar' : 'Registro do histórico';
    return `<article class="hero-card rarity-${h.stars || 'unknown'}"><div class="portrait ${src ? 'has-image' : ''}">${championPortrait(h, true)}${visualBadges(h)}<span class="star-tag">${h.stars ? h.stars+'★' : '★?'}</span></div><div class="hero-info"><h2>${escapeHtml(h.name)}</h2><p>${h.stars ? h.stars+' estrelas' : 'Raridade a confirmar'}</p>${powerFor(h) ? `<p class="power">PI ${powerFor(h).toLocaleString('pt-BR')}</p>` : ''}<small class="record-status">${status}</small><p class="saved-rank">${rankLabel(h)}</p><p class="level-status">${levelLabel(h)}</p><p class="evolution-status">${evolutionLabel(h)}</p><p class="eligibility-status">${eligibilityLabel(h)}</p><p class="next-action">${nextAction(h)}</p>${editRankButton(h)}${h.imageNote ? `<p>${escapeHtml(h.imageNote)}</p>` : ''}${h.note ? `<p>${escapeHtml(h.note)}</p>` : ''}<label class="upload-one">Escolher imagem<input type="file" accept="image/*" data-key="${escapeHtml(heroKey(h))}" aria-label="Imagem de ${escapeHtml(h.name)} ${h.stars || ''} estrelas"></label></div></article>`;
  }).join('') || '<p class="empty">Nenhum campeão encontrado com esse filtro.</p>';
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
function renderRoster() {
  const seven = activeAccount.heroes.filter(h => h.stars === 7).length;
  const six = activeAccount.heroes.filter(h => h.stars === 6).length;
  app.innerHTML = `<section class="profile-head"><div><div class="eyebrow">CONTA SELECIONADA</div><h1>${escapeHtml(activeAccount.name)}</h1><p>${escapeHtml(activeAccount.status)}</p></div><div class="count-badge"><strong>${activeAccount.heroes.length}</strong><span>registros</span></div></section><p class="rarity-summary">${seven} campeões 7★ · ${six} campeões 6★ · ${activeAccount.heroes.length-seven-six} com raridade a confirmar</p><p class="source-note">${escapeHtml(activeAccount.sourceNote || 'Dados recuperados da conversa. A lista de 6★ aguarda sua revisão; os prints originais não foram reavaliados. Nomes sem variante confirmada ficam sem retrato automático.')}</p>${activeAccount.progressNote ? `<p class="source-note">${escapeHtml(activeAccount.progressNote)}</p>` : ''}<section class="tools"><label class="searchbox"><span aria-hidden="true">⌕</span><input id="searchRoster" type="search" placeholder="Buscar campeão" aria-label="Buscar campeão"></label><label class="selectbox"><span>Raridade</span><select id="rarityRoster"><option value="all">Todas</option><option value="7">7 estrelas</option><option value="6">6 estrelas</option><option value="unknown">A confirmar</option></select></label><button class="image-folder" id="pickFolder">Carregar outras imagens</button></section><p class="image-note">Retratos do jogo e de catálogo online. A imagem não confirma a variante dos registros preliminares. Imagens escolhidas manualmente valem nesta sessão.</p><p id="resultCount" role="status" aria-live="polite"></p><section id="heroGrid" class="hero-grid"></section>`;
  document.querySelector('#searchRoster').addEventListener('input', event => { query = event.target.value; renderCards(); });
  document.querySelector('#rarityRoster').addEventListener('change', event => { filter = event.target.value; renderCards(); });
  document.querySelector('#pickFolder').addEventListener('click', () => folderInput.click());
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

document.querySelector('#syncRanks').addEventListener('click', loadRanks);
startRankSync();
