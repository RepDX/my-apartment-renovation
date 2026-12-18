# Painel da Reforma

> ⚠️ **Dados fictícios de demonstração — nenhum valor real.**
> Todos os nomes, valores, datas e itens deste repositório são inventados,
> apenas para demonstrar o painel. Não há dados de nenhuma obra real aqui.

Painel estático (HTML/CSS/JS puro, sem etapa de build) para acompanhar uma
reforma de apartamento: andamento geral da obra, total previsto, quanto já
foi pago e quanto ainda falta, com quebra por categoria — **Empreiteiro**,
**Prestadores de serviço** e **Materiais** —, lista de etapas com percentual,
parcelas do empreiteiro e lista de materiais.

A fonte de dados é uma **planilha fictícia** incluída no projeto: os arquivos
CSV em [`data/`](data/), lidos pelo navegador em tempo de execução. Editou a
planilha, o painel muda. A mesma planilha fictícia também pode ser gerada em
Excel (`data/controle-de-obra-ficticio.xlsx`, uma aba por categoria) com o
script incluído: `python3 scripts/gerar-planilha-ficticia.py` (requer
`openpyxl`).

## Como rodar

O painel busca os CSVs com `fetch`, e o navegador bloqueia essa leitura ao
abrir o `index.html` direto do disco (`file://`). Por isso, sirva a pasta com
um servidor local:

```bash
# opção 1 — Python (sem instalar nada)
python3 -m http.server 8000
# ou: npm start

# opção 2 — Node
npx serve .
```

Depois abra <http://localhost:8000> no navegador.

## A planilha fictícia

| Arquivo | Conteúdo | Colunas |
| --- | --- | --- |
| `data/etapas.csv` | Etapas da obra | `etapa`, `percentual` (0–100), `peso` (importância na média geral) |
| `data/empreiteiro.csv` | Parcelas do empreiteiro | `descricao`, `responsavel`, `vencimento` (AAAA-MM-DD), `valor`, `valor_pago`, `status` |
| `data/prestadores.csv` | Prestadores de serviço | `servico`, `prestador`, `data`, `valor`, `valor_pago`, `status` |
| `data/materiais.csv` | Materiais | `item`, `loja`, `quantidade`, `unidade`, `data`, `valor`, `valor_pago`, `status` |

Regras dos valores:

- `valor` é o total previsto da linha e `valor_pago` é quanto já foi pago
  (em reais, com ponto decimal, ex.: `1234.56`). O saldo é calculado.
- O status exibido (`pago`, `parcial`, `pendente`) é derivado de
  `valor` × `valor_pago`; a coluna `status` da planilha é só uma anotação.
- O andamento geral é a média dos percentuais das etapas ponderada por `peso`.

### Editando pelo Excel

Gerando o `.xlsx` com o script acima, você tem os mesmos dados fictícios em
abas (`Etapas`, `Empreiteiro`, `Prestadores`, `Materiais`, mais uma aba
`LEIA-ME` com o aviso de dados fictícios).
O painel lê os CSVs, não o `.xlsx`: se editar no Excel, exporte cada aba
como CSV por cima do arquivo correspondente em `data/` (mantendo os nomes
das colunas) e recarregue a página.

### Usando com dados reais (privado)

Para acompanhar uma obra de verdade, copie o projeto para um lugar privado
(repositório privado ou só na sua máquina), substitua os CSVs pelos seus
dados e **não** publique essa cópia: valores, nomes de prestadores e datas
de pagamento são informações pessoais. Este repositório público deve
continuar só com dados fictícios.

## Testes

A lógica de cálculo fica em [`src/renovation.js`](src/renovation.js)
(parsing de CSV, totais por categoria, pago × saldo, andamento ponderado)
e é coberta por testes com o test runner do Node:

```bash
npm test   # node --test
```

## Estrutura

```
index.html                  página do painel (com o aviso de dados fictícios)
styles.css                  estilos
app.js                      busca os CSVs e renderiza o painel
src/renovation.js           lógica pura: CSV + cálculos
data/*.csv                  planilha fictícia (fonte de dados do painel)
scripts/gerar-planilha-ficticia.py  gera a planilha fictícia em Excel (.xlsx)
test/renovation.test.js     testes da lógica e dos totais da planilha
```

## Licença

[MIT](LICENSE).
