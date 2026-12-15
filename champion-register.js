let rosterLoaded = false;
const observedAdditions = {
  "accountId": "slimcrazy99",
  "date": "14/12/2026",
  "heroes": [
    {
      "name": "Senhor Fantástico",
      "stars": 7,
      "power": 16630
    },
    {
      "name": "Hulk Imortal",
      "stars": 7,
      "power": 18658
    },
    {
      "name": "Joe Fixit",
      "stars": 7,
      "power": 14760
    },
    {
      "name": "Ossos Cruzados",
      "stars": 7,
      "power": 15340
    },
    {
      "name": "Chee’ilth",
      "stars": 7,
      "power": 15170
    },
    {
      "name": "Korg",
      "stars": 7,
      "power": 15029
    },
    {
      "name": "Lobisomem na Noite",
      "stars": 7,
      "power": 15290
    },
    {
      "name": "Motoqueiro Fantasma (Reyes)",
      "stars": 7,
      "power": 14560
    },
    {
      "name": "Rino",
      "stars": 6,
      "power": 5633
    },
    {
      "name": "Homem-Aranha (clássico)",
      "stars": 6,
      "power": 5640
    },
    {
      "name": "Luke Cage",
      "stars": 6,
      "power": 5699
    },
    {
      "name": "Abominável",
      "stars": 6,
      "power": 5997
    },
    {
      "name": "M.O.D.O.K.",
      "stars": 6,
      "power": 6170
    },
    {
      "name": "O Supervisor",
      "stars": 6,
      "power": 6174
    },
    {
      "name": "Hulk Imortal",
      "stars": 6,
      "power": 6183
    },
    {
      "name": "Vácuo",
      "stars": 6,
      "power": 6191
    },
    {
      "name": "Electro",
      "stars": 6,
      "power": 6208
    },
    {
      "name": "Duende Verde (Estelar)",
      "stars": 6,
      "power": 6293
    },
    {
      "name": "Anti-Venom",
      "stars": 6,
      "power": 6400
    },
    {
      "name": "Homem-Formiga (clássico)",
      "stars": 6,
      "power": 6430
    },
    {
      "name": "Mulher-Hulk",
      "stars": 6,
      "power": 6466
    },
    {
      "name": "Alto Evolucionário",
      "stars": 6,
      "power": 6573
    },
    {
      "name": "Abominável (Imortal)",
      "stars": 6,
      "power": 6581
    },
    {
      "name": "Mancha",
      "stars": 6,
      "power": 6815
    },
    {
      "name": "Cassie Lang",
      "stars": 6,
      "power": 6853
    },
    {
      "name": "Jaqueta Amarela",
      "stars": 6,
      "power": null
    },
    {
      "name": "Daredevil (clássico)",
      "stars": 6,
      "power": 6010
    },
    {
      "name": "M’Baku",
      "stars": 6,
      "power": 6119
    },
    {
      "name": "Viúva Negra",
      "stars": 6,
      "power": 6204
    },
    {
      "name": "Karnak",
      "stars": 6,
      "power": 6225
    },
    {
      "name": "Hawkeye",
      "stars": 6,
      "power": 6236
    },
    {
      "name": "O Espancador",
      "stars": 6,
      "power": 6361
    },
    {
      "name": "Attuma",
      "stars": 6,
      "power": 6406
    },
    {
      "name": "Misty Knight",
      "stars": 6,
      "power": 6421
    },
    {
      "name": "Viúva Negra (Origem)",
      "stars": 6,
      "power": 6426
    },
    {
      "name": "Pantera Negra",
      "stars": 6,
      "power": 6441
    },
    {
      "name": "Ronin",
      "stars": 6,
      "power": 6489
    },
    {
      "name": "Barão Zemo",
      "stars": 6,
      "power": 6533
    },
    {
      "name": "Patriota",
      "stars": 6,
      "power": 6813
    },
    {
      "name": "Garota Esquilo",
      "stars": 6,
      "power": 6862
    },
    {
      "name": "Mantis",
      "stars": 6,
      "power": 6865
    },
    {
      "name": "Yelena Belova",
      "stars": 6,
      "power": 7050
    },
    {
      "name": "Colossus",
      "stars": 6,
      "power": 6203
    },
    {
      "name": "Samurai de Prata",
      "stars": 6,
      "power": 6212
    },
    {
      "name": "Vampira",
      "stars": 6,
      "power": 6260
    },
    {
      "name": "Gentil",
      "stars": 6,
      "power": 6298
    },
    {
      "name": "Bispo",
      "stars": 6,
      "power": 6341
    },
    {
      "name": "Groxo",
      "stars": 6,
      "power": 6341
    },
    {
      "name": "Cassandra Nova",
      "stars": 6,
      "power": 6481
    },
    {
      "name": "Pixie",
      "stars": 6,
      "power": 6513
    },
    {
      "name": "Sauron",
      "stars": 6,
      "power": 6583
    },
    {
      "name": "Senhor Sinistro",
      "stars": 6,
      "power": 6798
    },
    {
      "name": "Cable",
      "stars": 6,
      "power": 6858
    },
    {
      "name": "Homem de Gelo",
      "stars": 6,
      "power": 6861
    },
    {
      "name": "Capitã Marvel",
      "stars": 6,
      "power": 6002
    },
    {
      "name": "Venom",
      "stars": 6,
      "power": 6065
    },
    {
      "name": "Andarilho dos Céus",
      "stars": 6,
      "power": 6210
    },
    {
      "name": "Carnificina",
      "stars": 6,
      "power": 6228
    },
    {
      "name": "Medusa",
      "stars": 6,
      "power": 6229
    },
    {
      "name": "Sersi",
      "stars": 6,
      "power": 6253
    },
    {
      "name": "Ikaris",
      "stars": 6,
      "power": 6348
    },
    {
      "name": "Angela",
      "stars": 6,
      "power": 6379
    },
    {
      "name": "O Serpente",
      "stars": 6,
      "power": 6471
    },
    {
      "name": "Gorr",
      "stars": 6,
      "power": 6473
    },
    {
      "name": "Hulkling",
      "stars": 6,
      "power": 6485
    },
    {
      "name": "Groot",
      "stars": 6,
      "power": 6492
    },
    {
      "name": "Raio Negro",
      "stars": 6,
      "power": 6510
    },
    {
      "name": "Thor",
      "stars": 6,
      "power": 6669
    },
    {
      "name": "Hela",
      "stars": 6,
      "power": 6831
    },
    {
      "name": "Patriota de Ferro",
      "stars": 6,
      "power": 6093
    },
    {
      "name": "Warlock",
      "stars": 6,
      "power": 6290
    },
    {
      "name": "Sentinela",
      "stars": 6,
      "power": 6302
    },
    {
      "name": "Fantasma",
      "stars": 6,
      "power": 6334
    },
    {
      "name": "Peni Parker",
      "stars": 6,
      "power": 6398
    },
    {
      "name": "Visão (Era de Ultron)",
      "stars": 6,
      "power": 6418
    },
    {
      "name": "Homem de Ferro",
      "stars": 6,
      "power": 6486
    },
    {
      "name": "Guillotine 2099",
      "stars": 6,
      "power": 6528
    },
    {
      "name": "Caveira Vermelha",
      "stars": 6,
      "power": 6758
    },
    {
      "name": "Homem-Psíquico",
      "stars": 6,
      "power": 6827
    },
    {
      "name": "Fanático",
      "stars": 6,
      "power": 5735
    },
    {
      "name": "Doutor Estranho",
      "stars": 6,
      "power": 6237
    },
    {
      "name": "Longshot",
      "stars": 6,
      "power": 6328
    },
    {
      "name": "Motoqueiro Fantasma",
      "stars": 6,
      "power": 6330
    },
    {
      "name": "O Destruidor",
      "stars": 6,
      "power": 6357
    },
    {
      "name": "Wong",
      "stars": 6,
      "power": 6363
    },
    {
      "name": "Lobisomem na Noite",
      "stars": 6,
      "power": 6403
    },
    {
      "name": "Encantor",
      "stars": 6,
      "power": 6420
    },
    {
      "name": "Blade (Forjado)",
      "stars": 6,
      "power": 6427
    },
    {
      "name": "Isofina",
      "stars": 6,
      "power": 6450
    },
    {
      "name": "Thor (Jane Foster)",
      "stars": 6,
      "power": 6491
    },
    {
      "name": "Feiticeira Escarlate",
      "stars": 6,
      "power": 6502
    },
    {
      "name": "Dormammu",
      "stars": 6,
      "power": 6536
    },
    {
      "name": "Madelyne Pryor",
      "stars": 6,
      "power": 6538
    },
    {
      "name": "Viúva Negra (Clarividente)",
      "stars": 6,
      "power": 6579
    },
    {
      "name": "Punho de Ferro",
      "stars": 6,
      "power": 6581
    },
    {
      "name": "Rintrah",
      "stars": 6,
      "power": 6668
    },
    {
      "name": "Homem-Aranha (Pavitr Prabhakar)",
      "stars": 6,
      "power": 6669
    },
    {
      "name": "Homem-Aranha (Supremo)",
      "stars": 6,
      "power": 6678
    },
    {
      "name": "Homem-Dragão",
      "stars": 6,
      "power": 6753
    },
    {
      "name": "Nico Minoru",
      "stars": 6,
      "power": 6815
    },
    {
      "name": "América Chavez",
      "stars": 6,
      "power": 6868
    }
  ],
  "powerCorrections": [
    {
      "name": "Hulk",
      "stars": 7,
      "power": 14920
    },
    {
      "name": "Homem-Formiga",
      "stars": 6,
      "power": 13250,
      "portrait": "assets/portraits/antman_future.png"
    }
  ]
};
const pendingAdditions = (stars = null) => activeAccount.id === observedAdditions.accountId
  ? observedAdditions.heroes.filter(hero => (!stars || hero.stars === stars) && !activeAccount.heroes.some(h => normalize(h.name) === normalize(canonicalRosterName(hero.name, activeAccount.id)) && h.stars === hero.stars)) : [];

