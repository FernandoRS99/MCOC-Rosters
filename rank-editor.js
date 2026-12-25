let permanentRanks = {version:1, records:{}};
let ranksLoaded = false;
let topTierCatalog = null;
let topTierLoadError = false;
async function loadTopTierCatalog() {
  try {
    const response = await fetch('top-tier-catalog.json?v=20261225235000', {cache:'no-store'});
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const catalog = await response.json();
    if (catalog.version !== 1 || !catalog.classes || !catalog.consensusScores) throw new Error('Catálogo inválido');
    for (const entries of Object.values(catalog.classes))
      for (const entry of entries) if (entry[2]) entry[2] = canonicalRosterName(entry[2]);
    if (catalog.additionalRatings) {
      for (const [name, rating] of Object.entries(catalog.additionalRatings))
        catalog.additionalRatings[canonicalRosterName(name)] = rating;
    }
    topTierCatalog = catalog;
    topTierLoadError = false;
  } catch (error) {
    console.error('Falha ao carregar o catálogo de prioridades', error);
    topTierLoadError = true;
  }
  renderTop5();
}
function topFiveCandidates(account) {
  const curated = [...(recommendations[account.id] || []), ...(recommendationReserves[account.id] || [])];
  const priorityScore = (hero, communityScore) => {
    const saved = permanentRanks.records[`${account.id}|${hero.name}|${hero.stars}`] || {};
    const rank = Object.hasOwn(saved, 'rank') ? saved.rank : hero.observedRank?.rank;
    const level = Object.hasOwn(saved, 'level') ? saved.level : hero.observedLevel?.value;
    const cap = gameRules.levelCaps[hero.stars]?.[rank - 1];
    // Confirmed progress breaks close community ratings; PI never measures champion quality.
    return communityScore + (Number.isInteger(rank) ? Math.max(0, rank - 1) * 8 : 0)
      + (level && cap && level >= cap ? 1 : 0)
      + (saved.awakened === 'yes' ? 2 : 0)
      + (hero.stars === 7 && saved.ascensionEligible === 'yes' && saved.ascensionLevel > 0
        ? Math.min(saved.ascensionLevel, gameRules.ascensionCeiling[7]) * 2 : 0)
      + (hero.stars === 6 && (saved.ascended ?? hero.observedAscension?.value) === 'yes' ? 2 : 0);
  };
  if (!topTierCatalog) return curated
    .map((pick, order) => {
      const hero = account.heroes.find(h => h.name === pick.name && h.stars === pick.stars);
      return hero ? {...pick, score:priorityScore(hero, hero.stars === 7 ? 72 : 50), curatedOrder:order} : null;
    })
    .filter(Boolean)
    .sort((a,b) => b.score-a.score || a.curatedOrder-b.curatedOrder);
  const catalogEntries = Object.entries(topTierCatalog.classes).flatMap(([classId, entries]) =>
    entries.map(([sourceName, tier, rosterName]) => ({classId, sourceName, tier, rosterName, score:topTierCatalog.consensusScores[sourceName] ?? 0}))
  );
  const approved = catalogEntries.filter(entry => ['S','A'].includes(entry.tier) && entry.score >= 88);
  const choices = new Map();
  curated.forEach((pick, order) => {
    const hero = account.heroes.find(h => h.name === pick.name && h.stars === pick.stars);
    if (!hero || readyForUse(hero)) return;
    const match = catalogEntries.find(entry => entry.classId === hero.classId && hero.stars === 7 && [entry.rosterName, entry.sourceName].includes(hero.name));
    const rating = match?.score || topTierCatalog.additionalRatings?.[hero.name]?.score;
    const baseScore = rating ?? ((hero.stars === 7 ? 72 : 50) + (questTiers[hero.name] === 'S' ? 8 : questTiers[hero.name] === 'A' ? 4 : 0));
    choices.set(`${hero.name}|${hero.stars}`, {...pick, score:priorityScore(hero, baseScore), tier:match?.tier || questTiers[hero.name], curatedOrder:order});
  });
  approved.forEach(entry => {
    const hero = account.heroes.find(h => h.stars === 7 && h.classId === entry.classId && [entry.rosterName, entry.sourceName].includes(h.name));
    if (!hero || readyForUse(hero)) return;
    const key = `${hero.name}|7`;
    if (choices.has(key)) return;
    choices.set(key, {name:hero.name, stars:7, score:priorityScore(hero, entry.score), tier:entry.tier, curatedOrder:Infinity,
      reason:`Tier ${entry.tier} para missões no ChampSidekick e ${entry.score}/100 na pontuação agregada dos criadores disponíveis no MCOC.app.`,
      caveat:'Compare com os defensores e nós da missão antes de investir materiais.'});
  });
  const tierPriority = {S:2, A:1};
  return [...choices.values()].sort((a,b) => b.score-a.score || (tierPriority[b.tier] || 0)-(tierPriority[a.tier] || 0) || a.curatedOrder-b.curatedOrder || a.name.localeCompare(b.name, 'pt-BR'));
}
function metaTargets(account) {
  if (!topTierCatalog) return [];
  const owned = new Set(account.heroes.map(hero => hero.name));
  return championClassOptions.filter(option => option.id !== 'unknown').flatMap(option =>
    (topTierCatalog.classes[option.id] || [])
      .map(([sourceName, tier, rosterName], order) => ({name:rosterName || sourceName, sourceName, classId:option.id, className:option.name, tier, score:topTierCatalog.consensusScores[sourceName], order}))
      .filter(entry => ['S','A'].includes(entry.tier) && entry.score >= 88 && !owned.has(entry.name) && !owned.has(entry.sourceName))
      .sort((a,b) => b.score-a.score || (a.tier === 'S' ? -1 : 1) - (b.tier === 'S' ? -1 : 1) || a.order-b.order)
      .slice(0,2)
  );
}
function metaTargetsMarkup(account, isOpen = false) {
  if (!topTierCatalog) return '';
  const targets = metaTargets(account);
  const rows = targets.map(entry => `<tr><td>${classSymbol(entry.classId)}<span>${escapeHtml(entry.className)}</span></td><th scope="row">${escapeHtml(entry.name)}</th><td>Tier ${entry.tier}</td><td>${entry.score}/100</td></tr>`).join('');
  return `<details class="account-meta-targets" aria-label="Metas de aquisição de ${escapeHtml(account.name)}"${isOpen ? ' open' : ''}><summary><span class="meta-toggle" aria-hidden="true"></span><strong>Metas para buscar · ${escapeHtml(account.name)}</strong><small>${targets.length} sugest${targets.length === 1 ? 'ão' : 'ões'}</small></summary><div class="account-meta-body"><p>Até dois destaques por classe ainda não cadastrados nesta conta. Critérios: tier S/A para missões e consenso de pelo menos 88/100. A lista não confirma disponibilidade em 7★.</p>${targets.length ? `<div class="meta-table-scroll"><table><thead><tr><th>Classe</th><th>Campeão</th><th>Missões</th><th>Consenso</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p>Nenhuma meta pendente neste recorte do catálogo.</p>'}<p class="meta-sources">Fontes: <a href="${escapeHtml(topTierCatalog.source)}" target="_blank" rel="noopener noreferrer">ChampSidekick</a> · <a href="${escapeHtml(topTierCatalog.consensusSource)}" target="_blank" rel="noopener noreferrer">MCOC.app</a> · catálogo revisto em ${escapeHtml(topTierCatalog.reviewedAt)}.</p></div></details>`;
}
function communityRatingFor(hero) {
  if (!topTierCatalog) return null;
  const extra = topTierCatalog.additionalRatings?.[hero.name];
  if (extra) return extra;
  const entry = (topTierCatalog.classes[hero.classId] || []).find(([sourceName, , rosterName]) => sourceName === hero.name || rosterName === hero.name);
  if (!entry) return null;
  const score = topTierCatalog.consensusScores[entry[0]];
  return Number.isInteger(score) ? {score, url:topTierCatalog.consensusSource} : null;
}
const rankKey = (accountId, hero) => `${accountId}|${hero.name}|${hero.stars ?? 'unknown'}`;
const rankFor = hero => permanentRanks.records[rankKey(activeAccount.id, hero)];
const powerFor = (hero, accountId = activeAccount.id) => permanentRanks.records[rankKey(accountId, hero)]?.power ?? hero.observedPower?.value ?? (['screenshot', 'owner', 'local'].includes(hero.verification) ? hero.power : null);
const profileLeaders = (account = activeAccount) => {
  const power = hero => powerFor(hero, account.id);
  const heroes = account.heroes.filter(h => power(h) > 0).sort((a,b) => power(b)-power(a));
  const declared = account.profile?.currentLeader;
  if (declared) {
    const hero = account.heroes.find(h=>h.name===declared.name && h.stars===declared.stars);
    if (hero && !power(hero)) return [hero, ...heroes.filter(h=>h!==hero)].slice(0,4);
  }
  return heroes.slice(0,4);
};
const rankMaximum = hero => hero.observedRank?.maximum || ({6:5, 7:6}[hero.stars] ?? null);
const currentRank = hero => rankFor(hero) ? rankFor(hero).rank : hero.observedRank?.rank;
const currentLevel = hero => {
  const saved = rankFor(hero);
  if (saved && Object.hasOwn(saved, 'level')) return saved.level;
  if (saved && hero.observedRank && saved.rank !== hero.observedRank.rank) return null;
  return hero.observedLevel?.value ?? null;
};
const levelMaximum = hero => gameRules.levelCaps[hero.stars]?.[currentRank(hero)-1] ?? null;
const levelLabel = hero => {
  const maximum = levelMaximum(hero);
  return currentLevel(hero) ? `Nível ${currentLevel(hero)}${maximum ? '/'+maximum : ''}` : `Nível a informar${maximum ? ' · máximo '+maximum+' neste rank' : ''}`;
};
const ascensionFor = hero => rankFor(hero)?.ascended ?? hero.observedAscension?.value ?? 'unknown';
const eligibilityFor = hero => {
  const saved = rankFor(hero);
  if (hero.stars === 6) return 'yes';
  if (saved?.ascensionEligible === 'yes' || saved?.ascensionEligible === 'no') return saved.ascensionEligible;
  if (saved?.ascensionLevel > 0) return 'yes';
  return ascensionAvailability[hero.name]?.eligible || 'unknown';
};
const ascension7For = hero => eligibilityFor(hero) === 'yes' ? rankFor(hero)?.ascensionLevel ?? null : null;
const eligibilityLabel = hero => hero.stars === 7 ? (eligibilityFor(hero) === 'yes' ? '7★ com Ascensão+ liberada' : eligibilityFor(hero) === 'no' ? '7★ normal · sem Ascensão+ marcada' : 'Capacidade de ascender a confirmar') : '';
const portraitVariantFor = hero => rankFor(hero)?.portraitVariant || 'unknown';
const visualBadges = hero => `${hero.stars === 6 && ascensionFor(hero) === 'yes' ? '<span class="ascension-badge">Ascendido</span>' : ''}${portraitVariantFor(hero) === 'firstAppearance' ? '<span class="special-portrait-badge">First Appearance</span>' : ''}`;
const rarityBadge = hero => {
  const awakened = rankFor(hero)?.awakened === 'yes';
  const awakeningLabel = awakened ? ' · despertado' : '';
  const label = hero.stars ? `${hero.stars} estrelas${awakeningLabel}` : 'Raridade a confirmar';
  return `<span class="star-tag${awakened ? ' is-awakened' : ''}" title="${label}" aria-label="${label}">${hero.stars ? hero.stars+'★' : '★?'}</span>`;
};
function ascensionEmblem(hero) {
  if (hero.stars !== 7 || eligibilityFor(hero) !== 'yes') return '';
  const level = ascension7For(hero);
  const numbered = Number.isInteger(level) && level > 0;
  const badgeLevel = Number.isInteger(level) ? `A${level}` : 'A?';
  const label = numbered ? `Ascensão+ nível ${level}` : level === 0 ? 'Ascensão+ liberada · A0, ainda não ascendido' : 'Ascensão+ liberada · nível a informar';
  return `<span class="ascension-emblem${numbered ? ' is-ascended' : ''}" role="img" aria-label="${label}" title="${label}"><img src="assets/ascension-emblem.svg" alt="" aria-hidden="true"><b class="ascension-emblem-level" aria-hidden="true">${badgeLevel}</b></span>`;
}
function championPortrait(hero, lazy = false, priority = null, rating = null, showRarityBadge = false) {
  const src = imageFor(hero);
  const level = hero.stars === 7 ? ascension7For(hero) : null;
  const ascended = Number.isInteger(level) && level > 0;
  const label = `${hero.name}${ascended ? ' · 7★ Ascensão A'+level : ''}`;
  const picture = src ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(label)}"${lazy ? ' loading="lazy"' : ''}>`
    : `<span class="fallback">${escapeHtml(hero.name.split(/\s+/).slice(0,2).map(x=>x[0]).join(''))}</span>`;
  const tier = priority !== null ? questTiers[hero.name] : null;
  const scoreLabel = `${rating ? rating.score : '—'}${tier ? ` - ${escapeHtml(tier)}` : ''}`;
  return `<span class="champion-portrait portrait-rarity-${hero.stars === 6 || hero.stars === 7 ? hero.stars : 'unknown'}${hero.stars === 7 && eligibilityFor(hero) === 'yes' ? ' has-ascension-emblem' : ''}${ascended ? ' ascended-seven' : ''}"${ascended ? ` data-ascension="${level}" title="7★ · Ascensão A${level} informada por você"` : ''}>${priority !== null ? `<span class="priority-position">#${priority}</span>` : ''}${picture}${priority !== null ? `<span class="priority-score" title="Nota da comunidade MCOC.app, de 0 a 100${rating?.ratedBy ? ` · ${rating.ratedBy} de 3 criadores` : ''}${tier ? ` · Tier ${escapeHtml(tier)} em missões no ChampSidekick` : ''}">${scoreLabel}</span>` : ''}${ascensionEmblem(hero)}${showRarityBadge ? rarityBadge(hero) : ''}</span>`;
}
const readyForUse = hero => {
  const maximum = rankMaximum(hero);
  if (!maximum || !currentRank(hero) || currentRank(hero) < maximum || !currentLevel(hero) || currentLevel(hero) < levelMaximum(hero)) return false;
  if (hero.stars === 6) return ascensionFor(hero) === 'yes';
  // A7 eligibility and level availability are champion-specific; never infer completion from rank alone.
  return ascension7For(hero) >= gameRules.ascensionCeiling[7];
};
const nextAction = hero => {
  if (readyForUse(hero)) return hero.stars === 6 ? 'Rank máximo e ascendido' : 'Rank máximo';
  if (!currentRank(hero)) return 'Informar rank para ajustar prioridade';
  if (currentRank(hero) >= rankMaximum(hero) && hero.stars === 6) {
    if (ascensionFor(hero) === 'no') return 'Próximo passo: conferir recursos para ascender';
    if (ascensionFor(hero) === 'unknown') return 'Próximo passo: informar ascensão e nível atual';
  }
  if (!currentLevel(hero)) return `Informar nível atual (limite ${levelMaximum(hero)} neste rank)`;
  if (currentLevel(hero) < levelMaximum(hero)) return `Próximo passo: subir ao nível ${levelMaximum(hero)}`;
  if (currentRank(hero) >= rankMaximum(hero) && hero.stars === 7) {
    if (eligibilityFor(hero) === 'no') return 'Rank máximo · 7★ normal, sem Ascensão+ marcada';
    if (eligibilityFor(hero) !== 'yes') return 'Rank máximo; conferir liberação da Ascensão+ para este campeão';
    if (ascension7For(hero) === null) return 'Rank máximo; informar nível de Ascensão+';
    return `Rank máximo · A${ascension7For(hero)}; verificar próximo nível liberado e materiais`;
  }
  return 'Próximo passo: subir rank';
};
const rankLabel = hero => {
  const saved = rankFor(hero);
  const rank = saved ? saved.rank : hero.observedRank?.rank;
  if (!rank) return 'Rank não informado';
  const maximum = rankMaximum(hero);
  return `R${rank}${maximum ? '/'+maximum : ''}`;
};
const evolutionLabel = hero => {
  const saved = rankFor(hero);
  const awakening = saved?.awakened === 'yes' ? 'Despertado: sim' : saved?.awakened === 'no' ? 'Despertado: não' : 'Despertar: a informar';
  const ascension = ascensionFor(hero);
  const source = !saved?.ascended && hero.observedAscension ? ' (print)' : '';
  const ascensionLabel = hero.stars === 6 ? `Ascensão: ${ascension === 'yes' ? 'sim'+source : ascension === 'no' ? 'não'+source : 'a informar'}` : eligibilityFor(hero) === 'yes' ? `Ascendível · ${ascension7For(hero) === null ? 'nível de ascensão a informar' : 'A'+ascension7For(hero)}` : eligibilityLabel(hero);
  const portrait = portraitVariantFor(hero) === 'firstAppearance' ? ' · Retrato First Appearance (arte padrão no site)' : '';
  return `${awakening} · ${ascensionLabel}${portrait}`;
};

