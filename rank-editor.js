let permanentRanks = {version:1, records:{}};
let ranksLoaded = false;
const rankKey = (accountId, hero) => `${accountId}|${hero.name}|${hero.stars ?? 'unknown'}`;
const rankFor = hero => permanentRanks.records[rankKey(activeAccount.id, hero)];
const rankLabel = hero => {
  const saved = rankFor(hero);
  if (saved) return saved.rank ? `R${saved.rank}` : 'Rank não informado';
  return hero.observedRank ? `R${hero.observedRank.rank}/${hero.observedRank.maximum} · perfil enviado` : 'Rank não informado';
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
    renderTop5(); renderCards();
    if (status) status.textContent = 'Ranks consultados no arquivo permanente. Para editar, confirme sua alteração no GitHub.';
  } catch {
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
  document.querySelector('#rankConfirm').disabled = !ranksLoaded;
  document.querySelector('#rankFormStatus').textContent = ranksLoaded
    ? 'O próximo botão abre uma solicitação no GitHub. Entre como FernandoRS99 e clique em Create issue para confirmar. Só depois disso o rank será gravado.'
    : 'Aguarde a consulta dos ranks ou feche e clique em Recarregar ranks.';
  dialog.showModal();
}

function renderTop5() {
  const container = document.querySelector('#top5');
  if (!container) return;
  const picks = recommendations[activeAccount.id] || [];
  if (!picks.length) {
    container.innerHTML = '<div class="eyebrow">PRIORIDADES PARA HISTÓRIA</div><h2>Top 5 aguardando elenco</h2><p class="top5-note">O perfil já está registrado. As recomendações serão incluídas após conferir os prints de 7★ e 6★ desta conta.</p>';
    return;
  }
  container.innerHTML = `<div class="top5-head"><div><div class="eyebrow">PRIORIDADES PARA HISTÓRIA</div><h2>Top 5 para evoluir</h2></div><div><button class="carousel-arrow" id="top5Prev" aria-label="Prioridades anteriores">←</button><button class="carousel-arrow" id="top5Next" aria-label="Próximas prioridades">→</button></div></div><p class="top5-note">Seleção inicial para esta conta. A ordem é provisória: informe rank e despertar antes de investir. Prefira a versão 7★ do campeão; considere 6★ quando ela não estiver no elenco.</p><div class="top5-track" id="top5Track" role="region" aria-label="Cinco prioridades de evolução" tabindex="0">${picks.map((pick, index) => {
    const hero = activeAccount.heroes.find(h => h.name === pick.name && h.stars === pick.stars);
    if (!hero) return '';
    const src = imageFor(hero);
    return `<article class="priority-card"><div class="priority-position">#${index+1}</div><img src="${escapeHtml(src)}" alt="${escapeHtml(hero.name)}"><h3>${escapeHtml(hero.name)} <span>${hero.stars}★</span></h3><strong class="priority-rank">${rankLabel(hero)}</strong><p>${escapeHtml(pick.reason)}</p><small>${escapeHtml(pick.caveat)}</small><button class="edit-rank" data-name="${escapeHtml(hero.name)}" data-stars="${hero.stars}">Informar ou editar rank</button></article>`;
  }).join('')}</div><p class="recommendation-sources">Referências consultadas em 12/12/2026: ${recommendationSources.map(source=>`<a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.title}</a>`).join(' · ')}. Seleção adaptada ao seu elenco; avaliações de comunidade podem divergir.</p>`;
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
  document.querySelector('#issueTitle').value = `[Rank MCOC] ${payload.accountId} / ${payload.name} ${payload.stars}★`;
  document.querySelector('#issueBody').value = `Confirmação de alteração permanente do roster.\n\nNão altere o bloco abaixo. Clique em **Create issue** para salvar.\n\n\`\`\`json\n${JSON.stringify(payload, null, 2)}\n\`\`\`\n\nA automação aceita somente solicitações da conta FernandoRS99. Após a confirmação, volte ao site e use Recarregar ranks.`;
  document.querySelector('#rankFormStatus').textContent = 'Confirme a solicitação na aba do GitHub. Esta tela ainda não confirma a gravação.';
});
