# Laboratório MCP no Windows

[Voltar ao projeto](../README.md) · [Tabelas da consulta](consulta.md) · [Especificação do Lovable](lovable.md)

O chat público funciona sem cadastro. Este roteiro serve para quem quiser repetir **a coleta**, com uma conta de desenvolvedor da Plaid e dados de teste. Use um terminal PowerShell na raiz do projeto.

## 1. Preparar o terminal

Instale o [Codex](https://developers.openai.com/codex/cli/), o [uv](https://docs.astral.sh/uv/getting-started/installation/) e Python 3.11 ou superior com Tk. Todos os comandos abaixo partem da pasta clonada. O uv lê as dependências declaradas no começo dos scripts.

```powershell
Get-Command codex, uv, uvx
uv run --script scripts/plaid_sandbox.py testar
uv run --script scripts/plaid_sandbox.py docs
```

O primeiro comando localiza as ferramentas. `testar` negocia a sessão STDIO e lista as ferramentas. `docs` usa `search_documentation`. Os dois últimos passos funcionam sem as chaves da conta e, portanto, ainda não comprovam o acesso a um Item.

## 2. Configurar apenas o Sandbox

No [painel da Plaid](https://dashboard.plaid.com/developers/keys), localize **Developers → Keys**. Abra a janela local e preencha o Client ID e o secret de **Sandbox** diretamente nela.

```powershell
uv run --script scripts/plaid_sandbox.py configurar
uv run --script scripts/plaid_sandbox.py status
```

O [cliente](../scripts/plaid_sandbox.py) valida as chaves consultando `/institutions/get_by_id` para o banco de teste. O Windows protege as credenciais com DPAPI no perfil do usuário em `%LOCALAPPDATA%\DioBancoMCP\sandbox.dpapi`. O acesso ao Item fica nesse mesmo cofre. O comando `status` verifica a presença do arquivo.

> [!CAUTION]
> Nunca cole credenciais no chat, em prompts, no GitHub ou em variáveis `VITE_*`. O cofre depende da segurança da sessão do Windows. Use somente projetos confiáveis e credenciais descartáveis de laboratório. Não compartilhe respostas brutas de ferramentas que emitem tokens.

## 3. Adicionar os servidores ao Codex

O [MCP da Pluggy](https://docs.pluggy.ai/pt/docs/developer-tools/mcp) é remoto, usa Streamable HTTP e dispensa chave para a consulta à documentação. O [MCP da Plaid](https://github.com/plaid/ai-coding-toolkit/tree/main/sandbox) é um processo local STDIO.

O bloco a seguir cria a configuração **local** usada neste projeto. Ele resolve os caminhos reais do computador e para se já houver um arquivo. Nesse caso, preserve as outras seções e adicione somente os blocos ausentes no seu editor. A pasta `.codex` é ignorada pelo Git.

```powershell
$ErrorActionPreference = "Stop"
$folder = Join-Path (Get-Location) ".codex"
$file = Join-Path $folder "config.toml"
if (Test-Path -LiteralPath $file) { throw "Já há uma configuração de projeto. Nada alterado." }
$script = (Resolve-Path -LiteralPath 'scripts\plaid_sandbox.py').Path
$uv = (Get-Command uv.exe).Source
$config = @"
[mcp_servers.pluggy]
url = "https://mcp.pluggy.ai/mcp"
enabled_tools = ["query", "search_docs", "get_guide", "list_endpoints", "search_endpoints", "get_api_endpoint"]

[mcp_servers.plaid]
command = '$uv'
args = ["run", "--script", '$script', "mcp"]
startup_timeout_sec = 60
enabled_tools = ["search_documentation", "get_mock_data_prompt", "get_sandbox_access_token"]
"@
New-Item -ItemType Directory -Path $folder -Force | Out-Null
[IO.File]::WriteAllText($file, $config, [Text.UTF8Encoding]::new($false))
codex mcp list | Select-String 'plaid|pluggy'
```

Abra o projeto no Codex, confira os dois servidores em `/mcp` ou `codex mcp list` e experimente a pergunta abaixo.

> O que é um Item na Pluggy? Como consultar suas contas, saldos e transações? Cite as fontes.

Um [Item](https://docs.pluggy.ai/pt/docs/connections/item) representa uma conexão com uma instituição e pode reunir várias contas. A busca começa em `GET /accounts?itemId=…` e o extrato usa `GET /v2/transactions?accountId=…`. A ferramenta `query` explicou a relação e `get_api_endpoint` permitiu conferir os endpoints. Na demonstração os números vêm da Plaid.

<details>
<summary>Por que o servidor não chama o uvx diretamente?</summary>

O processo `mcp` abre o cofre, localiza o `uvx` e repassa `PLAID_CLIENT_ID` e `PLAID_SECRET` ao processo filho. A versão `0.1.1` do servidor que testei dependia do caminho antigo de importação do [SDK Python da Plaid](https://github.com/plaid/plaid-python). Fixei `plaid-python==47.0.0` para resolver a falha de importação de `plaid.api`.

Em um ambiente que já injeta essas variáveis com segurança, o bloco alternativo abaixo **substitui** o da Plaid. Use o caminho mostrado por `(Get-Command uvx.exe).Source` se o Codex não localizar o executável pelo PATH. Essa variante não lê o cofre do projeto.

```toml
[mcp_servers.plaid]
command = "uvx"
args = ["--with", "plaid-python==47.0.0", "mcp-server-plaid@0.1.1"]
env_vars = ["PLAID_CLIENT_ID", "PLAID_SECRET"]
startup_timeout_sec = 60
```

</details>

## 4. Consultar o banco de teste

```powershell
uv run --script scripts/plaid_sandbox.py criar
uv run --script scripts/plaid_sandbox.py consultar
```

- `criar` usa `get_sandbox_access_token` com `transactions`, sem webhook. Se o cofre já contém o acesso, ele reutiliza o Item e não cria outro.
- `consultar` confere a instituição, lê [contas](https://plaid.com/docs/api/accounts/#accountsget) e pagina [transações](https://plaid.com/docs/api/products/transactions/#transactionsget) pela API REST do Sandbox. O período inclui os 90 dias até a data local. O cliente verifica duplicatas, datas e a contagem total.
- A saída vai para `tmp/sandbox.json`, ignorado pelo Git. A exportação substitui IDs por referências como `c1` e preserva apenas os campos de análise. Revise os textos e nomes antes de compartilhar uma nova coleta.
- Um Item recém-criado pode ter o histórico parcialmente carregado. Aguarde a preparação e repita **consultar** no mesmo Item. Outra data ou outro Item pode produzir totais diferentes.

A primeira leitura da demonstração trouxe 16 transações e a leitura seguinte trouxe 48. O arquivo [sandbox.json](sandbox.json) registra a amostra revisada. O aplicativo usa [dados.ts](../src/mira/dados.ts), que preserva essa amostra em formato compacto. Uma nova coleta local **não altera a página publicada**. Para adotar outra amostra, revise também as datas, o mapeamento de contas, as categorias, as validações e os testes antes de publicar novamente.

## 5. Auditar uma resposta

Com a amostra pública, um pedido reproduzível é o seguinte.

> Use apenas docs/sandbox.json. Liste as contas com saldo atual, disponível e limite. Separe dívida de cartão e dinheiro disponível. Ordene as cinco últimas movimentações e preserve a ordem da fonte nas datas iguais. Some por categoria em centavos e mostre três padrões com registros. Considere positivo como saída e negativo como entrada. Identifique valores ausentes e não faça previsões.

Compare com as [tabelas e cálculos](consulta.md) e rode `uv run --script scripts/test_plaid.py`. Os sete testes usam respostas simuladas e não leem o cofre.
