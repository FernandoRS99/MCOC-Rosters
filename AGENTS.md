# Registro de contas — MCOC

## Orientação prática no Cursor e PowerShell
- Ensinar uma etapa por vez e aguardar a execução do usuário. Em cada etapa, mostrar o comando real, dizer o que ele faz e qual será a próxima etapa.
- Antes da execução, explicar cada comando, executável, parâmetro, operador ou função ainda não apresentado. Distinguir comandos do PowerShell, programas externos e funções do código; explicar o efeito real de cada parte. Se houver dúvida, esclarecer a etapa atual antes de avançar.
- Tratar o usuário como desenvolvedor. Relacionar cada comando ao que PowerShell, Python e Windows fazem com processos, diretório atual, caminhos, arquivos, dependências e resultados. Mostrar trechos curtos do código real do importador e explicar a execução; evitar instruções básicas de interface sem necessidade. Usar CPU/Assembly quando fizer diferença técnica.
- Antes de fornecer comando com caminho relativo, conferir a saída de `Get-Location` no PowerShell usado pelo usuário, independente ou integrado ao Cursor. Cursor aberto não significa que o projeto correto esteja aberto. Conduzir a prática com `Set-Location` até a pasta do projeto e conferir o caminho. Usar `cursor .` apenas quando houver edição no Cursor, sem reabrir por rotina.
- No fluxo de prints, começar pelo programa `tools/roster_import/iniciar.pyw` quando a dúvida for como importar. Não repetir instruções de captura se o usuário já souber fazê-la. Após abrir o leitor, orientar seleção, revisão, exportação e importação no Slim Rosters, sempre uma etapa por resposta.

Acompanhar separadamente as cinco contas. Não misturar elencos nem recomendações. A lista de 6 estrelas abaixo é uma transcrição preliminar dos prints e aguarda correções do usuário; nomes repetidos foram mantidos como uma ocorrência quando não há certeza de que sejam cópias distintas.

## Conta 1 — Kakashi.slim
Prints do elenco recebidos em 12/12/2026.

### 7 estrelas confirmados
- Peni Parker
- Cassandra Nova
- Homem-Formiga
- Conflito
- Guerreiro Civil

### 6 estrelas — lista preliminar
Hulkling, Fóton, Kushala, Massacre, Yelena Belova, Deadpool, Homem-Formiga, Jean Grey, Homem-Aranha, Kindred, Fantasma, Doutor Estranho, Lady Deathstrike, Duende Verde, América Chavez, O Serpente, Sersi, Tempestade, Hit-Monkey, Adam Warlock, Velho Logan, Sabre de Prata, Abominável, Raio Negro, Vespa, Jack O’Lantern, Marvel Azul, Fênix, Senhor Cavaleiro, Thor, Mulher-Aranha, Motoqueiro Fantasma Cósmico, Estrela Polar, Próxima Midnight, Nico Minoru, Blade (Forjado), Encantor, Aniquilador, Feiticeira Escarlate, Chee’ilth, Visão, Goldpool, Bispo, Yondu, Terrax, Gentil, Patriota, Capitã Marvel, Capitão América, Mulher-Hulk, Viv Vision, Venom, o Pato, Elsa Bloodstone, Sauron, Howard, o Pato, Maga Suprema, Pantera Jabari, Homem-Absorvente, Gata Negra, Tigresa Branca, Dentes-de-Sabre, Senhor Fantástico, Angela, Coração de Ferro, Morbius, Psylocke, Gamora, Nova, Gladiador, Homem de Gelo, O Coisa, Wolverine, Hulk, Titânia, Omega Red, Vigilante, Andarilho dos Céus, Cull Obsidian, Vácuo, Samurai de Prata, Darkhawk, Miss Marvel, Hiperion, Toupeira, Soldado Invernal, Daredevil, Groot, Fanático, Purgatório, Alto Evolucionário e Tocha Humana.

Nomes que aparecem repetidos nos prints: Hulkling, Fóton, Kushala, Homem-Aranha, Thor, Abominável, Miss Marvel, Capitão América e Fanático. Rever com o usuário.

