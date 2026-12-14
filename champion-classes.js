// Catálogo explícito, compartilhado com a API local.
const championClassByName = championClassCatalog.champions;
const championClassByPortrait = championClassCatalog.portraits;
const championClassOptions = championClassCatalog.classes;
function classFor(hero) {
  if (championClassOptions.some(option => option.id === hero.classId)) return hero.classId;
  const portrait = hero.portrait?.split('/').pop().replace(/\.png$/i,'');
  return championClassByPortrait[portrait] || championClassByName[hero.name] || 'unknown';
}
function classSymbol(id, accessible = true) {
  const option = championClassOptions.find(option => option.id === id) || championClassOptions.at(-1);
  return `<span class="class-symbol class-${option.id}"${accessible ? ` role="img" aria-label="Classe: ${option.name}" title="Classe: ${option.name}"` : ' aria-hidden="true"'}><img src="assets/classes/${option.id}.svg" alt="" aria-hidden="true" width="30" height="30"></span>`;
}
function matchesRosterFilters(hero, search, rarity, classes) {
  return normalize(hero.name).includes(normalize(search)) &&
    (rarity === 'all' || String(hero.stars ?? 'unknown') === rarity) &&
    (!classes.size || classes.has(classFor(hero)));
}
