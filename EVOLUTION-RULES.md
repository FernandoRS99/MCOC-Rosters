# Regras de evolução verificadas — 12/12/2026

## Nível e rank

6★: R1/25, R2/35, R3/45, R4/55, R5/65. 7★: mesmos limites até R5, com R6/75 como limite estrutural. Os primeiros ranks e R5/65 também estão visíveis nos prints dos perfis enviados. Referência adicional de R4/55 e R6/75: [CereBro — dados de inimigos do jogo](https://cerebro-bot.com/quests/towers/class_skill?block=87&modifier=avx_hp_pct3000) e [Doom Tower](https://cerebro-bot.com/quests/towers/event_castellan_5).

O máximo de nível pode ser calculado; o nível atual não pode ser deduzido de PI ou rank. Acesso a materiais é diferente de limite estrutural. Ao alterar rank no formulário, apagar o campo nível, sem presumir que ficou em 1 ou já no máximo.

## Ascensão

6★ usa ascensão única. 7★ usa Ascensão+ com níveis e liberação por campeão. A fonte de lançamento anunciou 11 níveis e liberou dois, mas foi superada pela atualização de setembro, com teto anunciado A6. O comunicado oficial de 4 de dezembro ainda fala em chegada de A3/A4 e em materiais específicos. Não confundir teto anunciado com nível atualmente disponível para qualquer campeão.

- [Anúncio de lançamento, com imagens dos grupos](https://forums.playcontestofchampions.com/en/discussion/411731/everything-about-7-star-ascension-so-far)
- [Resumo de setembro, com revisão para A6](https://forums.playcontestofchampions.com/en/discussion/418879/stream-recap-september-4-2026)
- [Comunicado oficial de 4 de dezembro](https://playcontestofchampions.com/news/december-4th-livestream-summary/)
- [Shuri Ascension Chase](https://playcontestofchampions.com/events/)
- [Resumo da transmissão de novembro](https://forums.playcontestofchampions.com/en/discussion/420432/stream-recap-november-2-2026/p1)

O mapa positivo em game-rules.js registra somente os campeões encontrados nessas fontes e imagens; não é um catálogo exaustivo de todos os eventos. Ausência de confirmação é unknown, não no. A presença de um campeão no grupo não significa que a cópia possuída pelo usuário já tenha sido ascendida.

## Retrato

[First Appearance Champion Portraits — suporte oficial Kabam](https://help.kabamsupport.com/hc/en-us/articles/44256413933339-First-Appearance-Champion-Portraits): retratos colecionáveis cosméticos que substituem a imagem padrão. Registrar o tipo de retrato independentemente de rank, nível, despertar e ascensão. Não afirmar ascensão pela imagem, nem fabricar a arte especial quando só existe retrato padrão no site. A UI identifica o tipo informado e pode manter a arte padrão.

## Persistência e compatibilidade

Campos opcionais novos: level, ascensionLevel e portraitVariant. Os 7★ usam ascensionLevel (A0–A6); ascended continua reservado ao modelo sim/não dos 6★. Formulários antigos preservam os novos campos e todos os edits permanentes existentes. Se um formulário antigo muda rank sem informar nível, invalidar o nível anterior para evitar atribuir um nível de outro rank.

Correção de classificação em 13/12/2026: `ascensionEligible` registra separadamente a capacidade de ascender (`yes`, `no`, `unknown`). O checkbox “Este 7★ tem Ascensão+ liberada” controla a exibição e habilitação de A0–A6. Ao salvar desmarcado, grava `no` e `ascensionLevel: null`; isso é a classificação manual desta cópia, não uma conclusão global sobre o jogo. Edição manual tem precedência sobre o mapa pesquisado. Sem classificação manual, A1 ou superior e as fontes positivas já registradas podem confirmar elegibilidade; A0 isolado nunca confirma. Valores A0 antigos sem evidência de liberação permanecem no arquivo até edição, mas não são exibidos como nível válido. Formulários antigos preservam a classificação; um formulário antigo com nível que contradiz `no` é rejeitado.

## Destaque visual no site

Todos os retratos de 6★ têm moldura azul e os de 7★ têm moldura roxa, usando a raridade cadastrada. Os 7★ com capacidade de ascender confirmada recebem o emblema branco de ascensão no canto superior direito da foto, no elenco, Top 5 e destaques do perfil. A0 e nível não informado exibem somente o símbolo, sem número; A1–A6 acrescentam o número 1–6. Somente ascensionLevel maior que zero recebe também a moldura interna dourada. O número vem da edição confirmada; selo e moldura são destaques do site sobre a arte padrão. O SVG local `assets/ascension-emblem.svg` é um desenho inspirado na referência enviada pelo usuário em 14/12/2026. First Appearance continua independente. Os 6★ mantêm indicador Ascendido, sem emblema de Ascensão+.

O avatar do recrutador e dos botões de conta acompanha o destaque por PI registrado, usando a mesma seleção dos maiores PIs de cada conta. A moldura dourada do avatar identifica o perfil e independe da raridade e da Ascensão+. Sem retrato de destaque disponível, mantém o recorte histórico do perfil. A sincronização de ranks atualiza também esses avatares.