## Conta 2 — Slimcrazy
- Elenco atualizado por leitura visual dos dez prints da pasta `SLIMCRAZY`, em 12/12/2026.
- 65 registros: **58 de 7★ e sete de 6★**. A cobertura se limita aos cartões completos nos prints recebidos.
- **Kushala 7★, PI 20.280**; recomendação anterior de evolução pertence a esta conta.
- 6★: Okoye, O Serpente, Mulher-Aranha, Ciclope, Kindred, Conde Nefaria e Rei do Crime.
- Há Kindred 7★ e 6★; preservar ambos. Fóton desta conta é 7★; a da Kakashi.slim continua 6★.
- Dois Homens de Ferro 7★: clássico (PI 19.280) e Guerra Infinita (PI 19.240), diferenciados pelos retratos locais.
- Abominável e Agatha Harkness aparecem em cinza sem PI; não cadastrar como possuídos.
- PI e raridade foram transcritos; rank e nível de habilidade não foram inferidos.
- Evidências por campeão, arquivo, linha e coluna em `SLIMCRAZY/ROSTER.md` (relativo à raiz do workspace).
- Progresso exibido: Atos 1–5 a 100%, Ato 6 a 22%, Ato 7 a 14%, marcador no capítulo 3. Não inferir título de progressão só desses percentuais.
- Dados canônicos: `MCOC-Rosters/rosters.js` (relativo à raiz do workspace). Manter as contas separadas.

## Contas pendentes
- Todas as cinco contas identificadas; slimcrazyx aguarda prints do elenco.

## slimcrazy99 e prioridades de evolução
- Conta distinta de Slimcrazy; 43 campeões 7★ e 114 campeões 6★, lidos nos sete prints anexados. Evidências em `SLIMCRAZY99/ROSTER.md` na raiz do workspace.
- Priorizar os 7★; quando o campeão recomendado não existir em 7★ na conta, considerar o 6★ disponível. Existem 5★ ainda não cadastrados.
- Top 5 por conta em `recommendations.js`: seleção inicial para história; ordem provisória até informar ranks e despertar. Não inferir rank pelo PI.
- Usuário escolheu gravação permanente pelo GitHub, com confirmação em uma solicitação (issue). Não usar localStorage como armazenamento dos edits.
- Ranks permanentes em `ranks.json`; formulário prepara a issue, somente o proprietário FernandoRS99 pode confirmar. Workflow `.github/workflows/rank-edit.yml` valida e grava.
- A gravação deve ser confirmada no repositório; o site consulta os dados permanentes e oferece Recarregar ranks. Não afirmar gravação ao apenas abrir formulário.
- Todas as imagens foram associadas; variantes históricas incertas têm aviso de imagem ilustrativa. Fonte externa da Maga Suprema em `IMAGE-SOURCES.md`.

## tensa.slim
- Conta iniciante adicionada depois da publicação e verificação da etapa slimcrazy99/ranks permanentes.
- Único 7★ informado: Cassandra Nova, PI 16.760. Outros 34 registros são 6★. Evidências na raiz do workspace em `TENSA.SLIM/ROSTER.md`.
- Massacre mutante identificado como Onslaught; não usar o retrato de Masacre (habilidade). Hulk do print com elmo foi identificado como Ragnarok.
- Top 5 inicial: Cassandra Nova 7★, Knull 6★, Kate Bishop 6★, Massacre (Onslaught) 6★ e Tigresa Branca 6★. Ranks e despertar pendentes.
- Em 12/12/2026, workflow de ranks permanentes executou com sucesso (run 49034350663), gravando apenas rank não informado/awakening unknown para Jean Grey 7★ da slimcrazy99, sem inventar valores.

## Perfis das quatro contas
- Prints de perfil enviados em 12/12/2026, salvos em `assets/profiles` no site; metadados em `profile` de cada conta no `rosters.js`. Avatares são exibidos por enquadramento CSS do print original, preservado integralmente.
- slimcrazy99: nível 60, Recrutador Experiente, Líder. Slimcrazy: nível 60, Destruidor de Tronos, Oficial. Kakashi.slim: nível 42, O Não-Colecionado, Membro. tensa.slim: nível 41, título não visível, Membro.
- Todas mostram a aliança [TC.IH] The Crew Is Here. A avaliação 11.500.118/11.507.712 é da aliança, não avaliação individual. A pontuação 2.201 também pertence à seção da aliança.
- O perfil da tensa.slim revelou Yelena Belova 6★, PI 13.810; adicionada ao elenco, agora 36 registros (um 7★ e 35 de 6★). Total do site: 354 registros.
- Os valores de PI dos perfis podem diferir dos prints do roster; manter o print como fotografia daquele momento, sem sobrescrever PI de todo o elenco.

