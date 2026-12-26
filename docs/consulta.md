# O que a Plaid devolveu

> Os dados do **First Platypus Bank** são fictícios. Consulte o [recorte completo sem identificadores privados](sandbox.json). A consulta cobre 90 dias, de 28/09/2026 a 26/12/2026 inclusive. Os registros efetivos vão de 06/10 a 25/12.

## Como a consulta foi feita

1. Consultamos a documentação da Pluggy via MCP. A ferramenta `query` explicou a relação entre Item, contas e transações. `get_api_endpoint` confirmou `accounts-list` e indicou a migração de `transactions-list` para [GET /v2/transactions](https://docs.pluggy.ai/pt/docs/products/transactions).
2. O servidor oficial da Plaid respondeu a `tools/list` e `search_documentation`. A ferramenta `get_sandbox_access_token` criou um Item padrão com o produto `transactions`, sem webhook ou dados personalizados.
3. O [cliente local](../scripts/plaid_sandbox.py) leu os saldos por [POST /accounts/get](https://plaid.com/docs/api/accounts/#accountsget), conferiu a instituição de teste e buscou o extrato com [POST /transactions/get](https://plaid.com/docs/api/products/transactions/#transactionsget). A primeira leitura retornou 16 transações. Na segunda leitura do mesmo Item, a Plaid já tinha preparado 48. O número de registros únicos coincidiu com o total informado pela API.
4. O exportador manteve nomes e valores de teste, substituiu identificadores de conta por referências locais e descartou identificadores de transações, do Item e das requisições. A amostra do aplicativo é estática.

## Contas

Em contas de crédito e empréstimos, o saldo atual positivo indica dívida. O disponível dessas contas é crédito. As linhas de investimento não são somadas ao dinheiro imediatamente disponível. Os saldos aparecem arredondados a dois decimais. A precisão original foi mantida no JSON.

| Conta | Tipo | Saldo atual | Disponível | Limite |
|---|---|---:|---:|---:|
| Plaid Checking | Corrente | US$ 110,00 | US$ 100,00 | Não informado |
| Plaid Saving | Poupança | US$ 210,00 | US$ 200,00 | Não informado |
| Plaid CD | Depósito a prazo | US$ 1.000,00 | Não informado | Não informado |
| Plaid Credit Card | Cartão | US$ 410,00 de dívida | Não informado | US$ 2.000,00 |
| Plaid Money Market | Mercado monetário | US$ 43.200,00 | US$ 43.200,00 | Não informado |
| Plaid IRA | Aposentadoria IRA | US$ 320,76 | Não informado | Não informado |
| Plaid 401k | Aposentadoria 401k | US$ 23.631,98 | Não informado | Não informado |
| Plaid Student Loan | Crédito estudantil | US$ 65.262,00 de dívida | Não informado | Não informado |
| Plaid Mortgage | Crédito imobiliário | US$ 56.302,06 de dívida | Não informado | Não informado |
| Plaid HSA | Poupança de saúde | US$ 6.009,00 | US$ 6.009,00 | Não informado |
| Plaid Cash Management | Gestão de caixa | US$ 12.060,00 | US$ 12.060,00 | Não informado |
| Plaid Auto Loan | Financiamento de veículo | US$ 23.211,33 de dívida | Não informado | Não informado |
| Plaid Home Equity Line of Credit | Crédito com garantia | US$ 13.500,50 de dívida | US$ 47.647,50 em crédito | US$ 61.148,00 |
| Plaid Business Credit Card | Cartão | US$ 5.020,00 de dívida | US$ 4.980,00 em crédito | US$ 10.000,00 |

## Cinco lançamentos mais recentes

O desempate entre lançamentos na mesma data preserva a ordem de retorno da API. As descrições são as originais. A [convenção da Plaid](https://plaid.com/docs/api/products/transactions/) considera os valores positivos saídas e os negativos entradas.

| Data | Descrição | Conta | Valor | Situação |
|---|---|---|---:|---|
| 25/12/2026 | `United Airlines` | Plaid Credit Card | US$ 500,00 | Saída confirmada |
| 23/12/2026 | `Uber 072515 SF**POOL**` | Plaid Checking | US$ 6,33 | Saída confirmada |
| 20/12/2026 | `Tectra Inc` | Plaid Credit Card | US$ 500,00 | Saída confirmada |
| 19/12/2026 | `AUTOMATIC PAYMENT - THANK` | Plaid Credit Card | US$ 2.078,50 | Saída confirmada |
| 19/12/2026 | `KFC` | Plaid Credit Card | US$ 500,00 | Saída confirmada |

## O que movimentou o extrato

As 48 transações estão confirmadas. São **42 saídas de US$ 33.448,38** e **6 entradas de US$ 1.512,66**. Não há pendências neste recorte. As entradas não são necessariamente renda. As saídas incluem transferências e pagamentos de dívidas.

| Categoria de saída | Código original | Registros | Total |
|---|---|---:|---:|
| Transferências de saída | `TRANSFER_OUT` | 6 | US$ 20.550,00 |
| Pagamentos de dívidas | `LOAN_PAYMENTS` | 6 | US$ 6.310,50 |
| Alimentação e bebidas | `FOOD_AND_DRINK` | 9 | US$ 1.548,99 |
| Transporte | `TRANSPORTATION` | 9 | US$ 1.535,19 |
| Aluguel e contas | `RENT_AND_UTILITIES` | 3 | US$ 1.500,00 |
| Viagens | `TRAVEL` | 3 | US$ 1.500,00 |
| Mercadorias em geral | `GENERAL_MERCHANDISE` | 3 | US$ 268,20 |
| Cuidados pessoais | `PERSONAL_CARE` | 3 | US$ 235,50 |

### Três leituras que dão para conferir

1. **Transferências** representam a maior parcela das saídas. Foram seis lançamentos de US$ 20.550,00 no total. Somados aos US$ 6.310,50 em pagamentos de dívidas, deixam US$ 6.587,88 em 30 outras saídas. O saldo da conta não pode ser reconstruído só com esse recorte.
2. **Alimentação** reúne nove saídas de US$ 1.548,99. O filtro combina três lançamentos de US$ 500,00, três de US$ 12,00 e três de US$ 4,33. Essa soma supera transporte em US$ 13,80.
3. **Uber** aparece seis vezes na conta corrente, com três valores de US$ 6,33 e três de US$ 5,40. O total é US$ 35,19. A repetição não permite concluir que existe uma assinatura.

A consulta não movimentou dinheiro nem usou dados bancários pessoais. As chaves e o acesso ao Item ficaram no perfil local do Windows.
