/**
 * Fonte local do Banco Mirante (Etapa 1).
 *
 * Recorte fictício e anonimizado do First Platypus Bank, obtido com MCP e APIs
 * da Plaid Sandbox. Tudo em USD. Este módulo é a única fonte de dados do app e
 * não depende da interface: nada aqui é inventado, recalculado ou atualizado ao vivo.
 */

export const ORIGEM = {
  instituicao: "First Platypus Bank",
  provedor: "Plaid Sandbox",
  moeda: "USD",
  janelaInicio: "2026-09-28",
  janelaFim: "2026-12-26",
  ano: 2026,
} as const;

export type TipoConta = "depository" | "credit" | "investment" | "loan";

export interface Conta {
  id: string;
  nome: string;
  tipo: TipoConta;
  subtipo: string;
  /** Valores como vieram da fonte, em texto, para não perder precisão. */
  atual: string;
  disponivel: string | null;
  limite: string | null;
}

export type CodigoCategoria =
  | "TRAVEL"
  | "TRANSPORTATION"
  | "RENT_AND_UTILITIES"
  | "LOAN_PAYMENTS"
  | "FOOD_AND_DRINK"
  | "TRANSFER_OUT"
  | "PERSONAL_CARE"
  | "GENERAL_MERCHANDISE"
  | "TRANSFER_IN";

export interface Transacao {
  id: string;
  /** Posição na fonte (mais recente primeiro); desempata datas iguais. */
  ordem: number;
  /** AAAA-MM-DD */
  data: string;
  contaId: string;
  descricao: string;
  /** Centavos, com o sinal da fonte: positivo é saída, negativo é entrada. */
  valorCentavos: number;
  categoria: CodigoCategoria;
  comerciante: string | null;
  pendente: boolean;
}

// nome | tipo | subtipo | atual | disponível | limite (traço = null)
const CONTAS_FONTE = `Checking|depository|checking|110|100|-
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
Business Credit Card|credit|credit card|5020|4980|10000`;

// dia de outubro, novembro, dezembro | conta | descrição | valor | categoria | comerciante
const TRANSACOES_FONTE = `26,25,25|c4|United Airlines|500|TRAVEL|United Airlines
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
06,05,05|c2|INTRST PYMNT|-4.22|TRANSFER_IN|-`;

const MESES_FONTE = [10, 11, 12] as const;

/** Converte "23631.9805" em inteiro na escala pedida, sem passar por ponto flutuante. */
export function decimalParaInteiro(texto: string, casas: number): number {
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(texto.trim());
  if (!m) throw new Error(`Valor inválido na fonte: "${texto}"`);
  const fracao = m[3] ?? "";
  if (fracao.length > casas) throw new Error(`Valor "${texto}" tem mais de ${casas} casas`);
  const inteiro = Number(`${m[2] ?? "0"}${fracao.padEnd(casas, "0")}`);
  return m[1] === "-" ? -inteiro : inteiro;
}

function nulo(campo: string | undefined): string | null {
  return campo === undefined || campo === "-" ? null : campo;
}

function campo(partes: string[], i: number, linha: string): string {
  const v = partes[i];
  if (v === undefined) throw new Error(`Linha incompleta na fonte: "${linha}"`);
  return v;
}

function lerContas(): Conta[] {
  return CONTAS_FONTE.split("\n").map((linha, i) => {
    const p = linha.split("|");
    return {
      id: `c${i + 1}`,
      nome: `Plaid ${campo(p, 0, linha)}`,
      tipo: campo(p, 1, linha) as TipoConta,
      subtipo: campo(p, 2, linha),
      atual: campo(p, 3, linha),
      disponivel: nulo(p[4]),
      limite: nulo(p[5]),
    };
  });
}

function lerTransacoes(): Transacao[] {
  const linhas = TRANSACOES_FONTE.split("\n");
  const lista: Transacao[] = [];
  linhas.forEach((linha, i) => {
    const p = linha.split("|");
    const dias = campo(p, 0, linha).split(",");
    MESES_FONTE.forEach((mes, mi) => {
      const dia = campo(dias, mi, linha);
      // A fonte entrega do mais recente para o mais antigo: dezembro vem antes.
      const ordem = (MESES_FONTE.length - 1 - mi) * linhas.length + i;
      lista.push({
        id: `t${String(ordem + 1).padStart(2, "0")}`,
        ordem,
        data: `${ORIGEM.ano}-${String(mes).padStart(2, "0")}-${dia.padStart(2, "0")}`,
        contaId: campo(p, 1, linha),
        descricao: campo(p, 2, linha),
        valorCentavos: decimalParaInteiro(campo(p, 3, linha), 2),
        categoria: campo(p, 4, linha) as CodigoCategoria,
        comerciante: nulo(p[5]),
        pendente: false,
      });
    });
  });
  // Mais recente primeiro; datas iguais ficam na ordem da fonte.
  return lista.sort((a, b) => (a.data === b.data ? a.ordem - b.ordem : a.data < b.data ? 1 : -1));
}

export const CONTAS: readonly Conta[] = lerContas();
export const TRANSACOES: readonly Transacao[] = lerTransacoes();

export function contaPorId(id: string): Conta {
  const c = CONTAS.find((x) => x.id === id);
  if (!c) throw new Error(`Conta desconhecida: ${id}`);
  return c;
}

export const CATEGORIAS: Record<CodigoCategoria, string> = {
  FOOD_AND_DRINK: "Alimentação",
  TRANSPORTATION: "Transporte",
  TRAVEL: "Viagem",
  RENT_AND_UTILITIES: "Aluguel e contas da casa",
  PERSONAL_CARE: "Cuidados pessoais",
  GENERAL_MERCHANDISE: "Compras gerais",
  LOAN_PAYMENTS: "Pagamentos de dívida",
  TRANSFER_OUT: "Transferências enviadas",
  TRANSFER_IN: "Transferências recebidas",
};

export const SUBTIPOS: Record<string, string> = {
  checking: "Conta corrente",
  savings: "Poupança",
  cd: "Certificado de depósito (CD)",
  "credit card": "Cartão de crédito",
  "money market": "Conta money market",
  ira: "Aposentadoria (IRA)",
  "401k": "Aposentadoria (401k)",
  student: "Empréstimo estudantil",
  mortgage: "Financiamento imobiliário",
  hsa: "Conta saúde (HSA)",
  "cash management": "Gestão de caixa",
  auto: "Financiamento de veículo",
  "home equity": "Linha de crédito com garantia do imóvel",
};