let rankRequest = null;
function loadRanks() {
  // Focus and visibility events can arrive together. Share one request.
  if (rankRequest) return rankRequest;
  rankRequest = fetchRanks().finally(() => { rankRequest = null; });
  return rankRequest;
}

async function fetchRanks() {
  const status = document.querySelector('#rankSyncStatus');
  if (status) status.textContent = 'Consultando ranks permanentes…';
  try {
    let rosterRefreshFailed = false;
    if (typeof refreshRoster === 'function') {
      try { await refreshRoster(); } catch { rosterRefreshFailed = true; }
    }
    const url = location.hostname.endsWith('github.io')
      ? 'https://raw.githubusercontent.com/FernandoRS99/MCOC-Rosters/main/ranks.json'
      : 'ranks.json';
    const response = await fetch(`${url}?updated=${Date.now()}`, {cache:'no-store', signal:AbortSignal.timeout(15000)});
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (data.version !== 1 || !data.records || typeof data.records !== 'object') throw new Error('Formato inválido');
    const changed = !ranksLoaded || JSON.stringify(data.records) !== JSON.stringify(permanentRanks.records);
    permanentRanks = data;
    ranksLoaded = true;
    if (changed) {
      const track = document.querySelector('#top5Track');
      const scrollLeft = track?.scrollLeft || 0;
      renderNav(); renderProfile(); renderTop5(); renderCards();
      const updatedTrack = document.querySelector('#top5Track');
      if (updatedTrack) updatedTrack.scrollLeft = scrollLeft;
    }
    if (status) status.textContent = rosterRefreshFailed
      ? 'Ranks atualizados; não foi possível atualizar o elenco agora. Último elenco mantido.'
      : `Atualizado às ${new Date().toLocaleTimeString('pt-BR')}.`;
  } catch {
    if (status) status.textContent = ranksLoaded
      ? 'Sem conexão para atualizar agora. Últimos dados mantidos; uma nova tentativa será feita automaticamente.'
      : 'Não foi possível consultar os ranks. Tentaremos novamente automaticamente; aguarde antes de editar.';
  }
}

