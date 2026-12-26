import { describe, expect, it } from "vitest";
import { CONTAS, ORIGEM, TRANSACOES } from "@/mira/dados";
import amostra from "../../docs/sandbox.json";

describe("paridade com o recorte anonimizado da Plaid", () => {
  it("reproduz a janela da consulta e cada conta, inclusive nulos e casas decimais", () => {
    expect(ORIGEM.provedor).toBe(amostra.source);
    expect(ORIGEM.janelaInicio).toBe(amostra.start);
    expect(ORIGEM.janelaFim).toBe(amostra.end);
    expect(
      CONTAS.map((c) => ({
        id: c.id,
        name: c.nome,
        type: c.tipo,
        subtype: c.subtipo,
        currency: ORIGEM.moeda,
        current: Number(c.atual),
        available: c.disponivel === null ? null : Number(c.disponivel),
        limit: c.limite === null ? null : Number(c.limite),
      })),
    ).toStrictEqual(amostra.accounts);
  });

  it("mantém todos os lançamentos, a ordem da API e os sinais em USD", () => {
    expect(
      TRANSACOES.map((t) => ({
        account: t.contaId,
        date: t.data,
        description: t.descricao,
        merchant: t.comerciante,
        amount: t.valorCentavos / 100,
        currency: ORIGEM.moeda,
        pending: t.pendente,
        category: t.categoria,
      })),
    ).toStrictEqual(amostra.transactions);
  });
});
