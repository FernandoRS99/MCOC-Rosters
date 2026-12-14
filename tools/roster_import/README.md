# Importação de prints do elenco

Leitor local em Python, experimental, testado com as capturas do cliente Windows em seis colunas. Extrai sugestões de nome e PI com RapidOCR e compara retratos locais para ajudar a distinguir variantes. Não lê memória, sessão nem credenciais do jogo. Os prints não são enviados a serviços de OCR. Dependências e modelos podem precisar de download inicial; depois ficam no PC.

## Uso no PC deste projeto

Abra `iniciar.pyw` nesta pasta com Python. Escolha a conta, a raridade que está filtrada no jogo e os prints. Clique em **Ler e abrir revisão**.

1. No jogo, filtre **somente 6★ ou somente 7★** e mantenha o nick visível. Não misture contas ou raridades no mesmo lote.
2. Capture nomes e PIs completos, feche o painel lateral e role deixando uma linha repetida entre prints. Cartões cinza não comprovam posse. Os prints atuais de seis colunas são o formato validado; outras disposições podem exigir ajustes.
3. Na revisão HTML, compare cada recorte, corrija nome/variante, estrelas e PI e marque apenas os campeões possuídos e conferidos. O programa usa a raridade escolhida; não conta estrelas automaticamente. Um aviso não cobre todos os possíveis erros do OCR: confira também os cartões sem aviso.
4. Clique em **Exportar seleção revisada**. No site, escolha a mesma conta, clique em **Importar leitura de prints** e selecione o JSON exportado.
5. Novos campeões são preparados em lotes de até 30, reduzidos quando necessário pelo tamanho do link. Você confirma **Create issue** no GitHub como FernandoRS99. Após a gravação, recarregue os dados e importe o mesmo arquivo para continuar; os já cadastrados são ignorados.
6. PIs diferentes de campeões existentes aparecem em **Revisar PI**. Esse botão preenche o PI sugerido na edição individual, preservando os outros campos. Confira e confirme cada edição no GitHub. Não há atualização de PI em massa nesta versão.

O arquivo `leitura.json` é a leitura bruta, com `reviewed: false`; não serve para cadastrar diretamente. `revisao.html` incorpora os recortes e funciona aberto como arquivo local, sem servidor. A seleção exportada contém apenas conta, nome, estrelas e PI. Nenhum dado de rank, nível, despertar, ascensão ou exclusão é inferido.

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
python tools/roster_import/parse_roster.py "C:\Meus prints\elenco" --account slimcrazy99 --stars 6 --output "C:\Meus prints\revisao"
```

IDs aceitos: `kakashi-slim`, `slimcrazy`, `slimcrazy99`, `tensa-slim`, `slimcrazyx`.

## Validação de 14/12/2026

- 12 capturas de 6★ da slimcrazy99: 277 cartões reconhecidos e 208 sugestões depois de cruzar repetições; 61 sugestões com aviso, 27 sem PI. **Não é uma contagem de campeões possuídos nem comprovação de cobertura completa.** Variantes ambíguas podem continuar em registros separados para revisão.
- A comparação com os registros anteriores revelou diferenças de PI; parte pode refletir valores históricos, parte pode ser erro de leitura. Não foi calculada uma taxa de acerto com esses valores como se fossem verdade atual.
- Testes cobrem formatos de PI, nomes em mais de uma linha, repetição, conflitos de PI, cartão cortado, variantes e raridades separadas. A importação testa conta, revisão obrigatória, valores inválidos, duplicatas, preservação de campos, limite dos lotes e reimportação.
- Prévia visual e exportação conferidas no Edge. Nenhuma issue de dados foi criada pelo assistente.

Documentação: [RapidOCR — uso](https://rapidai.github.io/RapidOCRDocs/main/en/install_usage/rapidocr/usage/). Modelos e bibliotecas conservam suas licenças e atribuições próprias.
