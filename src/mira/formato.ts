import { decimalParaInteiro } from "./dados";

export const NAO_INFORMADO = "Não informado";

function milhar(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** 11000 -> "US$ 110,00"; negativos mantêm o sinal: "-US$ 500,00". */
export function fmtCentavos(centavos: number): string {
  const abs = Math.abs(centavos);
  const texto = `US$ ${milhar(Math.floor(abs / 100))},${String(abs % 100).padStart(2, "0")}`;
  return centavos < 0 ? `-${texto}` : texto;
}

/** Saldos ficam em décimos de milésimo (4 casas); só a exibição é arredondada. */
export const ESCALA_SALDO = 4;
export function saldoParaInteiro(texto: string): number {
  return decimalParaInteiro(texto, ESCALA_SALDO);
}
export function fmtSaldo(dezMilesimos: number): string {
  return fmtCentavos(Math.round(dezMilesimos / 100));
}
export function fmtSaldoTexto(texto: string | null): string {
  return texto === null ? NAO_INFORMADO : fmtSaldo(saldoParaInteiro(texto));
}

/** Valor exatamente como está na fonte, só com pontuação brasileira: "23.631,9805". */
export function fmtOriginal(texto: string | null): string {
  if (texto === null) return NAO_INFORMADO;
  const [inteiro = "0", fracao = ""] = texto.replace("-", "").split(".");
  const sinal = texto.startsWith("-") ? "-" : "";
  return `${sinal}US$ ${milhar(Number(inteiro))},${fracao.padEnd(2, "0")}`;
}

/** "2026-12-25" -> "25/12/2026" */
export function fmtData(iso: string): string {
  const [a = "", m = "", d = ""] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export function fmtPercentual(parte: number, todo: number): string {
  if (todo === 0) return "0%";
  const decimos = Math.round((parte * 1000) / todo);
  return `${Math.floor(decimos / 10)},${decimos % 10}%`;
}

export function plural(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`;
}

/** minúsculas, sem acentos e sem apóstrofos */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’`´]/g, "");
}

/** normaliza e troca pontuação por espaço; mantém "/" quando pedido (datas) */
export function limpar(texto: string, manterBarra = false): string {
  const padrao = manterBarra ? /[^a-z0-9/]+/g : /[^a-z0-9]+/g;
  return normalizar(texto).replace(padrao, " ").trim();
}
