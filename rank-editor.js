let permanentRanks = {version:1, records:{}};
let ranksLoaded = false;
const rankKey = (accountId, hero) => `${accountId}|${hero.name}|${hero.stars ?? 'unknown'}`;
const rankFor = hero => permanentRanks.records[rankKey(activeAccount.id, hero)];
const powerFor = hero => rankFor(hero)?.power ?? hero.observedPower?.value ?? (hero.verification === 'screenshot' ? hero.power : null);
const profileLeaders = () => {
  const heroes = activeAccount.heroes.filter(h => powerFor(h) > 0).sort((a,b) => powerFor(b)-powerFor(a));
  const declared = activeAccount.profile?.currentLeader;
  if (declared) {
    const hero = activeAccount.heroes.find(h=>h.name===declared.name && h.stars===declared.stars);
    if (hero && !powerFor(hero)) return [hero, ...heroes.filter(h=>h!==hero)].slice(0,4);
  }
  return heroes.slice(0,4);
};
const rankMaximum = hero => hero.observedRank?.maximum || ({6:5, 7:6}[hero.stars] ?? null);
const currentRank = hero => rankFor(hero) ? rankFor(hero).rank : hero.observedRank?.rank;
const ascensionFor = hero => rankFor(hero)?.ascended ?? hero.observedAscension?.value ?? 'unknown';
const readyForUse = hero => {
  const maximum = rankMaximum(hero);
  return maximum && currentRank(hero) >= maximum && (hero.stars !== 6 || ascensionFor(hero) === 'yes');
};
const nextAction = hero => {
  if (readyForUse(hero)) return hero.stars === 6 ? 'Rank máximo e ascendido' : 'Rank máximo';
  if (!currentRank(hero)) return 'Informar rank para ajustar prioridade';
  if (currentRank(hero) >= rankMaximum(hero) && hero.stars === 6) {
    return ascensionFor(hero) === 'no' ? 'Próximo passo: conferir recursos para ascender' : 'Próximo passo: informar ascensão';
  }
  return 'Próximo passo: subir rank';
};
const rankLabel = hero => {
  const saved = rankFor(hero);
  const rank = saved ? saved.rank : hero.observedRank?.rank;
  if (!rank) return 'Rank não informado';
  const maximum = rankMaximum(hero);
  return `R${rank}${maximum ? '/'+maximum : ''} · ${saved ? 'editado por você' : 'perfil enviado'}`;
};
const evolutionLabel = hero => {
  const saved = rankFor(hero);
  const awakening = saved?.awakened === 'yes' ? 'Despertado: sim' : saved?.awakened === 'no' ? 'Despertado: não' : 'Despertar: a informar';
  const ascension = ascensionFor(hero);
  const source = !saved?.ascended && hero.observedAscension ? ' (print)' : '';
  return awakening + (hero.stars === 6 ? ` · Ascensão: ${ascension === 'yes' ? 'sim'+source : ascension === 'no' ? 'não'+source : 'a informar'}` : '');
};

async function loadRanks() {
  const status = document.querySelector('#rankSyncStatus');
  if (status) status.textContent = 'Consultando ranks permanentes…';
  try {
    const url = location.hostname.endsWith('github.io')
      ? 'https://raw.githubusercontent.com/FernandoRS99/MCOC-Rosters/main/ranks.json'
      : 'ranks.json';
    const response = await fetch(`${url}?updated=${Date.now()}`, {cache:'no-store'});
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (data.version !== 1 || !data.records || typeof data.records !== 'object') throw new Error('Formato inválido');
    permanentRanks = data;
    ranksLoaded = true;
    renderProfile(); renderTop5(); renderCards();
    if (status) status.textContent = 'Ranks consultados no arquivo permanente. Para editar, confirme sua alteração no GitHub.';
  } catch {
    ranksLoaded = false;
    if (status) status.textContent = 'Não foi possível consultar os ranks. Clique em Recarregar ranks antes de editar.';
  }
}

function bindRankButtons(scope) {
  scope.querySelectorAll('.edit-rank').forEach(button => button.addEventListener('click', () => {
    const hero = activeAccount.heroes.find(h => h.name === button.dataset.name && String(h.stars) === button.dataset.stars);
    if (hero) openRankForm(hero);
  }));
}

function openRankForm(hero) {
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
  document.querySelector('#rankConfirm').disabled = !ranksLoaded;
  document.querySelector('#rankFormStatus').textContent = ranksLoaded
    ? 'O próximo botão abre uma solicitação no GitHub. Entre como FernandoRS99 e clique em Create issue para confirmar. Só depois disso o rank será gravado.'
    : 'Aguarde a consulta dos ranks ou feche e clique em Recarregar ranks.';
  dialog.showModal();
}