function startRankSync() {
  const refreshVisible = () => {
    if (document.visibilityState === 'visible') return loadRanks();
  };
  document.addEventListener('visibilitychange', refreshVisible);
  window.addEventListener('focus', refreshVisible);
  window.addEventListener('online', refreshVisible);
  setInterval(refreshVisible, 30000);
  return loadRanks();
}

function editRankButton(hero) {
  if (typeof location !== 'undefined' && location.hostname.endsWith('github.io')) return '';
  const label = escapeHtml(`Editar ${hero.name} ${hero.stars}★: rank, nível, despertar, ascensão e PI`);
  return `<button type="button" class="edit-rank icon-edit" data-name="${escapeHtml(hero.name)}" data-stars="${hero.stars}" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m16 3 5 5-12 12-6 1 1-6L16 3Z"/><path d="m13 6 5 5M4 15l5 5"/></svg><span class="edit-tooltip" aria-hidden="true">Editar dados</span></button>`;
}

function bindRankButtons(scope) {
  scope.querySelectorAll('.edit-rank').forEach(button => button.addEventListener('click', () => {
    const hero = activeAccount.heroes.find(h => h.name === button.dataset.name && String(h.stars) === button.dataset.stars);
    if (hero) openRankForm(hero);
  }));
}

function openRankForm(hero) {
  if (typeof location !== 'undefined' && location.hostname.endsWith('github.io')) return;
  if (typeof localDatabaseReady !== 'undefined' && localDatabaseReady) return openLocalHeroForm(hero);
  const dialog = document.querySelector('#rankDialog');
  const form = document.querySelector('#rankForm');
  const record = rankFor(hero);
  document.querySelector('#rankDialogTitle').textContent = `${hero.name} · ${hero.stars}★ · ${activeAccount.name}`;
  form.dataset.account = activeAccount.id;
  form.dataset.hero = hero.name;
  form.dataset.stars = hero.stars;
  document.querySelector('#heroRank').value = record ? (record.rank ?? '') : (hero.observedRank?.rank ?? '');
  document.querySelector('#heroAwakened').value = record?.awakened || 'unknown';
  document.querySelector('#heroPower').value = powerFor(hero) ?? '';
  document.querySelector('#ascensionField').hidden = hero.stars !== 6;
  document.querySelector('#heroAscended').value = ascensionFor(hero);
  document.querySelector('#heroRank').max = rankMaximum(hero) || 10;
  document.querySelector('#heroLevel').value = currentLevel(hero) ?? '';
  document.querySelector('#heroPortraitVariant').value = portraitVariantFor(hero);
  document.querySelector('#ascensionEligibilityField').hidden = hero.stars !== 7;
  document.querySelector('#heroAscensionEligible').checked = hero.stars === 7 && eligibilityFor(hero) === 'yes';
  document.querySelector('#heroAscension7').value = ascension7For(hero) ?? '';
  updateAscensionFields();
  updateLevelLimit(hero.stars);
  document.querySelector('#rankConfirm').disabled = !ranksLoaded;
  document.querySelector('#rankFormStatus').textContent = ranksLoaded
    ? 'O próximo botão abre uma solicitação no GitHub. Entre como FernandoRS99 e clique em Create issue para confirmar. Só depois disso o rank será gravado.'
    : 'Aguarde a consulta dos ranks ou feche e clique em Recarregar ranks.';
  dialog.showModal();
}
function updateAscensionFields() {
  const enabled = document.querySelector('#rankForm').dataset.stars === '7' && document.querySelector('#heroAscensionEligible').checked;
  document.querySelector('#ascension7Field').hidden = !enabled;
  document.querySelector('#ascension7Hint').hidden = !enabled;
  document.querySelector('#heroAscension7').disabled = !enabled;
}
document.querySelector('#heroAscensionEligible').addEventListener('change', updateAscensionFields);
function updateLevelLimit(stars) {
  const rank = Number(document.querySelector('#heroRank').value);
  const maximum = gameRules.levelCaps[stars]?.[rank-1];
  document.querySelector('#heroLevel').max = maximum || Math.max(...(gameRules.levelCaps[stars] || [75]));
  document.querySelector('#levelLimitHint').textContent = maximum ? `Nível máximo de ${stars}★ R${rank}: ${maximum}. O limite é calculado; o nível atual precisa ser informado.` : 'Informe o rank para ver o nível máximo correspondente.';
}
document.querySelector('#heroRank').addEventListener('input',()=>{
  document.querySelector('#heroLevel').value = '';
  updateLevelLimit(Number(document.querySelector('#rankForm').dataset.stars));
});

