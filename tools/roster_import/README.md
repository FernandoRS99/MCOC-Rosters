# Importação de prints do elenco

Leitor local em Python, experimental, testado com as capturas do cliente Windows em seis colunas. Extrai sugestões de nome e PI com RapidOCR e compara retratos locais para ajudar a distinguir variantes. Não lê memória, sessão nem credenciais do jogo. Os prints não são enviados a serviços de OCR. Dependências e modelos podem precisar de download inicial; depois ficam no PC.

## Uso no PC deste projeto

Abra `iniciar.pyw` nesta pasta com Python. Escolha a conta, as estrelas, o rank e, para 7★, o estado do filtro Ascendable no jogo. **Ligado** mostra só elegíveis; **desligado** mostra um lote misto, que não comprova inelegibilidade. Ao escolher prints, a janela começa em `C:\Users\ferna\Downloads\MCOCimages`. O leitor também prepara a pasta do lote em `IMPORTADOR-PRINTS/capturas/<conta>/<estrelas>-estrelas-R<rank>/ascendable` ou `misto`; se o diretório de Downloads não estiver disponível, essa pasta vira o ponto inicial. Escolha os prints e clique em **Ler e abrir revisão**.

1. No jogo, filtre uma conta, uma raridade (**6★ ou 7★**) e um rank por lote. Selecione a mesma conta, raridade e rank no leitor; o nick não precisa aparecer no print. Se aparecer outro nick legível, o leitor recusa a mistura de contas. Não misture contas, raridades ou ranks no mesmo lote.
2. Capture nomes e PIs completos, feche o painel lateral e role deixando uma linha repetida entre prints. Cartões cinza não comprovam posse. Os prints atuais de seis colunas são o formato validado; outras disposições podem exigir ajustes.
3. Na revisão HTML, compare cada recorte, corrija nome/variante e PI e marque apenas os campeões possuídos e conferidos. **Marcar todos do lote** e **Desmarcar todos** afetam as caixas selecionáveis em **Para revisar** e **Iguais ao banco**, mesmo se uma dessas abas estiver oculta. Diferenças já cadastradas entram em `updates`; fichas novas entram em `heroes`. Nomes e classes vêm do catálogo inglês do banco local; variantes genéricas devem ser conferidas pelo retrato. A raridade vem do lote. O lote define o rank e o app deriva o nível no formato R1 1/25, R2 2/35, R3 3/45 e assim por diante; os limites continuam sendo 25/35/45/55/65 para 6★ e 25/35/45/55/65/75 para 7★. Confira a cor das estrelas e selecione despertar sim/não: douradas indicam não despertado e prateadas, despertado. No lote 7★ com filtro Ascendable ligado, sem selo visível o leitor sugere A0; com selo dourado sugere A1 e pede conferência do número. Corrija para A2–A6 quando o selo mostrar outro nível. No lote misto, a ausência de selo não prova inelegibilidade; informe cada campeão na revisão quando souber.
4. Clique em **Exportar seleção revisada**. No Slim Rosters local, escolha a mesma conta, abra **Configurar elenco → Importar** e selecione o JSON exportado.
   No lote Ascendable, marque também na aba **Iguais ao banco** os cartões que conferiu: eles entram somente no conjunto de referência, sem gravar de novo no banco. Para um lote 7★ com Ascendable desligado, carregue na revisão o **JSON revisado do lote Ascendable do mesmo rank**. A aba **Duplicados ascendíveis** separa os campeões presentes nos dois lotes e os exclui da nova exportação. Os demais ficam em **Para revisar**, inicialmente com elegibilidade a informar. Somente se a seleção elegível cobrir todos os elegíveis daquele rank, marque a confirmação de cobertura e use **Marcar restantes como não ascendíveis**.
5. Confira a prévia e confirme a importação no app. Novos registros recebem o rank, o nível derivado do rank, o despertar revisado e os dados de Ascensão+ que você confirmou. O leitor compara cada sugestão com o SQLite local: fichas iguais ficam na aba **Iguais ao banco** e saem da exportação. Para uma ficha diferente já cadastrada, marque a atualização somente depois de conferir o recorte; a exportação inclui apenas os campos diferentes confirmados. Fichas não selecionadas são preservadas. O nível existente é normalizado a partir do rank.
6. A publicação no GitHub Pages é separada e pode ser iniciada pelo botão de publicação do Slim Rosters local depois da importação.

O arquivo `leitura.json` é a leitura bruta, com `reviewed: false`; não serve para cadastrar diretamente. `revisao.html` incorpora os recortes e funciona aberto como arquivo local, sem servidor. A seleção exportada inclui conta, nome, estrelas, PI e rank; o app deriva o nível a partir do rank escolhido; despertar e Ascensão+ são confirmados na revisão visual. O JSON final separa `heroes` novos de `updates` de fichas existentes e guarda `eligibleKeys` dos elegíveis conferidos, inclusive os que já estavam iguais no banco. Um JSON com apenas `eligibleKeys` serve para comparação, não para importação. A comparação de lotes usa o JSON elegível **revisado**, não o cadastro prévio do banco, pois um campeão já cadastrado pode não ter sua elegibilidade registrada. A comparação com o banco usa `local-data/rosters.sqlite3` em modo somente leitura.

## Instalação em outro PC

Na raiz do repositório:

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r tools/roster_import/requirements.txt
.venv\Scripts\python tools/roster_import/iniciar.pyw
```

Neste workspace, as dependências estão isoladas em `../IMPORTADOR-PRINTS/deps` e os modelos em `deps/rapidocr/models`. O parser usa essa pasta quando existe. ONNX Runtime já estava instalado no Python 3.14.10 deste PC; a execução real comprovou a compatibilidade do conjunto instalado. Os modelos de detecção e reconhecimento foram fixados em PP-OCRv4 mobile, evitando depender dos padrões futuros do pacote.

Também é possível usar o terminal, informando os arquivos ou uma pasta que contenha somente prints da mesma conta e raridade:

```powershell
python tools/roster_import/parse_roster.py "C:\Meus prints\elenco" --account slimcrazy99 --stars 6 --rank 5 --output "C:\Meus prints\revisao"
```

IDs aceitos: `kakashi-slim`, `slimcrazy`, `slimcrazy99`, `tensa-slim`, `slimcrazyx`.

## Validação de 14/12/2026

- 12 capturas de 6★ da slimcrazy99: 277 cartões reconhecidos e 208 sugestões depois de cruzar repetições; 61 sugestões com aviso, 27 sem PI. **Não é uma contagem de campeões possuídos nem comprovação de cobertura completa.** Variantes ambíguas podem continuar em registros separados para revisão.
- A comparação com os registros anteriores revelou diferenças de PI; parte pode refletir valores históricos, parte pode ser erro de leitura. Não foi calculada uma taxa de acerto com esses valores como se fossem verdade atual.
- Testes cobrem formatos de PI, nomes em mais de uma linha, repetição, conflitos de PI, cartão cortado, variantes e raridades separadas. A importação testa conta, revisão obrigatória, valores inválidos, duplicatas, preservação de campos, limite dos lotes e reimportação.
- Prévia visual e exportação conferidas no Edge. Nenhuma issue de dados foi criada pelo assistente.

Documentação: [RapidOCR — uso](https://rapidai.github.io/RapidOCRDocs/main/en/install_usage/rapidocr/usage/). Modelos e bibliotecas conservam suas licenças e atribuições próprias.
