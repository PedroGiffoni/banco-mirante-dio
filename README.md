<div align="center">
  <img src="public/favicon.svg" width="72" alt="Monograma do Banco Mirante">
  <h1>Banco Mirante</h1>
  <p><strong>Converse com a Mira e confira os lançamentos por trás de cada soma.</strong></p>
  <p>
    <a href="https://banco-mirante-dio.lovable.app"><img alt="Abrir demonstração no Lovable" src="https://img.shields.io/badge/Abrir_demonstra%C3%A7%C3%A3o-CC092F?style=for-the-badge&logo=googlechrome&logoColor=white"></a>
    <a href="docs/consulta.md"><img alt="Consultar as tabelas da Plaid Sandbox" src="https://img.shields.io/badge/Plaid-Sandbox-900F15?style=for-the-badge"></a>
  </p>
  <p>
    <img alt="React 19" src="https://img.shields.io/badge/React-19-22252A?logo=react">
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
    <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-0F596D?logo=tailwindcss">
    <img alt="Vitest" src="https://img.shields.io/badge/Vitest-354431?logo=vitest">
  </p>
  <p><a href="https://banco-mirante-dio.lovable.app">Aplicativo</a> · <a href="https://github.com/PedroGiffoni/banco-mirante-dio">Repositório</a> · <a href="docs/lovable.md">Prompts do Lovable</a> · <a href="docs/mcp.md">Guia MCP</a></p>
</div>

O cliente já está no app do banco e quer saber quanto gastou com alimentação. Na mesma conversa, ele pode pedir só dezembro, restringir a busca à conta corrente e abrir as compras que explicam o valor. A Mira entende essas perguntas em português e calcula a resposta a partir dos registros disponíveis.

