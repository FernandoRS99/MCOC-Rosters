let printImport = null;
let printImportBatch = [];

function validatePrintImport(data, accountId) {
  if (!data || data.schemaVersion !== 1 || data.reviewed !== true) throw Error('Abra a revisão do parser, confira os cartões e exporte a seleção revisada.');
  if (data.accountId !== accountId) throw Error('O arquivo pertence a outra conta. Selecione a conta correta no site antes de importar.');
  if (!Array.isArray(data.heroes) || !data.heroes.length || data.heroes.length > 500) throw Error('O arquivo deve ter de 1 a 500 campeões revisados.');
  const seen = new Set();
  return data.heroes.map(hero => {
    if (!hero || typeof hero.name !== 'string') throw Error('Campeão inválido no arquivo.');
    const name = hero.name.trim(), stars = hero.stars, power = hero.power ?? null;
    if (name.length < 2 || name.length > 80 || /[<>|\p{C}]/u.test(name) || !normalize(name) || ![6,7].includes(stars) ||
        power !== null && (!Number.isInteger(power) || power < 1 || power > 9999999)) throw Error(`Confira nome, estrelas e PI: ${name}.`);
    const key = `${normalize(name)}|${stars}`;
    if (seen.has(key)) throw Error(`Campeão repetido: ${name} ${stars}★. Confira as variantes na revisão.`);
    seen.add(key);
    // Screenshot metadata never becomes rank, level, awakening or ascension.
    return {name, stars, power};
  });
}

function printImportGroups() {
  if (!printImport || printImport.accountId !== activeAccount.id) throw Error('Importação de outra conta. Selecione o arquivo novamente.');
  const existing = [], additions = [];
  for (const hero of printImport.heroes) {
    const saved = activeAccount.heroes.find(h => normalize(h.name) === normalize(hero.name) && h.stars === hero.stars);
    if (saved) existing.push({hero:saved, suggested:hero.power});
    else additions.push(hero);
  }
  // Keep the GitHub form URL within a conservative length, even for long names.
  const batch = [];
  for (const hero of additions.slice(0,30)) {
    const proposed = [...batch, hero];
    const body = new URLSearchParams({body:JSON.stringify({accountId:activeAccount.id,heroes:proposed})}).toString();
    if (body.length > 4500) break;
    batch.push(hero);
  }
  return {existing, additions, batch};
}

function openPrintImport() {
  const groups = printImportGroups();
  printImportBatch = groups.batch.map(hero=>({...hero}));
  openChampionForm();
  const form = document.querySelector('#championForm');
  form.dataset.printImport = 'yes';
  document.querySelector('#championDialogTitle').textContent = `Importar prints · ${activeAccount.name}`;
  document.querySelector('#championSingle').hidden = true;
  document.querySelector('#newChampionName').required = false;
  const preview = document.querySelector('#championBatch');
  preview.hidden = false;
  const pi = value => value == null ? 'a informar' : value.toLocaleString('pt-BR');
  const changes = groups.existing.filter(item => item.suggested !== null && item.suggested !== powerFor(item.hero));
  preview.innerHTML = `<p>${groups.additions.length} novos campeões; ${groups.existing.length} já cadastrados. Este lote cadastra ${groups.batch.length} novos.</p><ul>${groups.batch.map(h=>`<li>${escapeHtml(h.name)} · ${h.stars}★ · PI ${pi(h.power)}</li>`).join('')}</ul><p>Após confirmar o lote no GitHub, recarregue os dados e importe o mesmo arquivo para continuar. Campeões existentes não são duplicados.</p>${changes.length ? `<h3>PIs diferentes dos registros atuais</h3><p>Confira as sugestões abaixo. Cada botão abre a edição do campeão com o PI sugerido; os demais campos continuam como estavam. A confirmação no GitHub é individual.</p><ul>${changes.map((item,i)=>`<li>${escapeHtml(item.hero.name)} · ${item.hero.stars}★ · ${pi(powerFor(item.hero))} → ${pi(item.suggested)} <button type="button" data-import-pi="${i}">Revisar PI</button></li>`).join('')}</ul>` : ''}`;
  preview.querySelectorAll('[data-import-pi]').forEach(button => button.addEventListener('click',()=>{
    const item = changes[Number(button.dataset.importPi)];
    document.querySelector('#championDialog').close();
    openRankForm(item.hero);
    document.querySelector('#heroPower').value = item.suggested;
    document.querySelector('#rankFormStatus').textContent = 'PI sugerido pela leitura revisada. Confira o valor e os demais dados antes de confirmar no GitHub.';
  }));
  document.querySelector('#championSubmit').disabled = !rosterLoaded || !groups.batch.length;
  document.querySelector('#championFormStatus').textContent = groups.batch.length
    ? 'Confira o lote. Somente Create issue no GitHub confirma os novos cadastros.'
    : 'Nenhum novo cadastro neste arquivo. Use Revisar PI para conferir alterações nos campeões existentes.';
}

function printImportPayload(form) {
  if (!printImport || form.dataset.account !== printImport.accountId || activeAccount.id !== printImport.accountId) throw Error('Conta da importação mudou. Selecione o arquivo novamente.');
  // Background sync may remove duplicates, but must not add unseen rows to a reviewed lot.
  const batch = printImportBatch.filter(hero=>!activeAccount.heroes.some(saved=>normalize(saved.name)===normalize(hero.name) && saved.stars===hero.stars));
  if (!batch.length) throw Error('Os campeões selecionados já estão cadastrados.');
  return {accountId:printImport.accountId, heroes:batch};
}

document.querySelector('#printImportFile').addEventListener('change', async event=>{
  const input = event.currentTarget, file = input.files?.[0], accountId = activeAccount.id;
  input.value = '';
  if (!file) return;
  const status = document.querySelector('#printImportStatus');
  try {
    if (file.size > 2_000_000) throw Error('Selecione o JSON revisado do parser, com até 2 MB.');
    const heroes = validatePrintImport(JSON.parse(await file.text()), accountId);
    status.textContent = 'Conferindo o elenco atual…';
    await refreshRoster();
    if (activeAccount.id !== accountId) throw Error('A conta mudou durante a leitura. Importe novamente na conta correta.');
    printImport = {accountId, heroes};
    openPrintImport();
    status.textContent = 'Arquivo carregado para revisão. Nada foi gravado.';
  } catch (error) {status.textContent = error.message;}
});