## Quinta conta: slimcrazyx
- Perfil enviado em 12/12/2026: nível 60, Destruidor de Tronos, Oficial na aliança [TC.IH] The Crew Is Here. Print em `MCOC-Rosters/assets/profiles/slimcrazyx.png`.
- Usuário informou que enviará os prints dos 7★ e 6★ na sequência. Manter elenco pendente e Top 5 pendente até recebê-los; não inferir elenco completo a partir do perfil.
- Cada conta agora tem avatar real no botão de navegação, ficha com dados do perfil e opção para expandir o print original.

## slimcrazyx — elenco recebido
- Em 12/12/2026, recebidos dois prints de 7★ (43 registros) e um dos 24 campeões 6★ de maior PI. Total da conta: 67 registros. A lista de 6★ é parcial; já suficiente para primeira comparação, sem exigir 30.
- Evidências em `SLIMCRAZYX/ROSTER.md` e prints na mesma pasta. Cartões cinza sem PI não cadastrados; PIs cortados mantidos null.
- Variantes distintas: Homem de Ferro clássico e Guerra Infinita (mais Infame); Pantera Negra clássico e Guerra Civil; não mesclar.
- Top 5 inicial de novos ranks: Jean Grey 7★, Shuri 7★, Porco-Aranha 7★, América Chavez 7★ e Fanático 7★.
- Perfil recebido mostra Doutor Estranho 6★ R5/5 e Fantasma 6★ R5/5, Shuri 7★ R3/6 e Porco-Aranha 7★ R2/6. Estes são ranks observados no print, em `observedRank`, sem modificar `ranks.json` por conta própria. Edições confirmadas pelo usuário em ranks.json têm precedência, inclusive limpar rank.
- Dados das cinco contas preservados; a interface agora tem 421 registros no total.

## Rank, despertar, ascensão e PI
- Correção do usuário: despertar e ascensão são independentes. Ícone de ascensão destacado no Galan 6★ da slimcrazyx; `observedAscension` registra somente esse exemplo confirmado, sem inferir demais heróis. Evidência em `SLIMCRAZYX/codex-clipboard-e6e3005d-36da-427a-b09a-321b5b1da822.png`.
- Hulkling 6★ da Kakashi.slim foi editado e confirmado pelo usuário: R5 e despertado sim, gravado em ranks.json pelo workflow. Ascensão e PI ainda não informados. Não inventar esses valores.
- O usuário informou que Hulkling passou a ser o maior PI da Kakashi.slim. Registrar destaque declarado com PI pendente até preencher o formulário.
- Formulário permite PI atual e ascensão (sim/não/a informar para 6★). A confirmação no GitHub continua obrigatória; somente edições enviadas pelo usuário disparam gravação. Não criar issue nem disparar salvamento de teste como contorno ao bloqueio anterior.
- Edits permanentes prevalecem sobre observações de prints. Formulários antigos preservam PI e ascensão existentes. PI em branco no formulário não apaga o valor salvo.
- Rank deve aparecer no mesmo formato R atual/máximo e com origem. 6★ R5/5 não é automaticamente totalmente evoluído: manter próximo passo de conferir/realizar ascensão até confirmação. Só retirar da fila de evolução quando R5 e ascensão sim; 7★ no máximo sai da fila de novos ranks.
- Top 5 usa candidatos de reserva para vagas de campeões concluídos; os concluídos continuam visíveis em Rank máximo confirmado. Não reordenar os elencos nem inferir PI a partir do rank.
- Destaques do perfil seguem os maiores PIs registrados; `currentLeader` representa declaração explícita sem PI até o valor ser informado. O print expandido do perfil é histórico, não uma consulta ao jogo.

## Correção após pesquisa de Ascensão+ dos 7★
- Usuário exigiu consulta à internet para máximos e elegibilidade. Regras e fontes em `MCOC-Rosters/EVOLUTION-RULES.md` (a partir da raiz do workspace). Configuração do site em `game-rules.js`.
- 7★ também tem ascensão, com níveis e liberação por campeão. Não limitar o formulário a ascensão de 6★; não marcar 7★ como concluído apenas por rank máximo.
- Fonte de lançamento com 11 níveis é histórica. Atualização posterior mudou o teto anunciado para A6; comunicado oficial de 04/12/2026 trata A3/A4 em chegada. A lista A0–A6 no formulário registra o que o usuário vê; não promete disponibilidade universal.
- Máximos: 6★ R1–R5 = 25/35/45/55/65; 7★ R1–R6 = 25/35/45/55/65/75. No app, nível deriva do rank: R1 1/25, R2 2/35, R3 3/45 e assim por diante.
- Campos persistentes opcionais: level, ascensionLevel (7★), portraitVariant. Continuar preservando ascended (6★), power, awakening e dados antigos.
- Retrato First Appearance é cosmético, documentado pela Kabam, e deve ser separado da ascensão. Identificar o tipo no site sem fingir que a arte padrão é a variante real do jogo.
- Elegibilidade positiva é datada e baseada em fontes e imagens; unknown significa pesquisa sem confirmação, não proibição. A pesquisa não cobriu todos os eventos históricos de cada campeão.

