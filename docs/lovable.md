# Banco Mirante no Lovable

## Revisão no modo Chat

> Revise a especificação anexa do Banco Mirante. Confira os totais, o plano de implementação e dúvidas antes de construir o web app.

O texto abaixo foi enviado como anexo de texto colado. Cada trio de dias corresponde a três lançamentos que a API devolveu. O formato compacto preserva a amostra e omite os identificadores privados.

```text
Banco Mirante — chat financeiro Mira. Projeto web para o portfólio de Pedro Giffoni (DIO). Comece em modo Chat, confira os dados abaixo, confirme o plano em poucas linhas e avise se houver impedimento. Aguarde minha aprovação para construir.

Objetivo. Um cliente já no banco digital fictício quer entender saldos, dívidas e movimentações em português brasileiro. Construa a Etapa 1, um app de conversa responsivo em React e TypeScript, sem landing page, backend, login, IA paga ou conexão externa. A demonstração usa EXCLUSIVAMENTE o recorte fictício do First Platypus Bank obtido com MCP e APIs da Plaid Sandbox. A Pluggy foi usada como documentação. Use os dados abaixo como fonte local separada da UI. Nunca invente dados, recorrências ou atualizações ao vivo. Não solicite credenciais. Nada de pagamentos ou transferências.

Design. Interface autoral e acolhedora. Sidebar verde-floresta escuro à esquerda com monograma M de montanhas, Banco Mirante, botão Nova conversa, histórico real da sessão, Sobre os dados e perfil Pedro Giffoni. Em celular, gaveta. À direita, fundo branco quente, cabeçalho leve com Mira e aviso permanente “Demonstração · Dados fictícios”. Centro da conversa com largura máxima de 760px. Boas-vindas “Olá, Pedro! Sou a Mira.”, uma pergunta curta e uma ilustração panorâmica original de serras em camadas de verde com sol âmbar. Sugestões clicáveis com ícones e setas. Campo fixo embaixo com botão de envio, Enter envia, Shift+Enter quebra linha, impedir vazio. Resultados em listas e gráficos de barras legíveis, contraste AA e navegação por teclado. Evite visual de dashboard.

Comportamento. Motor local por intenções pt-BR, tolerante a acentos. Mostrar minhas contas, consultar saldos, últimas cinco transações, quanto gastei com alimentação, resumo e três padrões. Permitir filtrar por período, conta, categoria e loja, combinar filtros e abrir os registros de cada cálculo. Nova conversa, histórico, carregamento, falhas e vazio. Explique perguntas sem suporte e sugira alternativas. Recuse operações bancárias. Mostre origem, período e contagem. Preserve USD como US$ 110,00. Null é “Não informado”. Separe saldo atual, disponível, dívidas e limites. Crédito de cartão não é depósito. Positivo é saída, negativo é entrada. Separe pendências e não chame transferências ou pagamentos de dívida de consumo. Calcule em centavos.

Aceite. Valide 14 contas e 48 transações de 28/09/2026 a 26/12/2026. As 9 saídas de alimentação somam US$ 1.548,99 e o disponível em Plaid Checking é US$ 100,00. Derive os resultados dos dados. Teste desktop e celular. Não publique automaticamente.

Fonte anonimizada formatada de forma compacta, tudo em USD. Contas em ordem c1 a c14. Prefixe cada nome com Plaid. Colunas nome | tipo | subtipo | atual | disponível | limite. Traço é null.
Checking|depository|checking|110|100|-
Saving|depository|savings|210|200|-
CD|depository|cd|1000|-|-
Credit Card|credit|credit card|410|-|2000
Money Market|depository|money market|43200|43200|-
IRA|investment|ira|320.76|-|-
401k|investment|401k|23631.9805|-|-
Student Loan|loan|student|65262|-|-
Mortgage|loan|mortgage|56302.06|-|-
HSA|depository|hsa|6009|6009|-
Cash Management|depository|cash management|12060|12060|-
Auto Loan|loan|auto|23211.33|-|-
Home Equity Line of Credit|loan|home equity|13500.5|47647.5|61148
Business Credit Card|credit|credit card|5020|4980|10000

Transações confirmadas, cada linha corresponde exatamente a três registros de 2026. Colunas dia de outubro, novembro, dezembro | conta | descrição | valor | categoria | comerciante. Traço é null.
26,25,25|c4|United Airlines|500|TRAVEL|United Airlines
24,23,23|c1|Uber 072515 SF**POOL**|6.33|TRANSPORTATION|Uber
21,20,20|c4|Tectra Inc|500|RENT_AND_UTILITIES|-
20,19,19|c4|AUTOMATIC PAYMENT - THANK|2078.5|LOAN_PAYMENTS|-
20,19,19|c4|KFC|500|FOOD_AND_DRINK|KFC
20,19,19|c4|Madison Bicycle Shop|500|TRANSPORTATION|-
11,10,10|c2|CREDIT CARD 3333 PAYMENT *//|25|LOAN_PAYMENTS|-
11,10,10|c1|Uber 063015 SF**POOL**|5.4|TRANSPORTATION|Uber
10,09,09|c5|ACH Electronic CreditGUSTO PAY 123456|5850|TRANSFER_OUT|-
10,09,09|c3|CD DEPOSIT .INITIAL.|1000|TRANSFER_OUT|-
09,08,08|c4|Touchstone Climbing|78.5|PERSONAL_CARE|-
09,08,08|c1|United Airlines|-500|TRAVEL|United Airlines
08,07,07|c1|McDonald's|12|FOOD_AND_DRINK|McDonald's
08,07,07|c1|Starbucks|4.33|FOOD_AND_DRINK|Starbucks
07,06,06|c1|SparkFun|89.4|GENERAL_MERCHANDISE|FUN
06,05,05|c2|INTRST PYMNT|-4.22|TRANSFER_IN|-
```

