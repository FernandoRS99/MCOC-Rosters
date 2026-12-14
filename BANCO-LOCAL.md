# Banco local do MCOC Rosters

O gerenciador local usa FastAPI + SQLite, preservando a interface existente. O endereço público continua no GitHub Pages, como cópia estática. Jinja não é necessário: o mesmo HTML funciona nos dois modos.

## Abrir neste PC

Execute `iniciar-local.cmd` e abra <http://127.0.0.1:8767/#slimcrazy99>. Mantenha o servidor aberto durante o uso. A instalação deste PC já tem o ambiente `.venv` preparado. Para preparar outra instalação:

```console
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r server\requirements.txt
iniciar-local.cmd
```

A engrenagem **Configurar elenco**, junto dos filtros do elenco, abre cadastro, importação e exportações. Primeiro selecione a conta. Nome e estrelas identificam o registro dentro daquela conta; outra raridade permanece independente. O lápis de um cartão abre a edição local quando o servidor está ativo.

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

**Exportar para o GitHub** baixa `mcoc-publicar.zip` com `rosters.js` e `ranks.json`. Revise os arquivos e envie os dois para a raiz do repositório `FernandoRS99/MCOC-Rosters`, substituindo suas versões. Confirme o commit no GitHub e aguarde o build do Pages. A exportação não faz push nem cria issue automaticamente.

O banco local e o GitHub não possuem sincronização bidirecional automática. Edições feitas no site público depois da migração inicial não entram sozinhas no banco. Antes de publicar uma exportação, compare os arquivos com a versão atual do GitHub para preservar alterações feitas por lá. Prefira cadastrar e editar no banco local enquanto utiliza esse modo.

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
