import { Check, X } from "lucide-react";
import { useMemo } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CATEGORIAS, CONTAS, ORIGEM, TRANSACOES, type CodigoCategoria } from "@/mira/dados";
import { fmtData, fmtOriginal } from "@/mira/formato";
import { PRIMEIRO_REGISTRO, ULTIMO_REGISTRO } from "@/mira/motor";
import { validarFonte } from "@/mira/validacao";

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="font-display text-base font-semibold">{titulo}</h3>
      {children}
    </section>
  );
}

export function SobreDados({
  aberto,
  aoMudar,
}: {
  aberto: boolean;
  aoMudar: (v: boolean) => void;
}) {
  const conferencias = useMemo(validarFonte, []);
  const codigos = Object.keys(CATEGORIAS) as CodigoCategoria[];
  return (
    <Dialog open={aberto} onOpenChange={aoMudar}>
      <DialogContent className="max-h-[88dvh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-xl font-extrabold tracking-tight">
            Sobre os dados
          </DialogTitle>
          <DialogDescription>
            Demonstração com dados fictícios. Nenhuma informação pessoal real é usada.
          </DialogDescription>
          <p className="w-fit rounded-full border border-rosa bg-rosa-soft px-3 py-1 text-xs font-bold text-rosa-foreground">
            Projeto educacional independente · Bradesco × DIO
          </p>
        </DialogHeader>

        <div className="space-y-6 text-sm">
          <Secao titulo="De onde vêm">
            <ul className="list-disc space-y-1 pl-5 text-foreground/90">
              <li>
                Recorte fictício e anonimizado do {ORIGEM.instituicao}, obtido com MCP e APIs da{" "}
                {ORIGEM.provedor}. A Pluggy foi usada apenas como documentação.
              </li>
              <li>
                Janela pesquisada: {fmtData(ORIGEM.janelaInicio)} a {fmtData(ORIGEM.janelaFim)}.
                Registros encontrados: {fmtData(PRIMEIRO_REGISTRO)} a {fmtData(ULTIMO_REGISTRO)}.
              </li>
              <li>
                {CONTAS.length} contas e {TRANSACOES.length} transações, tudo em dólares americanos
                (US$).
              </li>
              <li>
                Os dados ficam guardados no próprio app. Nada é atualizado ao vivo, e a Mira não usa
                inteligência artificial externa: as respostas são contas feitas sobre estes
                registros.
              </li>
              <li>As conversas ficam só na memória desta sessão e somem ao recarregar a página.</li>
            </ul>
          </Secao>

          <Secao titulo="Como a Mira lê os números">
            <ul className="list-disc space-y-1 pl-5 text-foreground/90">
              <li>
                Valor positivo é saída; valor negativo é entrada. Os sinais da fonte são mantidos.
              </li>
              <li>
                Transações são somadas em centavos. Saldos mantêm a precisão da fonte e só a
                exibição é arredondada.
              </li>
              <li>
                Saldo atual, disponível, dívidas e limites aparecem separados. Crédito disponível de
                cartão não é dinheiro em conta.
              </li>
              <li>Transferências e pagamentos de dívida não contam como consumo.</li>
              <li>Em datas iguais, vale a ordem em que os registros vieram da fonte.</li>
              <li>
                Campo vazio na fonte aparece como “Não informado”. O comerciante é mostrado como
                veio.
              </li>
              <li>“Hoje” é sempre {fmtData(ORIGEM.janelaFim)}, o fim da janela pesquisada.</li>
            </ul>
          </Secao>

          <Secao titulo="Conferência dos dados">
            <ul className="divide-y divide-border rounded-xl border border-border">
              {conferencias.map((c) => (
                <li
                  key={c.rotulo}
                  className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 px-3 py-2"
                >
                  {c.ok ? (
                    <Check aria-label="Confere" className="mt-0.5 size-4 text-entrada" />
                  ) : (
                    <X aria-label="Não confere" className="mt-0.5 size-4 text-destructive" />
                  )}
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span>{c.rotulo}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {c.obtido}
                      {!c.ok && ` (esperado: ${c.esperado})`}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </Secao>

          <Secao titulo="Categorias">
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left">
                <thead className="bg-muted text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Como aparece
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Código original
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      Registros
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {codigos.map((codigo) => (
                    <tr key={codigo}>
                      <td className="px-3 py-2">{CATEGORIAS[codigo]}</td>
                      <td className="px-3 py-2 font-mono text-xs">{codigo}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {TRANSACOES.filter((t) => t.categoria === codigo).length}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Secao>

          <Secao titulo="Saldos como estão na fonte">
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left">
                <thead className="bg-muted text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Conta
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      Atual
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      Disponível
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      Limite
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {CONTAS.map((c) => (
                    <tr key={c.id}>
                      <th scope="row" className="px-3 py-2 font-normal">
                        {c.nome}
                        <span className="block text-xs text-muted-foreground">
                          {c.tipo} · {c.subtipo}
                        </span>
                      </th>
                      {[c.atual, c.disponivel, c.limite].map((v, i) => (
                        <td
                          key={i}
                          className={`px-3 py-2 text-right tabular-nums whitespace-nowrap ${v === null ? "text-muted-foreground" : ""}`}
                        >
                          {fmtOriginal(v)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Secao>
        </div>
      </DialogContent>
    </Dialog>
  );
}
