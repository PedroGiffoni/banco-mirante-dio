# banco-mirante

Plano aprovado. Crie agora o projeto web banco-mirante em modo Criar, seguindo o anexo (Banco Mirante — chat financeiro Mira, especificação completa com dados), sem publicar nem contratar serviços. Janela pesquisada de 28/09 a 26/12/2026, registros de 06/10 a 25/12. Mantenha precisão original dos saldos, arredonde só a exibição e calcule as transações em centavos. Preserve desempate na ordem da fonte. Corrija as contagens da revisão. São 42 saídas de US$ 33.448,38 e 6 entradas de US$ 1.512,66, todas confirmadas. Excluindo transferências e dívida, sobram 30 saídas de US$ 6.587,88. Busque também na descrição, preserve sinais, comerciante original e traduza categorias. Mostre três padrões calculados com evidências (transferências, alimentação, Uber), sem previsões. Use o nome Banco Mirante no título. Quero um chat bem acabado e responsivo. O histórico fica em memória na sessão, sem dados pessoais reais. Não configure a nuvem. Use somente os recursos gratuitos disponíveis.

Plano aprovado (da revisão):
- App React + TypeScript só no navegador; dados do anexo num módulo local separado da UI, validados (14 contas, 48 transações, 9 saídas de alimentação = US$ 1.548,99, disponível Plaid Checking = US$ 100,00).
- Motor local de intenções pt-BR, tolerante a acentos, com filtros combináveis (período, conta, categoria, loja) e opção de abrir os registros de cada cálculo.
- Interface conforme o Design do anexo; testar em desktop e celular; não publicar.
- Valores conferidos nos dados: depósitos saldo atual US$ 62.589,00; disponível informado US$ 61.569,00 (CD "Não informado"); investimentos US$ 23.952,7405 (exibir US$ 23.952,74; o 401k tem 23.631,9805 na fonte); dívidas de cartão US$ 5.430,00; empréstimos US$ 158.275,89; limites informados US$ 73.148,00.
- Últimas cinco transações com desempate pela ordem da fonte: United Airlines (25/12), Uber (23/12), Tectra Inc (20/12), AUTOMATIC PAYMENT - THANK (19/12), KFC (19/12).
- Mostrar o código original da categoria (ex.: FOOD_AND_DRINK) em "Sobre os dados"; comerciante null é "Não informado"; manter "FUN" como comerciante da SparkFun e o sinal positivo (saída) do "ACH Electronic CreditGUSTO PAY".

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2df6be25-6b58-4499-8aa1-7d757e68ceeb).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
