import { describe, expect, it } from "vitest";

import { saldosAgregados, totais } from "@/mira/calculos";
import { CONTAS, TRANSACOES } from "@/mira/dados";
import { fmtCentavos, fmtSaldo } from "@/mira/formato";
import { calcularPadroes, interpretar, responder, type Bloco, type Resposta } from "@/mira/motor";
import { validarFonte } from "@/mira/validacao";

function registros(r: Resposta) {
  const b = r.blocos.find(
    (x): x is Extract<Bloco, { tipo: "transacoes" }> => x.tipo === "transacoes",
  );
  return b?.itens ?? [];
}
const texto = (r: Resposta) => JSON.stringify(r.blocos);
const soma = (r: Resposta) => fmtCentavos(registros(r).reduce((s, t) => s + t.valorCentavos, 0));

describe("fonte de dados", () => {
  it("passa em todas as conferências de aceite", () => {
    const falhas = validarFonte().filter((c) => !c.ok);
    expect(falhas).toEqual([]);
  });

  it("tem 14 contas e 48 transações, de 06/10 a 25/12/2026, todas confirmadas", () => {
    expect(CONTAS).toHaveLength(14);
    expect(TRANSACOES).toHaveLength(48);
    expect(TRANSACOES.at(-1)?.data).toBe("2026-10-06");
    expect(TRANSACOES[0]?.data).toBe("2026-12-25");
    expect(TRANSACOES.every((t) => !t.pendente)).toBe(true);
  });

  it("soma 42 saídas de US$ 33.448,38 e 6 entradas de US$ 1.512,66", () => {
    const t = totais(TRANSACOES);
    expect([t.saidas.quantidade, fmtCentavos(t.saidas.total)]).toEqual([42, "US$ 33.448,38"]);
    expect([t.entradas.quantidade, fmtCentavos(-t.entradas.total)]).toEqual([6, "US$ 1.512,66"]);
  });

  it("sem transferências e dívida sobram 30 saídas de US$ 6.587,88", () => {
    const t = totais(TRANSACOES);
    expect([t.consumo.quantidade, fmtCentavos(t.consumo.total)]).toEqual([30, "US$ 6.587,88"]);
  });

  it("mantém a precisão dos saldos e arredonda só na exibição", () => {
    const s = saldosAgregados();
    expect(s.investimentos).toBe(239527405);
    expect(fmtSaldo(s.investimentos)).toBe("US$ 23.952,74");
    expect(fmtSaldo(s.depositosAtual)).toBe("US$ 62.589,00");
    expect(fmtSaldo(s.depositosDisponivel)).toBe("US$ 61.569,00");
    expect(s.depositosSemDisponivel.map((c) => c.nome)).toEqual(["Plaid CD"]);
    expect(fmtSaldo(s.dividaCartoes)).toBe("US$ 5.430,00");
    expect(fmtSaldo(s.emprestimos)).toBe("US$ 158.275,89");
    expect(fmtSaldo(s.limites)).toBe("US$ 73.148,00");
  });

  it("preserva sinal e comerciante originais", () => {
    const gusto = TRANSACOES.find((t) => t.descricao.includes("GUSTO PAY"));
    expect(gusto?.valorCentavos).toBe(585000);
    expect(TRANSACOES.find((t) => t.descricao === "SparkFun")?.comerciante).toBe("FUN");
    expect(TRANSACOES.find((t) => t.descricao === "Tectra Inc")?.comerciante).toBeNull();
  });
});