function questTierForTeam(hero, account) {
  if (questTiers[hero.name]) return questTiers[hero.name];
  if (!topTierCatalog) return null;
  const identity = canonicalRosterName(hero.name, account.id);
  const entries = topTierCatalog.classes[classFor(hero)] || [];
  return entries.find(([sourceName, , rosterName]) => sourceName === identity || rosterName === identity)?.[1] || null;
}
function teamCandidateScore(account, hero, priorityPicks) {
  const rating = communityRatingFor(hero);
  const tier = questTierForTeam(hero, account);
  const tierScore = {S:92,A:78,B:62,C:46,D:30};
  const curated = priorityPicks.get(`${hero.name}|${hero.stars}`);
  let score = rating?.score ?? tierScore[tier] ?? 42;
  if (curated) score = Math.max(score, curated.score ?? score);
  const rank = currentRank(hero);
  if (!curated && Number.isInteger(rank)) score += Math.max(0, rank - 1) * 4;
  if (hero.stars === 7) score += 4;
  if (rankFor(hero)?.awakened === 'yes') score += 1;
  if (currentLevel(hero) && levelMaximum(hero) && currentLevel(hero) >= levelMaximum(hero)) score += 1;
  return score;
}
function suggestedTeam(account) {
  const priorityPicks = new Map(topFiveCandidates(account).map(pick => [`${pick.name}|${pick.stars}`, pick]));
  const unique = new Map();
  for (const hero of account.heroes.filter(item => item.stars === 6 || item.stars === 7)) {
    const identity = canonicalRosterName(hero.name, account.id);
    const candidate = {hero, identity, score:teamCandidateScore(account, hero, priorityPicks)};
    const previous = unique.get(identity);
    if (!previous || candidate.score > previous.score || candidate.score === previous.score && hero.stars > previous.hero.stars)
      unique.set(identity, candidate);
  }
  const candidates = [...unique.values()];
  const selected = [];
  while (selected.length < 5 && candidates.length) {
    let best = null, bestValue = -Infinity;
    for (const candidate of candidates) {
      if (selected.includes(candidate)) continue;
      const classId = classFor(candidate.hero);
      const sameClass = selected.filter(item => classFor(item.hero) === classId).length;
      const diversity = classId !== 'unknown' && sameClass === 0 ? 10 : -Math.max(0, sameClass - 1) * 7;
      const synergy = teamSynergies
        .filter(entry => entry.members.includes(candidate.identity) && selected.some(item => entry.members.includes(item.identity)))
        .reduce((sum, entry) => sum + entry.weight * 2, 0);
      const value = candidate.score + diversity + synergy;
      if (value > bestValue || value === bestValue && candidate.hero.stars > best?.hero.stars) {
        best = candidate; bestValue = value;
      }
    }
    if (!best) break;
    selected.push(best);
  }
  return selected;
}
function externalSynergyTargets(team, account) {
  const selectedIdentities = new Set(team.map(item => item.identity));
  const rosterIdentities = new Set(account.heroes.map(hero => canonicalRosterName(hero.name, account.id)));
  const ownedTopFive = new Set(topFiveCandidates(account).map(pick => canonicalRosterName(pick.name, account.id)));
  return teamSynergies
    .filter(entry => entry.members.some(member => selectedIdentities.has(member)))
    .map(entry => ({entry, owned:entry.members.filter(member => selectedIdentities.has(member)), missing:entry.members.filter(member => !selectedIdentities.has(member))}))
    .filter(item => item.missing.length && item.missing.every(member => !rosterIdentities.has(member)))
    .sort((a,b) => {
      const aTop = a.owned.some(member => ownedTopFive.has(member)) ? 1 : 0;
      const bTop = b.owned.some(member => ownedTopFive.has(member)) ? 1 : 0;
      return bTop - aTop || b.entry.weight - a.entry.weight;
    })
    .slice(0,3);
}
function championSynergyMarkup(hero, account) {
  const identity = canonicalRosterName(hero.name, account.id);
  const roster = account.heroes.map(item => canonicalRosterName(item.name, account.id));
  const entries = teamSynergies
    .filter(entry => entry.members.includes(identity))
    .map(entry => ({entry, partner:entry.members.find(member => member !== identity)}))
    .sort((a,b) => b.entry.weight - a.entry.weight)
    .slice(0,2);
  if (!entries.length) return '';
  return `<div class="priority-synergies"><b>Parceiros para missões</b><ul>${entries.map(({entry,partner}) => {
    const owned = roster.includes(partner);
    return `<li><strong>${escapeHtml(partner)}</strong> — ${escapeHtml(entry.benefit)} ${owned ? 'Está no elenco.' : 'Não consta nos 6★/7★ cadastrados.'} <a href="${escapeHtml(entry.source)}" target="_blank" rel="noopener noreferrer">Fonte ↗</a></li>`;
  }).join('')}</ul></div>`;
}
function suggestedTeamMarkup(account) {
  const team = suggestedTeam(account);
  if (!team.length) return '';
  const identities = new Set(team.map(item => item.identity));
  const rosterIdentities = new Set(account.heroes.map(hero => canonicalRosterName(hero.name, account.id)));
  const synergies = teamSynergies.filter(entry => entry.members.every(member => identities.has(member)));
  const externalTargets = externalSynergyTargets(team, account);
  const synergyOpportunities = teamSynergies
    .filter(entry => entry.members.filter(member => identities.has(member)).length === 1)
    .map(entry => ({entry, partner:entry.members.find(member => !identities.has(member))}))
    .filter(item => !synergies.includes(item.entry))
    .sort((a,b) => b.entry.weight - a.entry.weight)
    .slice(0,3);
  const members = team.map(({hero}, index) => {
    const tier = questTierForTeam(hero, account);
    const rating = communityRatingFor(hero);
    const guide = championGuides[hero.name];
    const role = guide?.use || (tier ? `Tier ${tier} para missões; escolha conforme o defensor e os nós.` : 'Opção do elenco; conferir os nós e o defensor da missão.');
    return `<article class="team-member">${championPortrait(hero, false, index + 1, rating, true)}<h3>${escapeHtml(hero.name)} <span>${hero.stars}★</span></h3><p class="team-member-meta">${classSymbol(classFor(hero), false)} ${tier ? `Tier ${tier} · ` : ''}${rating?.score ? `Consenso ${rating.score}/100` : 'sem nota de consenso'}</p><p class="team-member-use">${escapeHtml(role)}</p><p class="team-member-rank">${rankLabel(hero)} · ${levelLabel(hero)}</p></article>`;
  }).join('');
  const synergyHtml = synergies.length
    ? `<ul>${synergies.map(entry => `<li><strong>${escapeHtml(entry.title)} · ${escapeHtml(entry.members.join(' + '))}:</strong> ${escapeHtml(entry.benefit)} <a href="${escapeHtml(entry.source)}" target="_blank" rel="noopener noreferrer">Fonte ↗</a></li>`).join('')}</ul>`
    : '<p>Nenhuma sinergia verificada foi encontrada entre esses cinco no recorte consultado. Isso não confirma que não existam outras sinergias no jogo.</p>';
  const opportunitiesHtml = synergyOpportunities.length
    ? `<div class="team-synergy-opportunities"><h3>Sinergias para aproveitar ou buscar</h3><ul>${synergyOpportunities.map(({entry,partner}) => {
        const inRoster = rosterIdentities.has(partner);
        return `<li><strong>${escapeHtml(entry.members.join(' + '))}:</strong> ${escapeHtml(entry.benefit)} <span>${inRoster ? 'O parceiro está cadastrado na conta, mas ficou fora dos cinco.' : 'O parceiro não aparece entre os 6★/7★ registrados; confira se está disponível em outra raridade ou conta.'}</span> <a href="${escapeHtml(entry.source)}" target="_blank" rel="noopener noreferrer">Fonte ↗</a></li>`;
      }).join('')}</ul></div>`
    : '<p class="team-synergy-opportunities"><strong>Sem pares adicionais no recorte pesquisado</strong> que envolvam esta equipe. As fontes consultadas cobrem apenas parte das sinergias do jogo.</p>';
  const externalHtml = externalTargets.length
    ? `<div class="team-synergy-opportunities"><h3>Parceiros externos para completar sinergias</h3><ul>${externalTargets.map(({entry,owned,missing}) => `<li><strong>${escapeHtml([...owned, ...missing].join(' + '))}:</strong> ${escapeHtml(entry.benefit)} <span>${escapeHtml(missing.join(', '))} não consta no elenco registrado. A sinergia beneficia os campeões indicados; confira a raridade disponível na conta.</span> <a href="${escapeHtml(entry.source)}" target="_blank" rel="noopener noreferrer">Fonte ↗</a></li>`).join('')}</ul></div>`
    : '';
  const sources = topTierCatalog
    ? `<a href="${escapeHtml(topTierCatalog.source)}" target="_blank" rel="noopener noreferrer">ChampSidekick · tier de missões</a> · <a href="${escapeHtml(topTierCatalog.consensusSource)}" target="_blank" rel="noopener noreferrer">MCOC.app · consenso</a>`
    : '<a href="https://champsidekick.com/tier-list/questing/" target="_blank" rel="noopener noreferrer">ChampSidekick · tier de missões</a>';
  return `<section class="suggested-team-card" aria-label="Super Equipe para missões"><div class="eyebrow">COMPOSIÇÃO PARA MISSÕES</div><h2>SUPER EQUIPE · ${team.length} campeões</h2><p class="team-explainer">Sugestão para missões gerais baseada nos campeões registrados, qualidade para missões e sinergias verificadas. Nós e defensores podem mudar a equipe ideal.</p><div class="team-member-grid">${members}</div><div class="team-synergy-panel"><h3>Sinergias do quinteto</h3>${synergyHtml}${opportunitiesHtml}${externalHtml}</div><p class="team-source-note">Fontes de avaliação: ${sources}. Catálogo consultado em ${escapeHtml(topTierCatalog?.reviewedAt || guideReviewedAt)}; sinergias verificadas até ${escapeHtml(teamSynergiesReviewedAt)}. O catálogo é parcial; PI não é usado como medida de qualidade.</p></section>`;
}