async function refreshRoster() {
  const url = location.hostname.endsWith('github.io')
    ? 'https://raw.githubusercontent.com/FernandoRS99/MCOC-Rosters/main/rosters.js' : 'rosters.js';
  const response = await fetch(`${url}?updated=${Date.now()}`, {cache:'no-store', signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw Error(`Roster HTTP ${response.status}`);
  const source = await response.text();
  const data = JSON.parse(source.replace(/^\s*const accounts\s*=\s*/, '').replace(/;\s*$/, ''));
  if (!Array.isArray(data) || data.length !== accounts.length ||
      data.some(a => !accounts.some(old => old.id === a.id) || !Array.isArray(a.heroes))) throw Error('Roster inválido');
  const changed = JSON.stringify(data) !== JSON.stringify(accounts);
  if (changed) {
    const id = activeAccount.id;
    accounts.splice(0, accounts.length, ...data);
    activeAccount = accounts.find(a => a.id === id);
    renderNav(); renderProfile(); renderTop5(); renderRoster();
  }
  rosterLoaded = true;
}

function openChampionForm(batch = false) {
  if (location.hostname.endsWith('github.io')) return;
  const dialog = document.querySelector('#championDialog');
  const form = document.querySelector('#championForm');
  form.reset();
  form.dataset.account = activeAccount.id;
  form.dataset.printImport = 'no';
  form.dataset.batch = batch ? 'yes' : 'no';
  form.dataset.reviewStars = batch ? String(batch) : '';
  document.querySelector('#championDialogTitle').textContent = `Cadastrar campeão · ${activeAccount.name}`;
  document.querySelector('#championSingle').hidden = batch;
  document.querySelector('#newChampionName').required = !batch;
  document.querySelector('#championBatch').hidden = !batch;
  const allPending = pendingAdditions(batch || null);
  const pending = allPending.slice(0, 30);
  document.querySelector('#championBatch').innerHTML = batch ? `<p>Lidos na tela do jogo em ${observedAdditions.date}. Este lote contém ${pending.length} de ${allPending.length} pendentes de ${batch}★. Confira os nomes, variantes, estrelas e PIs antes de confirmar.</p><ul>${pending.map(h=>`<li>${escapeHtml(h.name)} · ${h.stars}★ · PI ${(h.power ? h.power.toLocaleString('pt-BR') : 'a informar')}</li>`).join('')}</ul><p>${batch === 7 ? 'Correção incluída: Hulk clássico 7★, PI 14.920. O PI 18.658 pertence ao Hulk Imortal.' : 'Correção incluída: o Homem-Formiga 6★ de PI 13.250 já cadastrado é a versão Futuro (tecnológica); o clássico de PI 6.430 tem registro separado.'} Edições já confirmadas em ranks.json continuam tendo precedência.</p><p>Após confirmar este lote e recarregar os dados, o próximo lote ficará disponível.</p>` : '';
  const names = [...new Set(accounts.flatMap(a=>a.heroes.map(h=>h.name)))].sort((a,b)=>a.localeCompare(b,'en'));
  document.querySelector('#championNames').innerHTML = names.map(name=>`<option value="${escapeHtml(name)}"></option>`).join('');
  document.querySelector('#championSubmit').disabled = !rosterLoaded || (batch && !pending.length);
  document.querySelector('#championFormStatus').textContent = rosterLoaded
    ? 'Confira a conta no título. O próximo botão abre o GitHub; somente Create issue confirma a gravação.'
    : 'Aguarde a consulta do elenco. Feche e clique em Recarregar dados antes de cadastrar.';
  dialog.showModal();
}

function championPayload(form) {
  if (!rosterLoaded) throw Error('Aguarde a consulta do elenco.');
  const account = accounts.find(a=>a.id === form.dataset.account);
  if (!account) throw Error('Conta inválida.');
  if (form.dataset.printImport === 'yes') return printImportPayload(form);
  let heroes;
  if (form.dataset.batch === 'yes') {
    if (account.id !== observedAdditions.accountId) throw Error('Conta da revisão inválida.');
    const stars = Number(form.dataset.reviewStars);
    heroes = observedAdditions.heroes.filter(hero=>hero.stars===stars && !account.heroes.some(h=>normalize(h.name)===normalize(canonicalRosterName(hero.name, account.id)) && h.stars===hero.stars)).slice(0,30)
      .map(hero=>({...hero,name:canonicalRosterName(hero.name, account.id)}));
  } else {
    let name = document.querySelector('#newChampionName').value.trim();
    const known = accounts.flatMap(a=>a.heroes.map(h=>h.name)).find(n=>normalize(n)===normalize(name));
    name = known || name;
    const stars = Number(document.querySelector('#newChampionStars').value);
    const powerValue = document.querySelector('#newChampionPower').value;
    if (name.length < 2 || name.length > 80 || /[<>|\p{C}]/u.test(name) || !normalize(name)) throw Error('Informe um nome válido e diferencie a variante do campeão.');
    if (![6,7].includes(stars)) throw Error('Selecione 6 ou 7 estrelas.');
    const power = powerValue === '' ? null : Number(powerValue);
    if (power !== null && (!Number.isInteger(power) || power < 1 || power > 9999999)) throw Error('Informe um PI inteiro positivo ou deixe em branco.');
    if (account.heroes.some(h=>normalize(h.name)===normalize(name) && h.stars===stars)) throw Error('Este campeão já está nesta conta e raridade. Use o botão de edição dele.');
    heroes = [{name,stars,power}];
  }
  if (!heroes.length) throw Error('Todos os campeões desta revisão já estão cadastrados.');
  const payload = {accountId:account.id, heroes};
  if (form.dataset.batch === 'yes') payload.powerCorrections = observedAdditions.powerCorrections.filter(h=>h.stars===Number(form.dataset.reviewStars));
  return payload;
}

document.querySelector('#championCancel').addEventListener('click',()=>document.querySelector('#championDialog').close());
document.querySelector('#championForm').addEventListener('submit',event=>{
  const form = event.currentTarget;
  try {
    if (!form.reportValidity()) {event.preventDefault(); return;}
    const payload = championPayload(form);
    document.querySelector('#championIssueTitle').value = `[Cadastro MCOC] ${payload.accountId} / ${payload.heroes.length} campeão(ões)`;
    document.querySelector('#championIssueBody').value = `Confirmação de cadastro permanente. Conta: ${payload.accountId}.\n\nConfira o bloco e clique em **Create issue** para confirmar como FernandoRS99.\n\n\`\`\`json\n${JSON.stringify(payload)}\n\`\`\`\n\nApós a automação concluir, volte ao site e clique em Recarregar dados. Rank, nível, despertar e ascensão não são inferidos pelo PI.`;
    document.querySelector('#championFormStatus').textContent = 'Aguardando sua confirmação no GitHub. O cadastro ainda não foi gravado.';
  } catch (error) {
    event.preventDefault();
    document.querySelector('#championFormStatus').textContent = error.message;
  }
});