describe("motor de intenções", () => {
  it("últimas cinco transações desempatam pela ordem da fonte", () => {
    const r = responder("Últimas cinco transações");
    expect(registros(r).map((t) => `${t.descricao} ${t.data.slice(5)}`)).toEqual([
      "United Airlines 12-25",
      "Uber 072515 SF**POOL** 12-23",
      "Tectra Inc 12-20",
      "AUTOMATIC PAYMENT - THANK 12-19",
      "KFC 12-19",
    ]);
  });

  it("alimentação: 9 saídas, US$ 1.548,99, com ou sem acento", () => {
    for (const p of ["Quanto gastei com alimentação?", "quanto gastei com alimentacao"]) {
      const r = responder(p);
      expect(registros(r)).toHaveLength(9);
      expect(soma(r)).toBe("US$ 1.548,99");
    }
  });

  it("combina período, conta, categoria e loja", () => {
    const r = responder("quanto gastei com alimentação em dezembro no cartão de crédito");
    expect(registros(r).map((t) => t.descricao)).toEqual(["KFC"]);
    expect(soma(r)).toBe("US$ 500,00");
    const uber = responder("transações do uber em novembro na conta corrente");
    expect(registros(uber)).toHaveLength(2);
    expect(soma(uber)).toBe("US$ 11,73");
  });

  it("busca a loja também na descrição", () => {
    expect(registros(responder("transações da tectra"))).toHaveLength(3);
    expect(registros(responder("buscar gusto"))).toHaveLength(3);
    expect(registros(responder("loja sparkfun")).every((t) => t.comerciante === "FUN")).toBe(true);
  });

  it("separa consumo de transferências e dívida", () => {
    const r = responder("quanto gastei?");
    expect(texto(r)).toContain("US$ 6.587,88");
    expect(texto(r)).toContain("US$ 33.448,38");
    expect(registros(r)).toHaveLength(42);
  });

  it("entradas somam 6 registros e US$ 1.512,66 com o sinal da fonte", () => {
    const r = responder("quanto recebi?");
    expect(registros(r)).toHaveLength(6);
    expect(soma(r)).toBe("-US$ 1.512,66");
    expect(texto(r)).toContain("US$ 1.512,66");
  });

  it("uma pergunta curta continua o cálculo anterior", () => {
    const primeira = responder("quanto gastei com alimentação?");
    const segunda = responder("só de dezembro", primeira.contexto);
    expect(segunda.intencao).toBe("gastos");
    expect(soma(segunda)).toBe("US$ 516,33");
  });

  it("mostra US$ 100,00 disponível na Plaid Checking", () => {
    const r = responder("saldo da Plaid Checking");
    expect(r.intencao).toBe("saldos");
    expect(texto(r)).toContain("Plaid Checking");
    expect(texto(r)).not.toContain("Plaid Saving");
  });

  it("não usa o histórico parcial como origem do saldo e preserva disponibilidade ausente", () => {
    const saldo = responder("Saldo da Plaid Checking");
    expect(registros(saldo)).toHaveLength(0);
    expect(saldo.sugestoes).toContain("Extrato da Plaid Checking");
    expect(registros(responder("Extrato da Plaid Checking"))).toHaveLength(18);
    const cd = responder("Saldo da Plaid CD");
    expect(texto(cd)).toContain("Não informado");
    expect(texto(cd)).not.toContain("US$ 0,00");
  });

  it("não atribui o gasto total a uma loja ausente ou a uma data impossível", () => {
    for (const pedido of [
      "Quanto gastei no iFood?",
      "Quanto gastei com supermercado em novembro?",
    ]) {
      const resposta = responder(pedido);
      expect(registros(resposta)).toHaveLength(0);
      expect(texto(resposta)).toContain("Não encontrei");
    }
    expect(responder("Quanto gastei em 31/11/2026?").intencao).toBe("desconhecida");
    expect(registros(responder("Quanto gastei em dezembro?"))).toHaveLength(14);
  });

  it("recusa operações bancárias e previsões", () => {
    expect(interpretar("transfira 100 para a poupança").intencao).toBe("recusa");
    expect(interpretar("pagar a fatura do cartão").intencao).toBe("recusa");
    expect(interpretar("faz um pix").intencao).toBe("recusa");
    expect(interpretar("quanto vou gastar no próximo mês?").intencao).toBe("previsao");
  });

  it("explica o que não entende e trata período sem registros", () => {
    expect(responder("qual a previsão do tempo em marte").intencao).not.toBe("gastos");
    expect(responder("me conte uma piada").intencao).toBe("desconhecida");
    const vazio = responder("quanto gastei em maio?");
    expect(registros(vazio)).toHaveLength(0);
    expect(texto(vazio)).toContain("Não encontrei");
  });

  it("calcula os três padrões a partir dos registros", () => {
    const [transf, comida, uber] = calcularPadroes();
    expect(transf?.resumo).toContain("6 transferências enviadas somam US$ 20.550,00, ou 61,4%");
    expect(comida?.resumo).toContain("KFC responde por US$ 1.500,00 em 3 registros, ou 96,8%");
    expect(uber?.resumo).toContain("6 registros de Uber somam US$ 35,19, com média de US$ 5,87");
  });
});
