# Recomendações da slimcrazy99 — revisão de 14/12/2026

Objetivo: prioridades de desenvolvimento para história. O elenco passou de 157 para 258 registros após as confirmações das issues #66–#70: 51 campeões 7★ e 207 de 6★.

O Top 5 mantém Jean Grey, Conde Nefaria e Bastião, todos 7★. Chee’ilth 7★ e Lobisomem na Noite 7★ ocupam provisoriamente as vagas anteriores de Fóton e Wiccano. A proposta amplia as classes e as ferramentas disponíveis; não declara que os substitutos são superiores em toda missão.

Chee’ilth acrescenta Cleanse, Tranquilizar e sangramentos. Comparar seu rank, despertar e uso no caminho com Yelena Belova 7★, já presente no elenco. Lobisomem entra como candidato místico a comparar com Wiccano, dependendo dos nós e da prática do jogador. Ranks, níveis e despertar não foram inferidos do PI dos prints nem alterados por esta revisão.

Yelena Belova, Porco-Aranha, Fóton e Wiccano, todos 7★, permanecem como reservas, seguidos das alternativas cósmicas 6★ anteriores. A reserva preenche vagas quando a interface considera uma prioridade concluída; não significa que se deva gastar materiais na ordem da lista sem conferir a missão.

A seleção inicial foi uma curadoria do projeto. A regra automática posterior usa as fontes e os limites descritos abaixo. Fontes consultadas em 14/12/2026:

- [ChampSidekick — missões](https://champsidekick.com/tier-list/questing/): referência por modo; suas classificações não substituem os ranks e as necessidades da conta.
- [MCOC Champ Guides — ataque e defesa](https://mcocchampguides.com/tier-list): comparação adicional, com classificações diferentes da primeira fonte.
- [Kabam — avaliação de Chee’ilth](https://forums.playcontestofchampions.com/en/discussion/363592/balance-update-kushala-and-cheelth): utilidade de Cleanse e Tranquilizar.
- [MCOCHUB — Yelena Belova](https://mcochub.insaneskull.com/champions/yelenabelova): referência de habilidades, despertar e nível de habilidade.

O usuário edita os dados dos campeões no aplicativo local; o Pages reproduz a vitrine. A seleção editorial e as reservas ficam em `recommendations.js`; o catálogo de consenso pode inserir automaticamente um 7★ elegível. Não há formulário de curadoria no site nesta versão.

## Guias, tiers e revisão mensal — 14/12/2026

- `champion-guides.js` contém uso, rotação curta, fonte individual e o tier de **missões** para os 20 campeões distintos que apareciam nos Top 5 das cinco contas na revisão anterior. O guia pertence ao campeão/variante e é compartilhado entre contas; PI, rank, despertar e ascensão continuam separados por conta e raridade. Senhor Fantástico (Vitorioso) também tem guia e tier A, mas não tem pontuação de consenso aprovada no catálogo para entrada automática.
- A referência principal para tiers de missão é o [ChampSidekick](https://champsidekick.com/tier-list/questing/), atualizado em 09/12/2026 para a versão 59.1, cobrindo 338 campeões. A lista é por modo de jogo; não equivale a uma ordem universal de investimento. [MCOC Champ Guides](https://mcocchampguides.com/tier-list) e [MCOC.app](https://mcoc.app/) são comparações adicionais. As rotações resumem os guias individuais do MCOC Champ Guides; conferir a página vinculada antes de aplicar em nós especiais.
- `recommendation-roster-snapshot.js` guarda as chaves nome+estrelas dos 522 registros presentes nas cinco contas nesta revisão. No app local, um cadastro posterior aparece em **Top 5 para revisar**, com o tier se já houver mapeamento. O aviso também aparece quando as fontes têm 35 dias ou mais. O Pages só exibe as recomendações e guias, sem cadastro.
- A partir de 15/12/2026, `top-tier-catalog.json` guarda os dez primeiros do consenso MCOC.app em cada classe, inclusive campeões ainda não possuídos, com tier de missões do ChampSidekick e pontuação agregada de Lagacy, MetalSonicDude e Seatin conforme as avaliações disponíveis para cada campeão. A planilha de dezembro do Seatin está vinculada no arquivo. A posição no catálogo reproduz a lista de consenso, mas candidatos empatados na mesma nota não têm uma ordem objetiva de força.
- O Top 5 cruza o catálogo com os 7★ que pertencem à conta. Um campeão só pode disputar a entrada automática se for tier S/A de missões **e** tiver consenso de pelo menos 88/100. Candidatos concluídos saem da fila; as recomendações e reservas anteriores preenchem as demais vagas. Entre candidatos com a mesma nota, a ordem editorial existente prevalece. PI não entra na pontuação. O cadastro local refaz a seleção após atualizar o elenco; o Pages reproduz a mesma seleção após publicar os dados.
- Quando um candidato automático não tem rotação individual conferida em `champion-guides.js`, o cartão mostra os links das fontes e marca a rotação como pendente. Não inventar uma sequência de golpes. Revisar o catálogo e os guias quando as fontes mudarem, sobretudo se um campeão novo ainda não tiver consenso.
- Após a primeira prévia, os três novos participantes dos Top 5 locais — Ossos Cruzados, Senhor Sinistro e Pantera Negra (Guerra Civil) — receberam uso e rotação resumidos dos respectivos guias individuais do MCOC Champ Guides em 15/12/2026.
- O selo no canto inferior esquerdo do retrato do Top 5 mostra somente o número da nota publicada pelo MCOC.app, na escala de 0 a 100; quando não há mapeamento, mostra “—”. É avaliação da comunidade, separada do PI do jogo e do número da prioridade. O aviso de novos campeões mostra a mesma nota e só pede revisão quando o novo registro atende aos critérios automáticos ou as fontes estão vencidas.
- Senhor Fantástico (Vitorioso) tem 60/100 na avaliação disponível em 15/12/2026, dada por apenas 1 dos 3 criadores acompanhados pelo MCOC.app. O tier A para missões do ChampSidekick usa outro critério. Os 60 pontos não alcançam os 88 exigidos para entrada automática; a nota ainda pode mudar quando os demais criadores o avaliarem. Referências: https://mcoc.app/champions/victorious-reed e https://champsidekick.com/tier-list/questing/.
