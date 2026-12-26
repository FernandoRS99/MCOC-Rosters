<div align="center">
  <img src="assets/app/slim-rosters.png" width="180" alt="Ícone do Slim Rosters">

  <h1>Slim Rosters</h1>

  <p>
    Aplicação para organizar, consultar e acompanhar a evolução de elencos do
    <strong>Marvel Contest of Champions</strong>.
  </p>

  <p>
    <a href="https://fernandors99.github.io/MCOC-Rosters/"><strong>Abrir o site público</strong></a>
    ·
    <a href="https://github.com/FernandoRS99/MCOC-Rosters">Ver o código</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white" alt="Python 3.14">
    <img src="https://img.shields.io/badge/FastAPI-API%20local-009688?logo=fastapi&logoColor=white" alt="FastAPI">
    <img src="https://img.shields.io/badge/SQLite-banco%20local-003B57?logo=sqlite&logoColor=white" alt="SQLite">
    <img src="https://img.shields.io/badge/JavaScript-interface-F7DF1E?logo=javascript&logoColor=111" alt="JavaScript">
    <img src="https://img.shields.io/badge/GitHub%20Pages-site%20público-222?logo=github&logoColor=white" alt="GitHub Pages">
  </p>
</div>

## Por que este projeto existe

O projeto começou com um problema concreto: acompanhar campeões distribuídos em cinco contas sem misturar elencos, versões, raridades e dados de evolução.

O que era uma lista cresceu para uma aplicação com banco local, importação assistida de prints, filtros, recomendações e uma vitrine pública. A base publicada atualmente reúne **552 registros de campeões**.

## O que o Slim Rosters faz

- Mantém os elencos das cinco contas separados.
- Registra PI, raridade, rank (com nível derivado), despertar e ascensão.
- Combina filtros por conta, classe, raridade, rank e busca por nome.
- Mostra prioridades de evolução e um Top 5 específico para cada conta, além de uma equipe de cinco campeões sugerida automaticamente para missões.
- Diferencia visualmente campeões 6★, 7★, despertados e níveis de Ascensão+.
- Importa dados de prints com OCR local e revisão humana antes da gravação.
- Preserva os dados em SQLite e publica uma cópia estática no GitHub Pages.

## Como funciona

```mermaid
flowchart LR
    A[Prints do jogo] --> B[OCR e comparação de retratos]
    B --> C[Revisão dos resultados]
    C --> D[API local com FastAPI]
    D --> E[(SQLite)]
    E --> F[Aplicação Slim Rosters]
    F --> G[Publicação controlada]
    G --> H[GitHub Pages]
```

| Camada | Tecnologia | Responsabilidade |
| --- | --- | --- |
| Aplicação | Python e PyWebView | Inicialização do servidor e janela do Windows |
| API local | FastAPI | Cadastro, edição, importação, exportação e publicação |
| Persistência | SQLite | Armazenamento local dos elencos e da evolução |
| Importador | Python e OCR | Leitura inicial dos prints e preparação da revisão |
| Interface | HTML, CSS e JavaScript | Consulta, filtros, cartões e gerenciamento visual |
| Distribuição | PyInstaller | Geração do executável para Windows |
| Vitrine | GitHub Pages | Versão pública e estática para consulta |

## Decisões importantes

### Revisão antes da gravação

OCR ajuda a reduzir o trabalho manual, mas não é tratado como fonte infalível. Nomes, variantes e números reconhecidos nos prints passam por revisão antes de entrar no banco.

### Contas e versões não são misturadas

Cada registro é identificado pela combinação de conta, campeão e raridade. Um mesmo campeão pode existir como 6★ e 7★, ou aparecer em contas diferentes, sem compartilhar indevidamente os dados de evolução.

### Aplicação local e site público têm papéis diferentes

Cadastro, edição, banco e importação permanecem no computador do usuário. O GitHub Pages é uma vitrine estática: permite consultar os elencos, mas não oferece acesso ao SQLite nem à API de edição.

## Privacidade e segurança

- O servidor local aceita conexões somente por `127.0.0.1`, isto é, pelo próprio computador.
- O banco `local-data/rosters.sqlite3` é ignorado pelo Git e não é publicado.
- O repositório não exige senha, token ou chave de API no navegador.
- A leitura dos prints é feita localmente e não acessa memória, conta, senha ou sessão do jogo.
- O site público contém apenas os dados escolhidos para a vitrine: apelidos das contas do jogo, perfis, aliança e informações dos elencos.

## Executar o modo local

Requisitos: Windows e Python compatível com as dependências do projeto.

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r server\requirements.txt
.\iniciar-local.cmd
```

Depois da inicialização, a aplicação local fica disponível em `http://127.0.0.1:8767`.

Mais detalhes sobre banco, importação e publicação estão em [BANCO-LOCAL.md](BANCO-LOCAL.md).

## Verificação

```powershell
.venv\Scripts\python.exe -m unittest server.test_app -v
node .github/scripts/test_roster_filters.cjs
node .github/scripts/test_rank_state.cjs
node .github/scripts/test_rank_sync.cjs
node .github/scripts/test_print_import.cjs
```

## Estrutura principal

```text
MCOC-Rosters/
├── server/                  # API, banco e publicador
├── tools/roster_import/     # importador e revisão dos prints
├── assets/                  # ícones, retratos e elementos visuais
├── app.js                   # interface pública
├── local-panel.js           # gerenciamento disponível no modo local
├── rosters.js               # elenco exportado para a vitrine
├── ranks.json               # evolução exportada para a vitrine
├── slim_rosters.py          # inicialização do aplicativo Windows
└── index.html               # entrada da interface
```

## Contexto do desenvolvimento

Este é um projeto pessoal criado durante os estudos de Python para resolver uma necessidade real dentro de um jogo. O desenvolvimento reúne organização de dados, automação, interface, validação, tratamento de falhas, empacotamento para Windows e publicação na web.

## Direitos

Projeto pessoal e não oficial, sem vínculo com a Kabam ou a Marvel. Marvel Contest of Champions, personagens, nomes e artes pertencem aos seus respectivos titulares. As origens e observações sobre as imagens utilizadas estão documentadas em [IMAGE-SOURCES.md](IMAGE-SOURCES.md).