## Continuidade da interface — 12/12/2026
- Top 5 exibe PI logo abaixo do nome, usando a mesma fonte do elenco e perfil: edição permanente, observação de print e PI de roster conferido. Sem valor confirmado: PI a informar.
- A chave de edição é conta + nome + estrelas. Jean Grey 6★ e 7★ da slimcrazy99 são registros independentes. A issue #13 confirmou a 6★: PI 28.490, R5/5, nível 65/65, despertada e ascendida; a 7★ continua sem PI e rank informados na verificação desta conversa.
- Molduras dos retratos: 6★ azul e 7★ roxa; 7★ com Ascensão+ confirmada mantém detalhe interno dourado e selo do nível. Número do Top 5 fica dentro do retrato; imagem respeita os limites da moldura.
- Avatar do recrutador e miniatura da conta acompanham o destaque por PI da própria conta, com moldura dourada própria. O print expandido permanece histórico. Não alterar nível/título do recrutador com base no PI do herói.
- Sincronização de ranks atualiza navegação, perfil, Top 5 e elenco; ocorre a cada 30 segundos com aba visível, ao retornar à aba, recuperar conexão ou clicar em Recarregar ranks.
- Preferência de interface: remover explicações redundantes como Avatar acompanha o destaque por PI registrado; manter dados, pendências e instruções necessárias para confirmar a gravação.
- Alterações desta conversa publicadas nos commits 161225b (PI), 07eb6a2 (molduras), 0ebf61e (avatar dinâmico), 90262a7 (textos) e b98e968 (alinhamento). Builds concluídos e arquivos servidos conferidos.
- Na checagem final, main local e remota estavam em 0c50023, após edições do usuário em ranks.json. GitHub Pages usa main e raiz.
- AGENTS.md das duas pastas e README.md permanecem documentação local não versionada; não afirmar que foram enviados ao GitHub. EVOLUTION-RULES.md e IMAGE-SOURCES.md são versionados.


## Conferência na tela do jogo — 14/12/2026 (cadastro pendente)
- Conta aberta confirmada: slimcrazy99. Filtros do jogo: 51 campeões 7★; seis estrelas por classe: Ciência 37, Habilidade 34, Mutante 34, Cósmico 39, Tecnológico 26, Místico 37; total 207 de 6★.
- Comparação com rosters.js: 8 registros 7★ e 93 registros 6★ ausentes. Isso inclui cobertura que faltava nos prints antigos; não implica 101 aquisições recentes.
- Novos 7★: Senhor Fantástico 16.630, Hulk Imortal 18.658, Joe Fixit 14.760, Ossos Cruzados 15.340, Chee’ilth 15.170, Korg 15.029, Lobisomem na Noite 15.290, Motoqueiro Fantasma (Reyes) 14.560.
- Correção visual: Hulk clássico 7★ tem PI 14.920; 18.658 pertence ao Imortal. O Homem-Formiga 6★ de PI 13.250 do cadastro anterior é Futuro/tecnológico; o clássico/ciência tem PI 6.430. Preservar as duas versões e a precedência dos edits de ranks.json.
- Observações dos 6★ em SLIMCRAZY99/observed-2026-12-14.json na raiz. Capturas de evidência em SLIMCRAZY99/2026-12-14-*.png. Jaqueta Amarela 6★ com PI cortado permanece null.
- champion-register.js oferece revisão por raridade em lotes de até 30. Somente a issue [Cadastro MCOC] criada/confirmada por FernandoRS99 permite ao workflow champion-register.yml gravar rosters.js. Não criar issue pelo usuário nem disparar salvamento de teste.
- Até a confirmação das issues, rosters.js mantém os 421 registros anteriores. As 101 observações são revisão pendente, não gravação concluída. Não alterar ranks, nível ou despertar a partir do PI.


