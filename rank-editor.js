let permanentRanks = {version:1, records:{}};
let ranksLoaded = false;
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
function ascensionEmblem(hero) {
  if (hero.stars !== 7 || eligibilityFor(hero) !== 'yes') return '';
  const level = ascension7For(hero);
  const numbered = Number.isInteger(level) && level > 0;
  const label = numbered ? `Ascensão+ nível ${level}` : level === 0 ? 'Ascensão+ liberada · A0, ainda não ascendido' : 'Ascensão+ liberada · nível a informar';
  return `<span class="ascension-emblem${numbered ? ' is-ascended' : ''}" role="img" aria-label="${label}" title="${label}"><img src="assets/ascension-emblem.svg" alt="" aria-hidden="true">${numbered ? `<b class="ascension-emblem-level" aria-hidden="true">${level}</b>` : ''}</span>`;
}
function championPortrait(hero, lazy = false, priority = null) {
  const src = imageFor(hero);
  const level = hero.stars === 7 ? ascension7For(hero) : null;
  const ascended = Number.isInteger(level) && level > 0;
  const label = `${hero.name}${ascended ? ' · 7★ Ascensão A'+level : ''}`;
  const picture = src ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(label)}"${lazy ? ' loading="lazy"' : ''}>`
    : `<span class="fallback">${escapeHtml(hero.name.split(/\s+/).slice(0,2).map(x=>x[0]).join(''))}</span>`;
  return `<span class="champion-portrait portrait-rarity-${hero.stars === 6 || hero.stars === 7 ? hero.stars : 'unknown'}${hero.stars === 7 && eligibilityFor(hero) === 'yes' ? ' has-ascension-emblem' : ''}${ascended ? ' ascended-seven' : ''}"${ascended ? ` data-ascension="${level}" title="7★ · Ascensão A${level} informada por você"` : ''}>${priority !== null ? `<span class="priority-position">#${priority}</span>` : ''}${picture}${ascensionEmblem(hero)}</span>`;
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

function renderTop5() {
  const container = document.querySelector('#top5');
  if (!container) return;
  const reviewed = new Set(recommendationRosterSnapshot[activeAccount.id] || []);
  const newHeroes = activeAccount.heroes.filter(hero => !reviewed.has(`${hero.name}|${hero.stars ?? 'unknown'}`));
  const isLocalApp = !location.hostname.endsWith('github.io');
  const sourceAgeDays = Math.floor((Date.now() - Date.parse(`${guideReviewedAt}T00:00:00Z`)) / 86400000);
  const reviewNotice = isLocalApp && (newHeroes.length || sourceAgeDays >= 35)
    ? `<aside class="recommendation-review" role="status"><strong>Top 5 para revisar</strong>${newHeroes.length ? `<p>${newHeroes.length} novo(s) campeão(ões) desde a última curadoria: ${newHeroes.slice(0, 8).map(hero => `${escapeHtml(hero.name)} ${hero.stars ?? '?'}★${questTiers[hero.name] ? ` · tier ${questTiers[hero.name]} em missões` : ' · tier a pesquisar'}`).join('; ')}${newHeroes.length > 8 ? `; e mais ${newHeroes.length - 8}` : ''}. Compare as opções antes de mudar a ordem.</p>` : ''}${sourceAgeDays >= 35 ? '<p>As fontes de tiers e rotações têm mais de 35 dias. Confira a atualização do mês antes de evoluir.</p>' : ''}</aside>`
    : '';
  const candidates = [...(recommendations[activeAccount.id] || []), ...(recommendationReserves[activeAccount.id] || [])];
  const picks = candidates.filter(pick => {
    const hero = activeAccount.heroes.find(h => h.name === pick.name && h.stars === pick.stars);
    return hero && !readyForUse(hero);
  }).slice(0, 5);
  const ready = activeAccount.heroes.filter(readyForUse);
  const readyHtml = ready.length ? `<section class="ready-champions"><h3>Etapas de evolução registradas como concluídas</h3><p>Rank e nível no máximo, com ascensão registrada. Para os 7★, o teto anunciado não significa disponibilidade imediata para todos.</p>${ready.map(hero=>`<div><strong>${escapeHtml(hero.name)} ${hero.stars}★</strong> · ${rankLabel(hero)} · ${evolutionLabel(hero)} ${editRankButton(hero)}</div>`).join('')}</section>` : '';
  if (!picks.length) {
    container.innerHTML = `<div class="eyebrow">PRIORIDADES PARA HISTÓRIA</div><h2>Sem prioridades pendentes nesta seleção</h2>${reviewNotice}<p class="top5-note">Informe os dados do elenco para revisar as prioridades. Campeões no rank máximo confirmado ficam fora da fila de novos ranks.</p>${readyHtml}`;
    bindRankButtons(container);
    return;
  }
  container.innerHTML = `<div class="top5-head"><div><div class="eyebrow">PRIORIDADES PARA HISTÓRIA</div><h2>Top 5 para evoluir</h2></div></div>${reviewNotice}<div class="top5-track" id="top5Track" role="region" aria-label="Cinco prioridades de evolução" tabindex="0">${picks.map((pick, index) => {
    const hero = activeAccount.heroes.find(h => h.name === pick.name && h.stars === pick.stars);
    if (!hero) return '';
    const power = powerFor(hero);
    const powerLabel = power ? `PI ${power.toLocaleString('pt-BR')}` : 'PI a informar';
    const guide = championGuides[hero.name];
    const guideHtml = guide ? `<div class="priority-use"><b>Onde usar</b><p>${escapeHtml(guide.use)}</p></div>${questTiers[hero.name] ? `<a class="priority-tier" href="https://champsidekick.com/tier-list/questing/" target="_blank" rel="noopener noreferrer">Missões: tier ${questTiers[hero.name]} · versão 59.1 ↗</a>` : ''}<details class="priority-rotation"><summary>Rotação resumida · guia da comunidade</summary><p>${escapeHtml(guide.rotation)}</p><a href="${guide.source}" target="_blank" rel="noopener noreferrer">Guia do campeão ↗</a></details>` : '<p class="priority-guide-pending">Guia e rotação aguardam pesquisa.</p>';
    return `<article class="priority-card">${visualBadges(hero)}${championPortrait(hero, false, index+1)}<h3>${escapeHtml(hero.name)} <span>${hero.stars}★</span></h3><p class="priority-power">${powerLabel}</p><strong class="priority-rank">${rankLabel(hero)}</strong><p class="level-status">${levelLabel(hero)}</p><small class="evolution-status">${evolutionLabel(hero)}</small><strong class="next-action">${nextAction(hero)}</strong><p><b>Por que evoluir:</b> ${escapeHtml(pick.reason)}</p><small>${escapeHtml(hero.stars === 6 && currentRank(hero) >= rankMaximum(hero) ? (ascensionFor(hero) === 'no' ? 'Rank no máximo. A próxima evolução a avaliar é a ascensão.' : 'Rank no máximo. Informe a ascensão para revisar esta prioridade.') : pick.caveat)}</small>${guideHtml}${editRankButton(hero)}</article>`;
  }).join('')}</div>${readyHtml}<p class="recommendation-sources">Guias e tiers conferidos em 14/12/2026: ${tierReferences.map(source=>`<a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.title}</a>`).join(' · ')}. Listas da comunidade variam por modo; confirme os nós da luta antes de investir.</p>`;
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