> [!NOTE]
> **Demonstração educacional independente do desafio Bradesco × DIO.** O Banco Mirante é fictício. A identidade usa vermelho, branco e curvas inspirados no [guia visual do Bradesco](https://assets.bradesco/content/dam/portal-bradesco/marca/assets/downloads/guia_de_comunicacao_visual_bradesco.pdf#page=21), com nome e monograma próprios. Todos os valores vêm do ambiente de teste da Plaid. O chat dispensa cadastro e só permite consultas.

[![Início do Banco Mirante em computador, com seis perguntas sugeridas e o aviso de dados fictícios](docs/prints/inicio.png)](https://banco-mirante-dio.lovable.app)

**Sumário** · [Conversa](#conversa) · [Resultados](#resultados) · [Arquitetura](#arquitetura) · [Como executar](#como-executar) · [Configuração MCP](#configuração-mcp) · [Testes](#testes) · [Publicação](#publicação) · [Limites](#limites)

## Conversa

A melhoria escolhida foi **combinar filtros sem repetir a pergunta inteira**. Abra o [chat](https://banco-mirante-dio.lovable.app) e experimente as três mensagens na mesma conversa.

| Mensagem | O que a Mira considera | Resultado na amostra |
| --- | --- | ---: |
| Quanto gastei com alimentação? | Categoria `FOOD_AND_DRINK`, apenas saídas | 9 compras · US$ 1.548,99 |
| Só de dezembro | Mantém a categoria e restringe o mês | 3 compras · US$ 516,33 |
| Só na Plaid Checking | Mantém mês e categoria e seleciona a conta corrente | 2 compras · US$ 16,33 |

Abra **Ver os 2 registros deste cálculo**. Em 07/12, McDonald's registrou US$ 12,00 e Starbucks, US$ 4,33. A compra de US$ 500,00 no KFC ficou fora do último filtro porque está no cartão.

<p align="center">
  <img src="docs/prints/inicio-mobile.png" width="30%" alt="Tela inicial em celular com atalhos para saldo e extrato">
  <img src="docs/prints/filtros-mobile.png" width="30%" alt="Compras de dezembro na conta corrente abertas abaixo do gráfico de alimentação">
  <img src="docs/prints/saldo-mobile.png" width="30%" alt="Saldo atual de 110 dólares e disponível de 100 dólares na Plaid Checking">
</p>

O histórico fica em memória durante a sessão. **Nova conversa** abre uma consulta sem filtros anteriores. **Enter** envia a mensagem e **Shift + Enter** cria uma nova linha.

## Resultados

O [recorte de 90 dias](docs/sandbox.json) do **First Platypus Bank** cobre 28/09/2026 a 26/12/2026. São 14 contas e 48 lançamentos confirmados, de 06/10 a 25/12. Os valores estão em dólares americanos. O sinal segue a [convenção da Plaid](https://plaid.com/docs/api/products/transactions/), em que positivo indica saída e negativo indica entrada.

| Pergunta que você pode fazer | Resposta conferida |
| --- | --- |
| Qual o saldo da Plaid Checking? | US$ 110,00 de saldo atual e US$ 100,00 disponíveis. |
| Quanto devo no cartão de crédito? | O Plaid Credit Card tem US$ 410,00 de dívida e limite de US$ 2.000,00. A disponibilidade não foi informada. |
| Quanto recebi? | Seis entradas somam US$ 1.512,66. O sinal das transações é preservado no extrato. |
| Quanto gastei? | Das 42 saídas de US$ 33.448,38, restam 30 de US$ 6.587,88 após excluir transferências e pagamentos de dívida. |
| Transações do Uber em novembro na conta corrente | Duas saídas somam US$ 11,73. |

### Três padrões de gasto

1. **Transferências** somam US$ 20.550,00 em seis lançamentos, ou 61,4% das saídas.
2. **Alimentação** está concentrada no KFC. Três registros somam US$ 1.500,00, ou 96,8% da categoria.
3. **Uber** aparece duas vezes por mês nos três meses com atividade. As seis transações somam US$ 35,19. A repetição é observável, mas não permite inferir uma assinatura.

[Ver as tabelas completas da consulta e o cálculo por categoria](docs/consulta.md)

<details>
<summary>📷 Abrir capturas reais da conversa, do extrato e das tabelas do app</summary>

| [Gastos por loja](docs/prints/alimentacao.png) | [Filtros e registros](docs/prints/filtros.png) |
| --- | --- |
| ![Gráfico por estabelecimento e nove compras de alimentação](docs/prints/alimentacao.png) | ![Dois lançamentos após aplicar os filtros de mês, categoria e conta](docs/prints/filtros.png) |
| [Cinco transações recentes](docs/prints/extrato.png) | [Três padrões](docs/prints/padroes.png) |
| ![Cinco lançamentos com conta, valor e situação](docs/prints/extrato.png) | ![Padrões, percentuais e lançamentos que sustentam cada resultado](docs/prints/padroes.png) |

[![Tabelas de categorias e saldos da opção Sobre os dados](docs/prints/tabelas.png)](docs/prints/tabelas.png)

</details>

## Arquitetura

O MCP participa da preparação da amostra. Na Etapa 1, a conversa usa regras locais de português e cálculos determinísticos. A pessoa que abre o site não precisa configurar servidores ou informar chaves.

```mermaid
flowchart TD
  subgraph Lab["Preparação da amostra no computador"]
    A["Codex e cliente local"] -->|query e get_api_endpoint| B["MCP da Pluggy"]
    B --> C["Documentação brasileira"]
    A -->|get_sandbox_access_token| D["MCP da Plaid"]
    D --> E["Item de teste no Sandbox"]
    E --> F["API de contas e transações"]
    F --> G["Recorte revisado sem IDs privados"]
  end
  G -->|amostra da Etapa 1| H["Dados locais do Banco Mirante"]
  subgraph Chat["Consulta no navegador"]
    I["Pergunta em português"] --> J["Intenção e filtros"]
    H --> K["Cálculos em centavos"]
    J --> K
    K --> L["Resposta, origem e registros"]
  end
```

### Da pergunta ao endpoint

| Pergunta ou etapa | Origem na preparação | Uso da informação |
| --- | --- | --- |
| Pesquisa do conceito de Item no Codex | [Documentação da Pluggy](https://docs.pluggy.ai/pt/docs/connections/item) via MCP | Um Item representa uma conexão com uma instituição e pode reunir várias contas. A documentação orienta a integração. |
| Quais contas tenho? | [`POST /accounts/get`](https://plaid.com/docs/api/accounts/#accountsget) | Agrupa por tipo e preserva os nomes da fonte. |
| Qual é o meu saldo? | `balances.current`, `available` e `limit` do mesmo endpoint | Mostra depósitos, investimentos, dívidas e limites separadamente. Um valor ausente aparece como **Não informado**. |
| Quais foram as últimas cinco transações? | [`POST /transactions/get`](https://plaid.com/docs/api/products/transactions/#transactionsget) | Ordena por data decrescente. Empates preservam a ordem da API. |
| Quanto gastei com alimentação? | `amount`, `date`, conta e categoria primária do extrato | Filtra saídas da categoria, soma em centavos e agrupa por comerciante ou descrição. |

**Por que o cartão aparece como dívida?** Na Plaid, o saldo atual positivo de uma conta de crédito indica quanto o titular deve. Na Plaid Business Credit Card, por exemplo, os US$ 5.020,00 são a dívida e os US$ 4.980,00 representam crédito disponível. Somar esse crédito ao dinheiro da conta corrente inflaria o saldo. Veja as [definições de saldo da Plaid](https://plaid.com/docs/api/accounts/#accountsget).

### Mapa do código

| Parte | Tecnologia e responsabilidade |
| --- | --- |
| [Chat](src/components/mira/MiraChat.tsx) e [blocos de resposta](src/components/mira/Blocos.tsx) | React 19, TypeScript, TanStack Start, Tailwind CSS 4, Radix UI e Lucide |
| [Motor de intenções](src/mira/motor.ts) | Interpreta as perguntas, aplica o contexto e recusa operações bancárias |
| [Cálculos](src/mira/calculos.ts) e [formatação](src/mira/formato.ts) | Somam transações em centavos e preservam quatro casas dos saldos até a exibição |
| [Dados do app](src/mira/dados.ts) e [conferência](src/mira/validacao.ts) | Reproduzem e verificam o recorte fictício |
| [Cliente de laboratório](scripts/plaid_sandbox.py) | Python, uv, MCP STDIO, HTTPX e cofre local do Windows |
| [Testes do app](src/test) e [teste em navegador](scripts/navegador.mjs) | Vitest, Testing Library e Playwright Core |

## Como executar

A demonstração funciona com Git, Node.js e Bun. O ambiente de verificação usou Node.js 24 e Bun 1.5.0. O app dispensa arquivo de ambiente. Os comandos usam o [arquivo de dependências](bun.lock) do projeto.

```bash
git clone https://github.com/PedroGiffoni/banco-mirante-dio.git
cd banco-mirante-dio
bun install --frozen-lockfile
bun run dev
```

Abra o endereço local mostrado pelo Vite. Para usar o Bun sem instalação global, substitua `bun` por `npx --yes bun@1.5.0` nos comandos acima.

## Configuração MCP

O [roteiro de configuração no Windows](docs/mcp.md) traz os blocos TOML, os caminhos resolvidos no PowerShell, a criação do Item e a solução para a incompatibilidade do SDK.

| Servidor | Configuração usada |
| --- | --- |
| Pluggy | Streamable HTTP em `https://mcp.pluggy.ai/mcp`, sem chave, para consultar a documentação |
| Plaid | STDIO via `uvx --with plaid-python==47.0.0 mcp-server-plaid@0.1.1`. O cliente local injeta `PLAID_CLIENT_ID` e `PLAID_SECRET` a partir do cofre do Windows. |

O MCP da Plaid criou o Item. O script local usou o acesso desse Item para ler as contas e o extrato pela API REST de Sandbox. As chaves e o token ficam fora da aplicação e do repositório. Para repetir a coleta, siga o guia antes de executar os comandos de consulta.

## Testes

```bash
bun run test
bunx tsc --noEmit
bun run lint
bun run build
uv run --script scripts/test_plaid.py
node scripts/navegador.mjs
```

| Verificação da entrega | Resultado |
| --- | --- |
| [Vitest](src/test/mira.test.ts), rotas e [comparação com a fonte](src/test/origem.test.ts) | **22 testes passaram**. As 14 contas e os 48 registros coincidem campo a campo com o JSON. |
| [Cliente do Sandbox](scripts/test_plaid.py) | **7 testes passaram** com respostas simuladas, sem acessar o cofre. |
| TypeScript e build de produção | Concluídos sem erros. |
| ESLint | Zero erros e seis avisos de Fast Refresh nos componentes de interface do modelo inicial. |
| Navegador | Chrome em tela de computador e celular emulado. O roteiro verifica filtros encadeados, saldos, extrato, histórico, aviso de demonstração, ausência de registros e recusa de Pix. |

O teste de navegador requer Google Chrome instalado e abre por padrão o endereço publicado em uma sessão limpa. Para apontar ao ambiente local, defina `MIRANTE_URL` com a URL exibida pelo Vite. Para regenerar as [capturas](docs/prints), use `node scripts/navegador.mjs --prints`. Os prints mostram o aplicativo publicado.

## Publicação

**Etapa 1 publicada** em [banco-mirante-dio.lovable.app](https://banco-mirante-dio.lovable.app). O [registro dos prompts](docs/lovable.md) inclui a especificação enviada no modo Chat, a confirmação para criar o projeto e a revisão da identidade visual. Na revisão inicial, a contagem de entradas foi corrigida de quatro para seis após a conferência dos sinais do JSON.

Após a [sincronização com o GitHub](https://docs.lovable.dev/integrations/github), os ajustes mantiveram o aviso de demonstração visível durante a rolagem, separaram o extrato da consulta de saldo e protegeram contra atribuir o gasto total a lojas ausentes. Para publicar uma nova versão, valide os testes, envie as mudanças para `main`, confirme a sincronização no Lovable e use **Publicar alterações**. Verifique o domínio público com o roteiro de navegador.

## Limites

- O conjunto é estático. “Hoje” corresponde ao fim da consulta, 26/12/2026. Datas sem lançamentos não permitem concluir que houve gasto zero fora da amostra.
- A Mira usa regras locais e reconhece um conjunto limitado de expressões. Ao fazer uma pergunta nova, confira os filtros mostrados. Os três padrões descrevem o período completo.
- O chat não oferece previsão, conversão para reais, login, Pix ou pagamentos. Recarregar a página encerra o histórico.
- A Plaid Sandbox simula uma instituição dos Estados Unidos. Este projeto não acessa contas reais nem implementa o Open Finance brasileiro. Uma futura Etapa 2 precisaria tratar consentimento, autenticação e acesso a dados no servidor.

Para contribuir, abra uma issue com a pergunta, os filtros esperados e o resultado obtido usando apenas a amostra fictícia. Inclua um teste de regressão ao alterar cálculos.

---

Projeto de [Pedro Giffoni](https://github.com/PedroGiffoni) para o desafio de projeto **Bradesco × DIO** · [Guia prático](https://hermes.dio.me/files/assets/0e56ff91-f2bd-4f37-bd37-a330f5a844f2.pdf) · [Slides da aula](https://hermes.dio.me/files/assets/e0d3f15d-6418-4ca0-98a7-4130b7832c43.pdf)
