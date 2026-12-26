import { ChevronDown, Info } from "lucide-react";
import { Fragment, useId, useState, type ReactNode } from "react";

import { CATEGORIAS, contaPorId, SUBTIPOS, type Conta, type Transacao } from "@/mira/dados";
import { fmtCentavos, fmtData, fmtSaldoTexto, NAO_INFORMADO } from "@/mira/formato";
import type { Bloco, GrupoContas, Padrao } from "@/mira/motor";

/** Texto com **negrito** simples. */
export function Rico({ texto }: { texto: string }) {
  const partes = texto.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {partes.map((p, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-semibold text-foreground">
            {p}
          </strong>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

function Cartao({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-border bg-card shadow-soft ${className}`}>
      {children}
    </div>
  );
}

function rotulosDaConta(conta: Conta): [string, string, string] {
  switch (conta.tipo) {
    case "credit":
      return ["Saldo atual (dívida)", "Crédito disponível", "Limite"];
    case "loan":
      return ["Saldo atual (devido)", "Crédito disponível", "Limite"];
    default:
      return ["Saldo atual", "Disponível", "Limite"];
  }
}

function Contas({ grupos }: { grupos: GrupoContas[] }) {
  return (
    <div className="space-y-5">
      {grupos.map((g) => (
        <section key={g.titulo} aria-label={g.titulo}>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="font-display text-base font-semibold">{g.titulo}</h3>
            <span className="text-xs text-muted-foreground">
              {g.contas.length} {g.contas.length === 1 ? "conta" : "contas"}
            </span>
          </div>
          {g.nota && <p className="mb-2 text-xs text-muted-foreground">{g.nota}</p>}
          <Cartao>
            <ul className="divide-y divide-border">
              {g.contas.map((c) => {
                const [atual, disponivel, limite] = rotulosDaConta(c);
                const campos: [string, string | null][] = [
                  [atual, c.atual],
                  [disponivel, c.disponivel],
                  [limite, c.limite],
                ];
                return (
                  <li key={c.id} className="px-4 py-3">
                    <p className="font-medium">{c.nome}</p>
                    <p className="text-xs text-muted-foreground">
                      {SUBTIPOS[c.subtipo] ?? c.subtipo}
                    </p>
                    <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-3">
                      {campos.map(([rotulo, valor]) => (
                        <div
                          key={rotulo}
                          className="flex items-baseline justify-between gap-3 sm:block"
                        >
                          <dt className="text-xs text-muted-foreground">{rotulo}</dt>
                          <dd
                            className={
                              valor === null
                                ? "text-sm text-muted-foreground"
                                : "text-sm font-medium tabular-nums"
                            }
                          >
                            {fmtSaldoTexto(valor)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                );
              })}
            </ul>
          </Cartao>
        </section>
      ))}
    </div>
  );
}

function LinhaTransacao({ t }: { t: Transacao }) {
  const entrada = t.valorCentavos < 0;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 px-4 py-3">
      <p className="min-w-0 truncate font-medium" title={t.descricao}>
        {t.descricao}
      </p>
      <p
        className={`text-right font-medium tabular-nums ${entrada ? "text-entrada" : "text-foreground"}`}
      >
        {fmtCentavos(t.valorCentavos)}
      </p>
      <p className="min-w-0 text-xs text-muted-foreground">
        {fmtData(t.data)} · {CATEGORIAS[t.categoria]} · {contaPorId(t.contaId).nome}
      </p>
      <p className="text-right text-xs text-muted-foreground">
        {entrada ? "Entrada" : "Saída"} · {t.pendente ? "Pendente" : "Confirmada"}
      </p>
      <p className="col-span-2 text-xs text-muted-foreground">
        Comerciante: {t.comerciante ?? NAO_INFORMADO}
      </p>
    </li>
  );
}

function Transacoes({
  titulo,
  itens,
  visiveis,
}: {
  titulo: string;
  itens: Transacao[];
  visiveis: number;
}) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  const mostrados = aberto ? itens : itens.slice(0, visiveis);
  const restantes = itens.length - visiveis;
  return (
    <section aria-label={titulo}>
      {visiveis > 0 && <h3 className="mb-2 text-xs font-medium text-muted-foreground">{titulo}</h3>}
      <Cartao>
        {mostrados.length > 0 && (
          <ul id={id} className="divide-y divide-border text-sm">
            {mostrados.map((t) => (
              <LinhaTransacao key={t.id} t={t} />
            ))}
          </ul>
        )}
        {restantes > 0 && (
          <button
            type="button"
            aria-expanded={aberto}
            aria-controls={id}
            onClick={() => setAberto((v) => !v)}
            className={`flex w-full items-center justify-between gap-3 rounded-b-2xl px-4 py-3 text-left text-sm font-medium text-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring ${mostrados.length > 0 ? "border-t border-border" : "rounded-t-2xl"}`}
          >
            <span>
              {aberto
                ? "Recolher registros"
                : visiveis === 0
                  ? `Ver os ${itens.length} ${itens.length === 1 ? "registro" : "registros"} deste cálculo`
                  : `Ver mais ${restantes} ${restantes === 1 ? "registro" : "registros"}`}
            </span>
            <ChevronDown
              aria-hidden="true"
              className={`size-4 shrink-0 transition-transform ${aberto ? "rotate-180" : ""}`}
            />
          </button>
        )}
      </Cartao>
    </section>
  );
}

function Barras({
  titulo,
  itens,
}: {
  titulo: string;
  itens: Extract<Bloco, { tipo: "barras" }>["itens"];
}) {
  const maior = Math.max(...itens.map((i) => i.valor), 1);
  return (
    <section aria-label={titulo}>
      <Cartao className="p-4">
        <h3 className="mb-3 font-display text-base font-semibold">{titulo}</h3>
        <ul className="space-y-3">
          {itens.map((i) => (
            <li key={i.rotulo}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate font-medium">{i.rotulo}</span>
                <span className="shrink-0 font-medium tabular-nums">{i.valorTexto}</span>
              </div>
              <div className="mt-1.5 h-3 rounded-full bg-secondary" aria-hidden="true">
                <div
                  className="barra-mirante h-full rounded-full"
                  style={{ width: `${Math.max((i.valor / maior) * 100, 1.5)}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{i.detalhe}</p>
            </li>
          ))}
        </ul>
      </Cartao>
    </section>
  );
}

function Padroes({ itens }: { itens: Padrao[] }) {
  return (
    <ol className="space-y-4">
      {itens.map((p, n) => (
        <li key={p.titulo}>
          <Cartao className="p-4">
            <div className="flex gap-3">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
              >
                {n + 1}
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-base font-semibold">{p.titulo}</h3>
                <p className="mt-1 text-sm text-foreground/90">{p.resumo}</p>
              </div>
            </div>
            <p className="mt-3 text-xs font-medium text-muted-foreground">
              Evidências nos registros
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm marker:text-serra-3">
              {p.evidencias.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </Cartao>
          <div className="mt-2">
            <Transacoes titulo={`Registros: ${p.titulo}`} itens={p.registros} visiveis={0} />
          </div>
        </li>
      ))}
    </ol>
  );
}

export function BlocoView({ bloco }: { bloco: Bloco }) {
  switch (bloco.tipo) {
    case "texto":
      return (
        <p className="leading-relaxed text-foreground/90">
          <Rico texto={bloco.texto} />
        </p>
      );
    case "aviso":
      return (
        <div className="flex gap-3 rounded-2xl border border-rosa bg-rosa-soft px-4 py-3 text-rosa-foreground">
          <Info
            aria-hidden="true"
            strokeWidth={2.25}
            className="mt-0.5 size-4 shrink-0 text-primary"
          />
          <p className="text-sm leading-relaxed">
            <Rico texto={bloco.texto} />
          </p>
        </div>
      );
    case "metricas":
      return (
        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {bloco.itens.map((m) => (
            <div
              key={m.rotulo}
              className="rounded-2xl border border-border bg-card px-4 py-3 shadow-soft"
            >
              <dt className="text-xs text-muted-foreground">{m.rotulo}</dt>
              <dd className="mt-0.5 font-display text-xl font-extrabold tracking-tight tabular-nums">
                {m.valor}
              </dd>
              {m.nota && <dd className="mt-0.5 text-xs text-muted-foreground">{m.nota}</dd>}
            </div>
          ))}
        </dl>
      );
    case "barras":
      return <Barras titulo={bloco.titulo} itens={bloco.itens} />;
    case "contas":
      return <Contas grupos={bloco.grupos} />;
    case "transacoes":
      return <Transacoes titulo={bloco.titulo} itens={bloco.itens} visiveis={bloco.visiveis} />;
    case "padroes":
      return <Padroes itens={bloco.itens} />;
  }
}
