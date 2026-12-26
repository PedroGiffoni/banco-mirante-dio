import { CONTAS, type CodigoCategoria, type Conta, type Transacao } from "./dados";
import { limpar, saldoParaInteiro } from "./formato";

export type Direcao = "saida" | "entrada";

export interface Filtros {
  /** AAAA-MM-DD, inclusive */
  inicio: string | null;
  fim: string | null;
  rotuloPeriodo: string | null;
  contas: string[];
  categorias: CodigoCategoria[];
  /** busca livre na descrição e no comerciante */
  termo: string | null;
  direcao: Direcao | null;
}

export const SEM_FILTROS: Filtros = {
  inicio: null,
  fim: null,
  rotuloPeriodo: null,
  contas: [],
  categorias: [],
  termo: null,
  direcao: null,
};

/** Transferências e pagamentos de dívida movimentam dinheiro, mas não são consumo. */
export const FORA_DO_CONSUMO: readonly CodigoCategoria[] = [
  "TRANSFER_OUT",
  "TRANSFER_IN",
  "LOAN_PAYMENTS",
];

export const ehSaida = (t: Transacao) => t.valorCentavos > 0;
export const ehEntrada = (t: Transacao) => t.valorCentavos < 0;
export const ehConsumo = (t: Transacao) => ehSaida(t) && !FORA_DO_CONSUMO.includes(t.categoria);

export function textoDeBusca(t: Transacao): string {
  return limpar(`${t.descricao} ${t.comerciante ?? ""}`);
}

export function filtrar(lista: readonly Transacao[], f: Filtros): Transacao[] {
  const termo = f.termo ? limpar(f.termo) : null;
  return lista.filter((t) => {
    if (f.inicio && t.data < f.inicio) return false;
    if (f.fim && t.data > f.fim) return false;
    if (f.contas.length > 0 && !f.contas.includes(t.contaId)) return false;
    if (f.categorias.length > 0 && !f.categorias.includes(t.categoria)) return false;
    if (f.direcao === "saida" && !ehSaida(t)) return false;
    if (f.direcao === "entrada" && !ehEntrada(t)) return false;
    if (termo && !textoDeBusca(t).includes(termo)) return false;
    return true;
  });
}

export interface Soma {
  quantidade: number;
  /** centavos, com o sinal da fonte */
  total: number;
}

export function somar(lista: readonly Transacao[]): Soma {
  return { quantidade: lista.length, total: lista.reduce((s, t) => s + t.valorCentavos, 0) };
}

export interface Totais {
  todas: number;
  saidas: Soma;
  entradas: Soma;
  consumo: Soma;
  transferenciasEnviadas: Soma;
  pagamentosDivida: Soma;
  pendentes: number;
  confirmadas: number;
}

export function totais(lista: readonly Transacao[]): Totais {
  const saidas = lista.filter(ehSaida);
  return {
    todas: lista.length,
    saidas: somar(saidas),
    entradas: somar(lista.filter(ehEntrada)),
    consumo: somar(lista.filter(ehConsumo)),
    transferenciasEnviadas: somar(saidas.filter((t) => t.categoria === "TRANSFER_OUT")),
    pagamentosDivida: somar(saidas.filter((t) => t.categoria === "LOAN_PAYMENTS")),
    pendentes: lista.filter((t) => t.pendente).length,
    confirmadas: lista.filter((t) => !t.pendente).length,
  };
}

export interface Grupo<K extends string = string> {
  chave: K;
  quantidade: number;
  total: number;
}

/** Agrupa somando centavos; maior total primeiro e, no empate, quem aparece antes na fonte. */
export function agrupar<K extends string>(
  lista: readonly Transacao[],
  chave: (t: Transacao) => K,
): Grupo<K>[] {
  const mapa = new Map<K, Grupo<K>>();
  for (const t of lista) {
    const k = chave(t);
    const g = mapa.get(k) ?? { chave: k, quantidade: 0, total: 0 };
    g.quantidade += 1;
    g.total += t.valorCentavos;
    mapa.set(k, g);
  }
  return [...mapa.values()].sort((a, b) => Math.abs(b.total) - Math.abs(a.total));
}

export const porCategoria = (lista: readonly Transacao[]) => agrupar(lista, (t) => t.categoria);
/** Usa o comerciante da fonte; quando é null, a descrição original. */
export const porLoja = (lista: readonly Transacao[]) =>
  agrupar(lista, (t) => t.comerciante ?? t.descricao);

export interface SaldosAgregados {
  /** tudo em décimos de milésimo de dólar */
  depositosAtual: number;
  depositosDisponivel: number;
  depositosSemDisponivel: Conta[];
  investimentos: number;
  dividaCartoes: number;
  emprestimos: number;
  limites: number;
  contasComLimite: number;
}

function soma(contas: readonly Conta[], campo: "atual" | "disponivel" | "limite"): number {
  return contas.reduce((s, c) => {
    const v = c[campo];
    return v === null ? s : s + saldoParaInteiro(v);
  }, 0);
}

export function saldosAgregados(contas: readonly Conta[] = CONTAS): SaldosAgregados {
  const depositos = contas.filter((c) => c.tipo === "depository");
  return {
    depositosAtual: soma(depositos, "atual"),
    // Só contas de depósito: crédito disponível de cartão não é dinheiro em conta.
    depositosDisponivel: soma(depositos, "disponivel"),
    depositosSemDisponivel: depositos.filter((c) => c.disponivel === null),
    investimentos: soma(
      contas.filter((c) => c.tipo === "investment"),
      "atual",
    ),
    dividaCartoes: soma(
      contas.filter((c) => c.tipo === "credit"),
      "atual",
    ),
    emprestimos: soma(
      contas.filter((c) => c.tipo === "loan"),
      "atual",
    ),
    limites: soma(contas, "limite"),
    contasComLimite: contas.filter((c) => c.limite !== null).length,
  };
}

/** Meses (AAAA-MM) em que há registros, do mais antigo ao mais recente. */
export function mesesCom(lista: readonly Transacao[]): string[] {
  return [...new Set(lista.map((t) => t.data.slice(0, 7)))].sort();
}