## Retorno e autorização de criação

A revisão levantou duas questões úteis. A janela consultada inclui dias sem movimentação e há empate entre três lançamentos em 19/12. A primeira contagem do Lovable indicava quatro entradas. A recontagem por sinal no JSON mostrou seis. Enviei o ajuste abaixo antes da criação.

> Plano aprovado. Crie agora o projeto web banco-mirante em modo Criar, seguindo o anexo, sem publicar nem contratar serviços. Janela pesquisada de 28/09 a 26/12/2026, registros de 06/10 a 25/12. Mantenha precisão original dos saldos, arredonde só a exibição e calcule as transações em centavos. Preserve desempate na ordem da fonte. Corrija as contagens da revisão. São 42 saídas de US$ 33.448,38 e 6 entradas de US$ 1.512,66, todas confirmadas. Excluindo transferências e dívida, sobram 30 saídas de US$ 6.587,88. Busque também na descrição, preserve sinais, comerciante original e traduza categorias. Mostre três padrões calculados com evidências (transferências, alimentação, Uber), sem previsões. Use o nome Banco Mirante no título. Quero um chat bem acabado e responsivo. O histórico fica em memória na sessão, sem dados pessoais reais. Não configure a nuvem. Use somente os recursos gratuitos disponíveis.

## Revisão de identidade visual

Depois da primeira versão, o projeto passou a seguir a paleta institucional de varejo do [guia visual do Bradesco](https://assets.bradesco/content/dam/portal-bradesco/marca/assets/downloads/guia_de_comunicacao_visual_bradesco.pdf#page=21). O nome fictício e o monograma próprio distinguem a demonstração dos canais oficiais.

> Aplique a identidade visual do Bradesco ao Banco Mirante em todo o aplicativo. Substitua o verde pelo vermelho Bradesco #CC092F em protagonismo, branco, vermelho escuro #900F15 e acentos em rosa e vinho. Use formas curvas ascendentes, tipografia humanista e ícones lineares de alto contraste. Refaça a paisagem em camadas sofisticadas de vermelho, coral e vinho com fundo branco, o monograma M e o favicon nesse estilo. Revise barras, gráficos e bolhas de chat no desktop e celular. Preserve todos os dados, cálculos, filtros e o nome Mira. Mantenha “Demonstração · Dados fictícios” visível e indique “Projeto educacional independente · Bradesco × DIO” em Sobre os dados. Sem login, serviços pagos, nuvem ou publicação automática.


## Ajustes após a exportação para o GitHub

- A rolagem passou a mover só a conversa. A versão testada mantém a identificação da demonstração visível ao abrir os registros.
- O saldo de uma conta vem diretamente da consulta de contas. O extrato é oferecido por um atalho separado. Uma disponibilidade ausente permanece como “Não informado”.
- O motor recebeu verificações para datas impossíveis e nomes de lojas ausentes na amostra. Os novos testes incluem a pergunta “Quanto gastei no iFood?”.
- Um [teste de paridade](../src/test/origem.test.ts) compara todos os registros com o arquivo exportado. O [roteiro de navegador](../scripts/navegador.mjs) cobre os filtros, o histórico e as duas larguras de tela e gera as [capturas](prints).
- A versão atualizada foi publicada em [banco-mirante-dio.lovable.app](https://banco-mirante-dio.lovable.app).