## Importador local de prints — 14/12/2026
- Python em tools/roster_import: iniciar.pyw abre o seletor de conta, raridade e arquivos. Processamento local por OCR e comparação de retratos; revisão HTML editável com recortes e seleção explícita.
- O site aceita o JSON exportado da revisão pelo botão Importar leitura de prints. Conta e raridade permanecem separadas; lotes de novos heróis exigem a confirmação da issue pelo proprietário.
- Campeões existentes não são recadastrados. PIs divergentes abrem edição individual com o valor sugerido, preservando os demais campos. Sem inferir rank, nível, despertar ou ascensão.
- Protótipo validado nas capturas de seis colunas do Windows; leitura pode errar nomes, variantes e números. Não registrar leitura bruta como elenco confirmado. Detalhes e comandos em tools/roster_import/README.md.


## Encerramento da revisão slimcrazy99 — 14/12/2026
- Issues #66–#70 concluíram os 101 cadastros: oito 7★ e 93 6★. Conferência final: 51 de 7★ e 207 de 6★, total 258. As notas anteriores sobre cadastro pendente são históricas.
- Top 5 de história revisto: Jean Grey 7★, Conde Nefaria 7★, Bastião 7★, Chee’ilth 7★ e Lobisomem na Noite 7★. Últimas duas vagas provisórias, dependentes de rank, despertar, missão e jogabilidade.
- Reservas incluem Yelena Belova 7★, Porco-Aranha 7★, Fóton 7★ e Wiccano 7★. Cadastro não recalcula recomendações automaticamente; a curadoria fica em recommendations.js. Dados individuais continuam editáveis pelo usuário com confirmação no GitHub.

## SUPER EQUIPE — 24/12/2026
- O card **SUPER EQUIPE** é calculado para a conta ativa, usando somente campeões possuídos. Mantê-lo separado do Top 5 de investimento: equipe considera missão geral, tier de missões, consenso, evolução confirmada, variedade de classes e prioriza sinergias verificadas com peso dobrado; PI não entra na pontuação.
- O catálogo parcial de sinergias fica em `team-synergies.js`, com identidade do ChampSidekick, efeito curto, peso de ordenação e link-fonte direto. O card mostra pares do quinteto e até três oportunidades adicionais, mesmo quando o parceiro não consta nos 6★/7★ cadastrados; explicitar que precisa conferir a disponibilidade no jogo. Incluir relações observadas nas páginas-fonte; ausência no catálogo não prova que não exista sinergia.
- A recomendação não é universal. Missão, nós, defensores, execução e dados incompletos podem mudar a equipe. Mostrar esse limite no card.
- A mudança de frontend solicitada é para o SlimRosters local. Não publicar no Pages sem solicitação separada. Depois da sincronização do Drive, a recompilação e a conferência do EXE são etapas locais do Windows descritas abaixo; não dizer que o executável foi atualizado antes de verificar o processo, a API e a janela.

## Banco local e filtros — 14/12/2026
- Interface com filtros combináveis de classes, estrelas e busca; cartão tem só símbolo, atalhos têm símbolo e nome. Catálogo `class-catalog.js`, símbolos SVG próprios em `assets/classes`.
- Banco local SQLite em `MCOC-Rosters/local-data/rosters.sqlite3` (relativo à raiz do workspace; ignorado pelo Git), servidor FastAPI em `server`, inicialização por `iniciar-local.cmd`, porta 8767 em 127.0.0.1. Ver `BANCO-LOCAL.md` dentro do site.
- Migração inicial de 522 registros das cinco contas; slimcrazy99 tem 258 (51 de 7★ e 207 de 6★). Banco e GitHub são fontes separadas após a migração; exportar não significa publicar. Preservar edições concorrentes no GitHub antes de substituir arquivos exportados.

## Slim Rosters executável e publicação — 14/12/2026
- Fluxo principal: `dist/SlimRosters.exe`, atalho `Slim Rosters` na área de trabalho. Ícone Matrix de escudo, cartões e texto Slim Rosters em `assets/app`.
- Pages é somente vitrine; cadastro, edição e importação ficam locais. No topo do programa, Gerenciar elenco abre o painel com Publicar no GitHub Pages.
- Publicador em `server/publish.py`: backup, merge de dados por campo, versiona os dados, frontend permitido e os fontes `slim_rosters.py`/`server/publish.py` no repositório; Pages continua servindo somente os arquivos estáticos. Push sem force e acompanhamento do deployment. Alias local `git publicar`, simulação com `git publicar --simular`.
- Primeira publicação real validada: commit b7c8600, run 49388848882 concluído com sucesso; 522 registros, 258 na slimcrazy99. Banco preservado em local-data/rosters.sqlite3, fora do EXE.
