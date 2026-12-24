# Banco local do MCOC Rosters

O gerenciador local usa FastAPI + SQLite, preservando a interface existente. O endereço público continua no GitHub Pages, como cópia estática. Jinja não é necessário: o mesmo HTML funciona nos dois modos.

## Abrir neste PC

Abra **Slim Rosters** pelo atalho da área de trabalho ou por `dist/SlimRosters-Atualizado.exe`. Ele inicia o servidor e abre uma janela própria, sem console. O banco continua em `local-data`, fora do executável. O ícone Matrix escolhido está em `assets/app/slim-rosters.ico`. Para usar pelo navegador como alternativa, execute `iniciar-local.cmd` e abra <http://127.0.0.1:8767/#slimcrazy99>. Mantenha o servidor aberto durante o uso. A instalação deste PC já tem o ambiente `.venv` preparado. Para preparar outra instalação:

```console
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r server\requirements.txt
iniciar-local.cmd
```

A engrenagem **Configurar elenco**, junto dos filtros do elenco, abre cadastro, importação e exportações. Primeiro selecione a conta. Nome e estrelas identificam o registro dentro daquela conta; outra raridade permanece independente. O lápis de um cartão abre a edição local quando o servidor está ativo.

Na edição local, **Nome e variante** aceita outra opção do catálogo. Ao salvar, o aplicativo transfere o registro e os dados de evolução para a variante escolhida, atualiza o retrato e recusa uma variante que já esteja cadastrada com a mesma raridade naquela conta.

Na edição pelo lápis, **Excluir este campeão da conta** aparece abaixo do formulário. A confirmação identifica a conta, o nome original e as estrelas; após confirmar, o aplicativo remove somente esse registro de posse e seus dados de evolução do SQLite local. Outra raridade e outras contas permanecem. O campeão continua no catálogo para um cadastro futuro. O elenco é recarregado depois da resposta da API; a publicação no GitHub Pages é oferecida separadamente, como no salvamento.

Na mesma configuração, **Título e progresso desta conta** edita o marco de progressão, os emblemas, o próximo título, percentual, requisito e avanço da história. Cada gravação altera somente a conta selecionada. O título de progressão fica separado do título do recrutador do perfil. A captura de 14/12/2026 registra slimcrazy99 como Exemplar, com Valente como próximo marco (0%) e história em Missão 2, Capítulo 2, Ato 7; ajuste o percentual quando o jogo mostrar avanço.

## Dados e classes

- Banco: `local-data/rosters.sqlite3`, ignorado pelo Git.
- Tabelas: `classes`, `champions`, `accounts`, `roster`, `ranks` e `metadata`.
- Migração inicial: cinco contas, 522 registros, incluindo 258 da slimcrazy99. Os dados de evolução vêm integralmente de `ranks.json`; observações e evidências dos prints são preservadas.
- A migração roda uma vez. Reiniciar o servidor não reimporta nem sobrescreve alterações locais.
- Os nomes do elenco e catálogo usam o catálogo inglês do ChampSidekick. São 340 campeões de referência e três nomes históricos com variante a confirmar; estes últimos permanecem sem retrato. A migração de 15/12/2026 criou backup do SQLite, preservou 525 registros e 66 edições de rank, e corrigiu a classe dos dois registros Dazzler confirmados pelo usuário.
- Catálogo compartilhado: `class-catalog.js`. Símbolos locais: `assets/classes/*.svg`.
- Classe pode ser preenchida pelo catálogo e selecionada pelos símbolos. Registros históricos sem variante definida continuam em **A confirmar**. Um retrato ilustrativo não resolve a classe de uma variante ambígua.
- Ascensão de 6★, elegibilidade e nível de Ascensão+ de 7★ são campos separados do despertar. Não inferir nenhum deles pelo PI.
- Os atalhos permitem selecionar várias classes, raridades (6★ e 7★) e ranks (R1–R6) ao mesmo tempo. A busca combina com essas escolhas; **A informar** encontra campeões sem rank registrado. As quantidades dos atalhos consideram os demais grupos de filtros. **Limpar filtros** restaura o elenco e a ordem de maior PI primeiro. No cartão aparece apenas o símbolo da classe; nos atalhos aparecem símbolo, nome e quantidade.
- Busca, raridades, ranks, classes e ordem de PI são preferências salvas separadamente por conta no armazenamento local do aplicativo. Ao reabrir, a última conta e sua seleção voltam; **Limpar filtros** também salva a seleção limpa. Essas preferências não alteram o SQLite do elenco nem os ranks e não são sincronizadas entre dispositivos.

## Importar JSON

O botão **Importar JSON** aceita o arquivo revisado do leitor de prints ou este formato manual:

