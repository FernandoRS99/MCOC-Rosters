# Recomendações da slimcrazy99 — revisão de 14/12/2026

Objetivo: prioridades de desenvolvimento para história. O elenco passou de 157 para 258 registros após as confirmações das issues #66–#70: 51 campeões 7★ e 207 de 6★.

O Top 5 mantém Jean Grey, Conde Nefaria e Bastião, todos 7★. Chee’ilth 7★ e Lobisomem na Noite 7★ ocupam provisoriamente as vagas anteriores de Fóton e Wiccano. A proposta amplia as classes e as ferramentas disponíveis; não declara que os substitutos são superiores em toda missão.

Chee’ilth acrescenta Cleanse, Tranquilizar e sangramentos. Comparar seu rank, despertar e uso no caminho com Yelena Belova 7★, já presente no elenco. Lobisomem entra como candidato místico a comparar com Wiccano, dependendo dos nós e da prática do jogador. Ranks, níveis e despertar não foram inferidos do PI dos prints nem alterados por esta revisão.

Yelena Belova, Porco-Aranha, Fóton e Wiccano, todos 7★, permanecem como reservas, seguidos das alternativas cósmicas 6★ anteriores. A reserva preenche vagas quando a interface considera uma prioridade concluída; não significa que se deva gastar materiais na ordem da lista sem conferir a missão.

A escolha é curadoria do projeto, não um cálculo automático nem a transcrição de uma tier list. Fontes consultadas em 14/12/2026:

- [ChampSidekick — missões](https://champsidekick.com/tier-list/questing/): referência por modo; suas classificações não substituem os ranks e as necessidades da conta.
- [MCOC Champ Guides — ataque e defesa](https://mcocchampguides.com/tier-list): comparação adicional, com classificações diferentes da primeira fonte.
- [Kabam — avaliação de Chee’ilth](https://forums.playcontestofchampions.com/en/discussion/363592/balance-update-kushala-and-cheelth): utilidade de Cleanse e Tranquilizar.
- [MCOCHUB — Yelena Belova](https://mcochub.insaneskull.com/champions/yelenabelova): referência de habilidades, despertar e nível de habilidade.

O usuário edita os dados dos campeões no aplicativo local; o Pages reproduz a vitrine. Escolha dos cinco nomes, ordem, motivos e reservas continuam configurados em `recommendations.js`; não há formulário de curadoria no site nesta versão.

## Guias, tiers e revisão mensal — 14/12/2026

- `champion-guides.js` contém uso, rotação curta, fonte individual e o tier de **missões** para os 20 campeões distintos que aparecem nos Top 5 das cinco contas. O guia pertence ao campeão/variante e é compartilhado entre contas; PI, rank, despertar e ascensão continuam separados por conta e raridade. Senhor Fantástico (Vitorioso), cadastrado depois, também tem guia e tier A preparados para o caso de entrar no Top 5; sua inclusão não muda a seleção automaticamente.
- A referência principal para tiers de missão é o [ChampSidekick](https://champsidekick.com/tier-list/questing/), atualizado em 09/12/2026 para a versão 59.1, cobrindo 338 campeões. A lista é por modo de jogo; não equivale a uma ordem universal de investimento. [MCOC Champ Guides](https://mcocchampguides.com/tier-list) e [MCOC.app](https://mcoc.app/) são comparações adicionais. As rotações resumem os guias individuais do MCOC Champ Guides; conferir a página vinculada antes de aplicar em nós especiais.
- `recommendation-roster-snapshot.js` guarda as chaves nome+estrelas dos 522 registros presentes nas cinco contas nesta revisão. No app local, um cadastro posterior aparece em **Top 5 para revisar**, com o tier se já houver mapeamento. O aviso também aparece quando as fontes têm 35 dias ou mais. O Pages só exibe as recomendações e guias, sem cadastro.
- O cadastro de um campeão **não altera a seleção automaticamente**: a tier list não conhece o custo dos materiais, o rank da conta, o modo ou o nó. Na revisão, conferir o novo campeão e a atualização mensal das fontes, incluir seu guia/tier e reavaliar `recommendations.js` e reservas. Depois de revisar, atualizar a data e o snapshot. A versão pública muda apenas após publicar o código e os dados.