function renderTop5() {
  const container = document.querySelector('#top5');
  if (!container) return;
  const reviewOpen = container.querySelector('.recommendation-review')?.open || false;
  const metaOpen = container.querySelector('.account-meta-targets')?.open || false;
  const reviewed = new Set(recommendationRosterSnapshot[activeAccount.id] || []);
  const newHeroes = activeAccount.heroes.filter(hero => !reviewed.has(`${hero.name}|${hero.stars ?? 'unknown'}`));
  const isLocalApp = !location.hostname.endsWith('github.io');
  const sourceAgeDays = Math.floor((Date.now() - Date.parse(`${guideReviewedAt}T00:00:00Z`)) / 86400000);
  const newHeroLabels = newHeroes.slice(0, 8).map(hero => {
    const rating = communityRatingFor(hero);
    const tier = questTierForTeam(hero, activeAccount);
    const eligible = hero.stars === 7 && ['S','A'].includes(tier) && (rating?.score ?? 0) >= 88;
    const detail = rating ? `nota ${rating.score}/100${rating.ratedBy ? ` (${rating.ratedBy} de 3 criadores)` : ''}` : 'sem nota disponível';
    return `${escapeHtml(hero.name)} ${hero.stars ?? '?'}★ · ${detail} · ${eligible ? 'elegível à seleção automática' : 'não elegível à seleção automática'}`;
  });
  const hasNewEligible = newHeroes.some(hero => hero.stars === 7 && ['S','A'].includes(questTierForTeam(hero, activeAccount)) && (communityRatingFor(hero)?.score ?? 0) >= 88);
  const reviewNotice = isLocalApp && (newHeroes.length || sourceAgeDays >= 35)
    ? `<details class="recommendation-review${hasNewEligible || sourceAgeDays >= 35 ? '' : ' recommendation-review-info'}"${reviewOpen ? ' open' : ''}><summary><span class="review-info-icon" aria-hidden="true">i</span><strong>${hasNewEligible || sourceAgeDays >= 35 ? 'Top 5 para revisar' : 'Novo campeão identificado · Top 5 mantido'}</strong><small>${newHeroes.length} novo${newHeroes.length === 1 ? '' : 's'} · ver detalhes</small></summary><div class="recommendation-review-body">${newHeroes.length ? `<ul>${newHeroLabels.map(label => `<li>${label}</li>`).join('')}${newHeroes.length > 8 ? `<li>E mais ${newHeroes.length - 8} campeões novos.</li>` : ''}</ul><p>${hasNewEligible ? 'Confira a nova prioridade antes de investir.' : 'Nenhuma revisão é necessária por esse cadastro.'}</p>` : ''}${sourceAgeDays >= 35 ? '<p>As fontes de tiers e rotações têm mais de 35 dias. Confira a atualização do mês antes de evoluir.</p>' : ''}</div></details>`
    : '';
  const candidates = topFiveCandidates(activeAccount);
  const picks = candidates.filter(pick => activeAccount.heroes.some(h => h.name === pick.name && h.stars === pick.stars && !readyForUse(h))).slice(0, 5);
  const catalogWarning = topTierLoadError ? '<p class="top5-note" role="alert">Catálogo de consenso indisponível. Exibindo a seleção editorial até recarregar os dados.</p>' : '';
  const metaHtml = metaTargetsMarkup(activeAccount, metaOpen);
  const teamHtml = suggestedTeamMarkup(activeAccount);
  const ready = activeAccount.heroes.filter(readyForUse);
  const readyHtml = ready.length ? `<section class="ready-champions"><h3>Etapas de evolução registradas como concluídas</h3><p>Rank e nível no máximo, com ascensão registrada. Para os 7★, o teto anunciado não significa disponibilidade imediata para todos.</p>${ready.map(hero=>`<div><strong>${escapeHtml(hero.name)} ${hero.stars}★</strong> · ${rankLabel(hero)} · ${evolutionLabel(hero)} ${editRankButton(hero)}</div>`).join('')}</section>` : '';
  if (!picks.length) {
    container.innerHTML = `<div class="eyebrow">PRIORIDADES PARA HISTÓRIA</div><h2>Sem prioridades pendentes nesta seleção</h2>${catalogWarning}${metaHtml}${reviewNotice}<p class="top5-note">Informe os dados do elenco para revisar as prioridades. Campeões no rank máximo confirmado ficam fora da fila de novos ranks.</p>${teamHtml}${readyHtml}`;
    bindRankButtons(container);
    return;
  }
  container.innerHTML = `<div class="top5-head"><div><div class="eyebrow">PRIORIDADES PARA HISTÓRIA</div><h2>Top 5 para evoluir</h2></div></div>${catalogWarning}${metaHtml}${reviewNotice}<div class="top5-track" id="top5Track" role="region" aria-label="Cinco prioridades de evolução" tabindex="0">${picks.map((pick, index) => {
    const hero = activeAccount.heroes.find(h => h.name === pick.name && h.stars === pick.stars);
    if (!hero) return '';
    const power = powerFor(hero);
    const powerLabel = power ? `PI ${power.toLocaleString('pt-BR')}` : 'PI a informar';
    const guide = championGuides[hero.name];
    const guideHtml = guide ? `<div class="priority-use"><b>Onde usar</b><p>${escapeHtml(guide.use)}</p></div>${questTiers[hero.name] ? `<a class="priority-tier" href="https://champsidekick.com/tier-list/questing/" target="_blank" rel="noopener noreferrer">Missões: tier ${questTiers[hero.name]} · versão 59.1 ↗</a>` : ''}<details class="priority-rotation"><summary>Rotação resumida · guia da comunidade</summary><p>${escapeHtml(guide.rotation)}</p><a href="${guide.source}" target="_blank" rel="noopener noreferrer">Guia do campeão ↗</a></details>` : `<p class="priority-guide-pending">Rotação ainda não conferida. <a href="https://champsidekick.com/tier-list/questing/" target="_blank" rel="noopener noreferrer">Ver tier de missões ↗</a> · <a href="https://mcoc.app/" target="_blank" rel="noopener noreferrer">Ver consenso ↗</a></p>`;
    return `<article class="priority-card">${visualBadges(hero)}${championPortrait(hero, false, index+1, communityRatingFor(hero), true)}<h3>${escapeHtml(hero.name)} <span>${hero.stars}★</span></h3><p class="priority-power">${powerLabel}</p><strong class="priority-rank">${rankLabel(hero)}</strong><p class="level-status">${levelLabel(hero)}</p><strong class="next-action">${nextAction(hero)}</strong><p><b>Por que evoluir:</b> ${escapeHtml(pick.reason)}</p><small>${escapeHtml(hero.stars === 6 && currentRank(hero) >= rankMaximum(hero) ? (ascensionFor(hero) === 'no' ? 'Rank no máximo. A próxima evolução a avaliar é a ascensão.' : 'Rank no máximo. Informe a ascensão para revisar esta prioridade.') : pick.caveat)}</small>${guideHtml}${championSynergyMarkup(hero, activeAccount)}${editRankButton(hero)}</article>`;
  }).join('')}</div>${teamHtml}${readyHtml}<p class="recommendation-sources">Catálogo de consenso revisto em ${topTierCatalog?.reviewedAt || '14/12/2026'}; rotações individuais revistas em ${guideReviewedAt}: ${tierReferences.map(source=>`<a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.title}</a>`).join(' · ')}. Listas da comunidade variam por modo; confirme os nós da luta antes de investir.</p>`;
  bindRankButtons(container);
}