```json
{
  "schemaVersion": 1,
  "reviewed": true,
  "accountId": "slimcrazy99",
  "heroes": [
    {
      "name": "Nome e variante do campeão",
      "stars": 7,
      "classId": "mystic",
      "power": 15000,
      "awakened": "unknown",
      "ascensionEligible": "yes",
      "ascensionLevel": 0
    }
  ]
}
```

`classId`: `science`, `skill`, `mutant`, `cosmic`, `tech`, `mystic` ou `unknown`. Para 6★ use `ascended`: `yes`, `no` ou `unknown`, sem `ascensionLevel`. Rank e nível são opcionais e precisam ser valores conferidos, respeitando os limites de `game-rules.js`.

A prévia informa novos, atualizações revisadas e existentes preservados antes de confirmar. O JSON revisado do leitor pode conter `heroes` para novos e `updates` para fichas já cadastradas. Somente os campos incluídos em cada atualização selecionada são gravados; os demais valores permanecem no banco. Uma nova execução do mesmo arquivo pula atualizações que já tenham os mesmos valores. Para editar manualmente uma ficha, use o lápis. Arquivos de outra conta, duplicatas, campos inválidos e limites de evolução incorretos são rejeitados. Um lote inválido não grava parcialmente.

### Salvar um campeão e decidir se publica

1. **Salvar neste PC** grava a ficha no SQLite local. O formulário só considera sucesso depois da resposta positiva da API; em caso de erro, continua aberto e mostra o motivo.
2. Após salvar, o app atualiza o elenco e retorna ao painel **Configuração do elenco**. Uma confirmação pergunta se deseja publicar a alteração agora.
3. **Sim** inicia o mesmo processo do botão **Publicar no GitHub Pages**. **Não** fecha a pergunta e deixa o painel de configuração aberto; a alteração continua salva apenas neste PC até publicar depois.
4. O botão de publicar exporta os dados, cria backup, integra alterações locais permitidas do frontend, faz commit/push e aguarda o deployment do Pages. Ele não recompila o executável.

**Exportar JSON da conta** produz esse mesmo formato e pode ser reimportado sem duplicar. **Backup completo JSON** contém todas as contas, o catálogo e os ranks, para cópia e inspeção; esse backup completo não é o formato de importação de uma conta. Para uma restauração integral, preserve também o arquivo SQLite, copiando-o com o servidor parado.

## Atualizar o site público

No aplicativo, clique em **⚙ Gerenciar elenco → Publicar no GitHub Pages**. O botão faz a exportação do SQLite, confere o remoto, cria backup do banco, inclui os dados e as alterações versionadas permitidas do frontend (HTML, JavaScript, CSS e assets do site), envia com push e acompanha o deployment do Pages. Mudanças em `slim_rosters.py` e `server/publish.py` também são versionadas no repositório, mas não são arquivos servidos como páginas. Banco SQLite, EXEs, perfis do WebView, documentação e ferramentas locais continuam fora do commit de publicação. Caminhos desconhecidos e alterações preparadas no Git fazem a publicação parar para revisão. A publicação só aparece como concluída após o workflow ter sucesso. É necessário Internet e Git/GitHub CLI autenticados neste PC. Durante a publicação, o SQLite aceita novas edições; elas entram automaticamente em uma publicação seguinte na fila. Mantenha o aplicativo aberto até a fila terminar. Se a publicação falhar, os dados continuam locais e é possível solicitar uma nova tentativa.

Quando a publicação termina, o registro no painel mostra o endereço do GitHub Pages como link clicável. Ele abre a vitrine em uma nova aba do navegador.

Ao fechar **Configuração do elenco**, o status e o log da publicação são limpos e o painel some. Ao reabrir, ele continua oculto até iniciar uma nova publicação; se uma publicação ainda estiver em andamento, o status volta a aparecer e o acompanhamento continua.

O Pages funciona apenas como vitrine: busca, filtros e consulta. Os botões de edição, cadastro, importação e troca de imagem não aparecem no endereço público. Cadastre e edite no programa local.

Também estão disponíveis `publicar.cmd` ou `git publicar` neste checkout. `git publicar --simular` confere banco e remoto sem exportar, criar commit ou fazer push. O alias Git é local ao checkout, não acompanha clones novos; nesses casos, execute `git config alias.publicar "!python -m server.publish"` na raiz do repositório.

O comando compara a última base publicada, o banco e os dados remotos. Alterações independentes são combinadas; valores diferentes no mesmo campo geram conflito explícito antes da exportação. Não há force push. O publicador inclui `rosters.js`, `ranks.json`, atualização de cache em `index.html`, mudanças pendentes permitidas no frontend (`index.html`, JS, CSS e `assets`) e os dois arquivos de código permitidos acima. O Pages serve somente os arquivos estáticos configurados; os arquivos Python são versionados no GitHub sem serem executados pelo Pages. Documentação e demais arquivos locais do app ficam fora do commit de publicação; alterações desconhecidas ou preparadas no Git interrompem a publicação para revisão. Se houver commit criado e o push falhar, o commit permanece disponível para nova tentativa. Se o push concluir e o Pages falhar, a mensagem distingue as duas etapas.

