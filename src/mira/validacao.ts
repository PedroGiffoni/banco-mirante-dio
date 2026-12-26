import { ehSaida, filtrar, saldosAgregados, SEM_FILTROS, totais } from "./calculos";
import { CONTAS, contaPorId, ORIGEM, TRANSACOES } from "./dados";
import { fmtCentavos, fmtData, fmtSaldo, fmtSaldoTexto } from "./formato";

export interface Conferencia {
  rotulo: string;
  esperado: string;
  obtido: string;
  ok: boolean;
}

function conferir(rotulo: string, esperado: string, obtido: string): Conferencia {
  return { rotulo, esperado, obtido, ok: esperado === obtido };
}

/** Confere a fonte contra os números de aceite; tudo é derivado dos dados. */
export function validarFonte(): Conferencia[] {
  const t = totais(TRANSACOES);
  const s = saldosAgregados();
  const alimentacao = filtrar(TRANSACOES, {
    ...SEM_FILTROS,
    categorias: ["FOOD_AND_DRINK"],
  }).filter(ehSaida);
  const datas = TRANSACOES.map((x) => x.data).sort();
  const dentro = TRANSACOES.every(
    (x) => x.data >= ORIGEM.janelaInicio && x.data <= ORIGEM.janelaFim,
  );
  return [
    conferir("Contas", "14", String(CONTAS.length)),
    conferir("Transações", "48", String(TRANSACOES.length)),
    conferir("Transações dentro da janela pesquisada", "sim", dentro ? "sim" : "não"),
    conferir(
      "Primeiro e último registro",
      "06/10/2026 a 25/12/2026",
      `${fmtData(datas[0] ?? "")} a ${fmtData(datas.at(-1) ?? "")}`,
    ),
    conferir("Transações confirmadas", "48", String(t.confirmadas)),
    conferir(
      "Saídas",
      "42 · US$ 33.448,38",
      `${t.saidas.quantidade} · ${fmtCentavos(t.saidas.total)}`,
    ),
    conferir(
      "Entradas",
      "6 · US$ 1.512,66",
      `${t.entradas.quantidade} · ${fmtCentavos(Math.abs(t.entradas.total))}`,
    ),
    conferir(
      "Saídas sem transferências e dívida",
      "30 · US$ 6.587,88",
      `${t.consumo.quantidade} · ${fmtCentavos(t.consumo.total)}`,
    ),
    conferir(
      "Saídas de alimentação",
      "9 · US$ 1.548,99",
      `${alimentacao.length} · ${fmtCentavos(alimentacao.reduce((a, x) => a + x.valorCentavos, 0))}`,
    ),
    conferir(
      "Disponível em Plaid Checking",
      "US$ 100,00",
      fmtSaldoTexto(contaPorId("c1").disponivel),
    ),
    conferir("Depósitos · saldo atual", "US$ 62.589,00", fmtSaldo(s.depositosAtual)),
    conferir("Depósitos · disponível informado", "US$ 61.569,00", fmtSaldo(s.depositosDisponivel)),
    conferir("Investimentos", "US$ 23.952,74", fmtSaldo(s.investimentos)),
    conferir("Dívidas de cartão", "US$ 5.430,00", fmtSaldo(s.dividaCartoes)),
    conferir("Empréstimos", "US$ 158.275,89", fmtSaldo(s.emprestimos)),
    conferir("Limites informados", "US$ 73.148,00", fmtSaldo(s.limites)),
  ];
}