document.querySelector('#rankCancel').addEventListener('click', () => document.querySelector('#rankDialog').close());
document.querySelector('#rankForm').addEventListener('submit', event => {
  const form = event.currentTarget;
  if (!ranksLoaded || !form.reportValidity()) { event.preventDefault(); return; }
  const value = document.querySelector('#heroRank').value;
  const payload = {accountId:form.dataset.account, name:form.dataset.hero, stars:Number(form.dataset.stars),
    rank:value === '' ? null : Number(value), awakened:document.querySelector('#heroAwakened').value};
  if (payload.stars === 6) payload.ascended = document.querySelector('#heroAscended').value;
  const level = document.querySelector('#heroLevel').value;
  payload.level = level === '' ? null : Number(level);
  payload.portraitVariant = document.querySelector('#heroPortraitVariant').value;
  if (payload.stars === 7) {
    payload.ascensionEligible = document.querySelector('#heroAscensionEligible').checked ? 'yes' : 'no';
    const ascension = document.querySelector('#heroAscension7').value;
    payload.ascensionLevel = payload.ascensionEligible === 'yes' && ascension !== '' ? Number(ascension) : null;
  }
  const power = document.querySelector('#heroPower').value;
  if (power !== '') payload.power = Number(power);
  document.querySelector('#issueTitle').value = `[Rank MCOC] ${payload.accountId} / ${payload.name} ${payload.stars}★`;
  document.querySelector('#issueBody').value = `Confirmação de alteração permanente do roster.\n\nNão altere o bloco abaixo. Clique em **Create issue** para salvar.\n\n\`\`\`json\n${JSON.stringify(payload, null, 2)}\n\`\`\`\n\nA automação aceita somente solicitações da conta FernandoRS99. Após a confirmação, volte ao site; os dados serão atualizados automaticamente quando a gravação terminar.`;
  document.querySelector('#rankFormStatus').textContent = 'Confirme a solicitação na aba do GitHub. Esta tela ainda não confirma a gravação.';
});
