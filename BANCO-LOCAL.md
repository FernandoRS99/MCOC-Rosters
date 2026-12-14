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

Na mesma configuração, **Título e progresso desta conta** edita o marco de progressão, os emblemas, o próximo título, percentual, requisito e avanço da história. Cada gravação altera somente a conta selecionada. O título de progressão fica separado do título do recrutador do perfil. A captura de 14/12/2026 registra slimcrazy99 como Exemplar, com Valente como próximo marco (0%) e história em Missão 2, Capítulo 2, Ato 7; ajuste o percentual quando o jogo mostrar avanço.

## Dados e classes

- Banco: `local-data/rosters.sqlite3`, ignorado pelo Git.
- Tabelas: `classes`, `champions`, `accounts`, `roster`, `ranks` e `metadata`.
- Migração inicial: cinco contas, 522 registros, incluindo 258 da slimcrazy99. Os dados de evolução vêm integralmente de `ranks.json`; observações e evidências dos prints são preservadas.
- A migração roda uma vez. Reiniciar o servidor não reimporta nem sobrescreve alterações locais.
- Catálogo compartilhado: `class-catalog.js`. Símbolos locais: `assets/classes/*.svg`.
- Classe pode ser preenchida pelo catálogo e selecionada pelos símbolos. Registros históricos sem variante definida continuam em **A confirmar**. Um retrato ilustrativo não resolve a classe de uma variante ambígua.
- Ascensão de 6★, elegibilidade e nível de Ascensão+ de 7★ são campos separados do despertar. Não inferir nenhum deles pelo PI.
- Os filtros permitem várias classes ao mesmo tempo; a busca e a raridade restringem o resultado dessas classes. **Limpar filtros** restaura o elenco. No cartão aparece apenas o símbolo; nos atalhos aparecem símbolo, nome e quantidade total daquela classe na conta.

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

A prévia informa novos e existentes antes de confirmar. A importação adiciona somente novos registros; existentes são preservados integralmente. Para atualizar um existente, use o lápis. Arquivos de outra conta, duplicatas, campos inválidos e limites de evolução incorretos são rejeitados. Um lote inválido não grava parcialmente.

**Exportar JSON da conta** produz esse mesmo formato e pode ser reimportado sem duplicar. **Backup completo JSON** contém todas as contas, o catálogo e os ranks, para cópia e inspeção; esse backup completo não é o formato de importação de uma conta. Para uma restauração integral, preserve também o arquivo SQLite, copiando-o com o servidor parado.

## Atualizar o site público

No aplicativo, clique em **⚙ Gerenciar elenco → Publicar no GitHub Pages**. O botão faz a exportação do SQLite, confere o remoto, cria backup do banco, inclui os dados e as alterações versionadas permitidas do frontend (HTML, JavaScript, CSS e assets do site), envia com push e acompanha o deployment do Pages. Os arquivos locais conhecidos do aplicativo e a documentação continuam fora do commit do site; caminhos desconhecidos e alterações preparadas no Git fazem a publicação parar para revisão. A publicação só aparece como concluída após o workflow ter sucesso. É necessário Internet e Git/GitHub CLI autenticados neste PC. Enquanto publica, as gravações ficam bloqueadas para preservar o snapshot.

O Pages funciona apenas como vitrine: busca, filtros e consulta. Os botões de edição, cadastro, importação e troca de imagem não aparecem no endereço público. Cadastre e edite no programa local.

Também estão disponíveis `publicar.cmd` ou `git publicar` neste checkout. `git publicar --simular` confere banco e remoto sem exportar, criar commit ou fazer push. O alias Git é local ao checkout, não acompanha clones novos; nesses casos, execute `git config alias.publicar "!python -m server.publish"` na raiz do repositório.

O comando compara a última base publicada, o banco e os dados remotos. Alterações independentes são combinadas; valores diferentes no mesmo campo geram conflito explícito antes da exportação. Não há force push. Código com alterações versionadas pendentes precisa ser revisado e commitado antes; o publicador inclui apenas `rosters.js`, `ranks.json` e a versão em `index.html`, nunca arquivos particulares ou o SQLite. Se houver commit criado e o push falhar, o commit permanece disponível para nova tentativa. Se o push concluir e o Pages falhar, a mensagem distingue as duas etapas.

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

## Recompilar o aplicativo

Com o programa fechado: `.venv\Scripts\python.exe -m PyInstaller --noconfirm SlimRosters.spec`. Ferramentas usadas: pywebview 6.2.1 e PyInstaller 6.22.3. O build só está concluído quando aparece `Build complete!`. Mantenha o EXE dentro de `dist`; o atalho aponta para `SlimRosters-Atualizado.exe`. Se uma versão antiga estiver aberta, feche-a antes de iniciar a nova pelo atalho.