**Exportar arquivos manualmente** continua baixando o ZIP para quem precisar inspecionar os dados. O fluxo normal é o botão de publicação.

O servidor escuta apenas em `127.0.0.1`. Seu banco não fica disponível pelo endereço público nem diretamente pelo celular. Fechar o servidor não apaga o banco.

## Validação

```console
.venv\Scripts\python.exe -m unittest server.test_app -v
node .github/scripts/test_roster_filters.cjs
node .github/scripts/test_rank_state.cjs
node .github/scripts/test_rank_sync.cjs
node .github/scripts/test_print_import.cjs
```

Os testes de API usam bancos separados. A validação no navegador também usa uma cópia isolada para cadastrar e editar exemplos sem alterar a base real.

## Recompilar e abrir a versão atualizada

Na raiz do projeto, use `./rebuild-and-restart.ps1` no PowerShell. O script pede confirmação de que não há publicação em andamento nem dados não salvos; fecha normalmente os processos `SlimRosters*.exe` que rodam de `dist`, confirma que saíram, executa PyInstaller, e só abre `dist\SlimRosters-Atualizado.exe` se o build terminar com sucesso. Depois aguarda `/api/status` e informa se a API respondeu. Se o fechamento normal falhar, encerra apenas os PIDs do Slim Rosters que identificou em `dist`. O banco e os perfis WebView não são apagados.

Depois de uma alteração de interface aprovada para conferência local, o fluxo é confirmar que não há publicação em andamento nem formulário com dados não salvos, fechar o Slim Rosters normalmente e verificar que não restaram processos antigos do app. Se algum processo específico do Slim Rosters ficou preso, encerrá-lo pelo caminho exato do executável após confirmar que não há gravação ativa. Conferir os caminhos e remover somente os EXEs antigos `SlimRosters*.exe` dentro de `dist`; não apagar a pasta `local-data`, o SQLite ou os dados do WebView. Então executar `.venv\Scripts\python.exe -m PyInstaller --noconfirm SlimRosters.spec` e abrir o único EXE novo, `dist\SlimRosters-Atualizado.exe`. O build só está concluído quando aparece `Build complete!`. O assistente deve cuidar do fechamento seguro, limpeza dos processos e binários antigos, rebuild e reabertura; não pedir ao usuário para fechar e carregar manualmente. Após abrir, conferir a janela visível do app e `http://127.0.0.1:8767/api/status`.

O executável serve os arquivos do projeto a partir da raiz `MCOC-Rosters`; o banco permanece em `local-data\rosters.sqlite3`, fora do EXE. O WebView2 está configurado para usar `%LOCALAPPDATA%\SlimRosters\WebView`; o perfil histórico `local-data\webview` deve ser preservado até confirmar que o novo app abriu corretamente. Rebuild não apaga nem migra novamente o banco e não publica no Pages. A publicação continua sendo uma ação separada pelo botão, ou pela confirmação **Sim** após salvar um campeão.

### Conferência do estado atual

Não usar erros de tentativas antigas como diagnóstico do estado atual. Depois de abrir ou reconstruir o EXE, conferir o processo e seu caminho, consultar `http://127.0.0.1:8767/api/status` e observar a janela ao vivo antes de afirmar que o programa abriu. Se algum desses sinais não puder ser consultado, dizer claramente qual parte ficou sem confirmação. Quando o usuário informar uma mudança de estado, verificar novamente antes de recomendar reparo, reinstalação ou outro rebuild. Runtime WebView2 instalado, EXE ativo e API respondendo não justificam reinstalar o Runtime por causa de um erro histórico.

Em 14/12/2026, uma inicialização apresentou `E_UNEXPECTED` no WebView2 e um processo auxiliar `0x80000003`. A tentativa de reparo baixou o Evergreen x64 pelo link oficial da Microsoft e validou a assinatura Authenticode como Microsoft Corporation. O bootstrapper silencioso retornou `0x80040828`; o log confirma que o Runtime de sistema já está instalado (`158.0.4370.61`). A tentativa de elevação interativa não chegou a abrir e retornou `0xc0000142`, sem alterar o Runtime. Em seguida, o usuário abriu `dist\SlimRosters-Atualizado.exe` normalmente; a verificação confirmou os processos do app e `/api/status` respondeu `mode=local`, `accounts=5`, `heroes=522`. Portanto, o app está funcionando e não precisa de reparo administrativo do WebView2. Preservar SQLite e ambos os perfis WebView.