function renderTop5() {
  const container = document.querySelector('#top5');
  if (!container) return;
  const candidates = [...(recommendations[activeAccount.id] || []), ...(recommendationReserves[activeAccount.id] || [])];
  const picks = candidates.filter(pick => {
    const hero = activeAccount.heroes.find(h => h.name === pick.name && h.stars === pick.stars);
    return hero && !readyForUse(hero);
  }).slice(0, 5);
  const ready = activeAccount.heroes.filter(readyForUse);
  const readyHtml = ready.length ? `<section class="ready-champions"><h3>Rank máximo confirmado</h3><p>Fora da fila de novos ranks. Para os 6★ desta seção, a ascensão também está confirmada.</p>${ready.map(hero=>`<div><strong>${escapeHtml(hero.name)} ${hero.stars}★</strong> · ${rankLabel(hero)} · ${evolutionLabel(hero)} <button class="edit-rank" data-name="${escapeHtml(hero.name)}" data-stars="${hero.stars}">Editar dados</button></div>`).join('')}</section>` : '';
  if (!picks.length) {
    container.innerHTML = `<div class="eyebrow">PRIORIDADES PARA HISTÓRIA</div><h2>Sem prioridades pendentes nesta seleção</h2><p class="top5-note">Informe os dados do elenco para revisar as prioridades. Campeões no rank máximo confirmado ficam fora da fila de novos ranks.</p>${readyHtml}`;
    bindRankButtons(container);
    return;
  }
  container.innerHTML = `<div class="top5-head"><div><div class="eyebrow">PRIORIDADES PARA HISTÓRIA</div><h2>Top 5 para evoluir</h2></div><div><button class="carousel-arrow" id="top5Prev" aria-label="Prioridades anteriores">←</button><button class="carousel-arrow" id="top5Next" aria-label="Próximas prioridades">→</button></div></div><p class="top5-note">Prioridades revisadas com os dados informados. Rank, despertar e ascensão são separados. Um 6★ em R5/5 só sai desta fila quando a ascensão estiver confirmada; confira o próximo passo em cada cartão.</p><div class="top5-track" id="top5Track" role="region" aria-label="Cinco prioridades de evolução" tabindex="0">${picks.map((pick, index) => {
    const hero = activeAccount.heroes.find(h => h.name === pick.name && h.stars === pick.stars);
    if (!hero) return '';
    const src = imageFor(hero);
    return `<article class="priority-card"><div class="priority-position">#${index+1}</div><img src="${escapeHtml(src)}" alt="${escapeHtml(hero.name)}"><h3>${escapeHtml(hero.name)} <span>${hero.stars}★</span></h3><strong class="priority-rank">${rankLabel(hero)}</strong><small class="evolution-status">${evolutionLabel(hero)}</small><strong class="next-action">${nextAction(hero)}</strong><p>${escapeHtml(pick.reason)}</p><small>${escapeHtml(hero.stars === 6 && currentRank(hero) >= rankMaximum(hero) ? (ascensionFor(hero) === 'no' ? 'Rank no máximo. A próxima evolução a avaliar é a ascensão.' : 'Rank no máximo. Informe a ascensão para revisar esta prioridade.') : pick.caveat)}</small><button class="edit-rank" data-name="${escapeHtml(hero.name)}" data-stars="${hero.stars}">Informar ou editar rank</button></article>`;
  }).join('')}</div>${readyHtml}<p class="recommendation-sources">Referências consultadas em 12/12/2026: ${recommendationSources.map(source=>`<a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.title}</a>`).join(' · ')}. Seleção adaptada ao seu elenco; avaliações de comunidade podem divergir.</p>`;
  const track = document.querySelector('#top5Track');
  document.querySelector('#top5Prev').addEventListener('click', () => track.scrollBy({left:-track.clientWidth,behavior:'smooth'}));
  document.querySelector('#top5Next').addEventListener('click', () => track.scrollBy({left:track.clientWidth,behavior:'smooth'}));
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
  const power = document.querySelector('#heroPower').value;
  if (power !== '') payload.power = Number(power);
  document.querySelector('#issueTitle').value = `[Rank MCOC] ${payload.accountId} / ${payload.name} ${payload.stars}★`;
  document.querySelector('#issueBody').value = `Confirmação de alteração permanente do roster.\n\nNão altere o bloco abaixo. Clique em **Create issue** para salvar.\n\n\`\`\`json\n${JSON.stringify(payload, null, 2)}\n\`\`\`\n\nA automação aceita somente solicitações da conta FernandoRS99. Após a confirmação, volte ao site e use Recarregar ranks.`;
  document.querySelector('#rankFormStatus').textContent = 'Confirme a solicitação na aba do GitHub. Esta tela ainda não confirma a gravação.';
});
