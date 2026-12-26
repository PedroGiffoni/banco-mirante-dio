import {
  ArrowRight,
  ArrowUp,
  Database,
  FileText,
  Landmark,
  Menu,
  MessageSquare,
  Plus,
  Receipt,
  RotateCcw,
  Scale,
  TrendingUp,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { responder, SUGESTOES_INICIAIS, type Contexto, type Resposta } from "@/mira/motor";

import { BlocoView } from "./Blocos";
import { AvatarMira, Monograma, Paisagem } from "./Marca";
import { SobreDados } from "./SobreDados";

interface MensagemUsuario {
  id: string;
  papel: "usuario";
  texto: string;
}
interface MensagemMira {
  id: string;
  papel: "mira";
  pergunta: string;
  /** null quando a resposta falhou */
  resposta: Resposta | null;
}
type Mensagem = MensagemUsuario | MensagemMira;

interface Conversa {
  id: string;
  titulo: string;
  mensagens: Mensagem[];
}

const ICONES: LucideIcon[] = [Landmark, Scale, Receipt, Utensils, FileText, TrendingUp];
const ATRASO_MS = 450;

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const focoLateral =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring";

/* ------------------------------------------------------------- barra lateral */

function Lateral({
  conversas,
  ativaId,
  aoNova,
  aoAbrir,
  aoSobre,
}: {
  conversas: Conversa[];
  ativaId: string | null;
  aoNova: () => void;
  aoAbrir: (id: string) => void;
  aoSobre: () => void;
}) {
  return (
    <div className="lateral-mirante flex h-full flex-col text-sidebar-foreground">
      <div className="flex items-center gap-3 px-5 pt-6 pb-5">
        <Monograma className="size-10 shrink-0" />
        <div className="min-w-0">
          <p className="font-display text-lg leading-tight font-extrabold tracking-tight">
            Banco Mirante
          </p>
          <p className="text-xs text-sidebar-muted">Seu dinheiro, com vista clara</p>
        </div>
      </div>

      <div className="px-4">
        <button
          type="button"
          onClick={aoNova}
          className={`flex w-full items-center justify-center gap-2 rounded-full bg-sidebar-primary px-4 py-2.5 text-sm font-bold text-sidebar-primary-foreground shadow-soft transition hover:bg-sidebar-primary/90 ${focoLateral}`}
        >
          <Plus aria-hidden="true" className="size-4" />
          Nova conversa
        </button>
      </div>

      <nav aria-label="Conversas desta sessão" className="mt-6 min-h-0 flex-1 overflow-y-auto px-3">
        <p className="px-2 pb-2 text-xs font-medium tracking-wide text-sidebar-muted uppercase">
          Histórico da sessão
        </p>
        {conversas.length === 0 ? (
          <p className="px-2 text-sm leading-relaxed text-sidebar-muted">
            Suas conversas aparecem aqui. Elas ficam só nesta sessão e somem ao recarregar a página.
          </p>
        ) : (
          <ul className="space-y-1">
            {conversas.map((c) => {
              const ativa = c.id === ativaId;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => aoAbrir(c.id)}
                    aria-current={ativa ? "true" : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition ${focoLateral} ${ativa ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent/60"}`}
                  >
                    <MessageSquare
                      aria-hidden="true"
                      className="size-4 shrink-0 text-sidebar-muted"
                    />
                    <span className="min-w-0 truncate">{c.titulo}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      <div className="space-y-1 border-t border-sidebar-border px-3 py-3">
        <button
          type="button"
          onClick={aoSobre}
          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-sidebar-accent/60 ${focoLateral}`}
        >
          <Database aria-hidden="true" className="size-4 shrink-0 text-sidebar-muted" />
          Sobre os dados
        </button>
        <div className="flex items-center gap-3 px-2.5 py-2">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold"
          >
            PG
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Pedro Giffoni</p>
            <p className="truncate text-xs text-sidebar-muted">Cliente · perfil de demonstração</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ mensagens */

function Digitando() {
  return (
    <div className="mira-entra flex items-center gap-3" role="status">
      <AvatarMira className="size-8 shrink-0" />
      <span className="sr-only">Mira está consultando os registros…</span>
      <span aria-hidden="true" className="flex gap-1.5 rounded-full bg-secondary px-4 py-3">
        {[0, 1, 2].map((n) => (
          <span
            key={n}
            className="mira-ponto size-1.5 rounded-full bg-primary"
            style={{ animationDelay: `${n * 0.15}s` }}
          />
        ))}
      </span>
    </div>
  );
}

function RespostaMira({
  mensagem,
  ultima,
  ocupado,
  aoEnviar,
  aoRepetir,
}: {
  mensagem: MensagemMira;
  ultima: boolean;
  ocupado: boolean;
  aoEnviar: (texto: string) => void;
  aoRepetir: (mensagem: MensagemMira) => void;
}) {
  const r = mensagem.resposta;
  return (
    <article aria-label="Resposta da Mira" className="mira-entra flex gap-3">
      <AvatarMira className="mt-0.5 hidden size-8 shrink-0 sm:block" />
      <div className="min-w-0 flex-1 space-y-4">
        {r === null ? (
          <div role="alert" className="rounded-2xl border border-destructive/40 bg-card px-4 py-3">
            <p className="font-medium">Não consegui montar essa resposta.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Algo falhou ao ler os registros. Seus dados não foram alterados.
            </p>
            <button
              type="button"
              onClick={() => aoRepetir(mensagem)}
              disabled={ocupado}
              className={`mt-3 inline-flex items-center gap-2 rounded-lg border border-input px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:opacity-60 ${foco}`}
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              Tentar de novo
            </button>
          </div>
        ) : (
          <>
            {r.filtros.length > 0 && (
              <ul aria-label="Filtros aplicados" className="flex flex-wrap gap-1.5">
                {r.filtros.map((f) => (
                  <li
                    key={f}
                    className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                  >
                    {f}
                  </li>
                ))}
              </ul>
            )}
            {r.blocos.map((b, i) => (
              <BlocoView key={i} bloco={b} />
            ))}
            {r.origem && (
              <p className="text-xs leading-relaxed text-muted-foreground">{r.origem}</p>
            )}
            {ultima && r.sugestoes.length > 0 && (
              <ul aria-label="Sugestões de próxima pergunta" className="flex flex-wrap gap-2 pt-1">
                {r.sugestoes.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => aoEnviar(s)}
                      disabled={ocupado}
                      className={`rounded-full border border-input bg-card px-3 py-1.5 text-sm text-foreground transition hover:border-primary hover:bg-accent disabled:opacity-60 ${foco}`}
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </article>
  );
}

function BoasVindas({ aoEnviar }: { aoEnviar: (texto: string) => void }) {
  return (
    <div className="mira-entra pt-6 pb-4 sm:pt-10">
      <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
        Olá, Pedro! Sou a Mira.
      </h2>
      <p className="mt-2 text-lg text-muted-foreground">O que você quer entender hoje?</p>
      <Paisagem className="mt-6 h-40 w-full rounded-3xl border border-border sm:h-52" />
      <ul className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {SUGESTOES_INICIAIS.map((s, i) => {
          const Icone = ICONES[i] ?? MessageSquare;
          return (
            <li key={s}>
              <button
                type="button"
                onClick={() => aoEnviar(s)}
                className={`group flex w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 text-left shadow-soft transition hover:border-primary/50 hover:bg-accent ${foco}`}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-card text-primary">
                  <Icone aria-hidden="true" strokeWidth={1.75} className="size-4.5" />
                </span>
                <span className="min-w-0 flex-1 font-medium">{s}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------- campo */

function Campo({ ocupado, aoEnviar }: { ocupado: boolean; aoEnviar: (texto: string) => void }) {
  const [texto, setTexto] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const vazio = texto.trim().length === 0;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [texto]);

  const enviar = () => {
    if (vazio || ocupado) return;
    aoEnviar(texto);
    setTexto("");
    ref.current?.focus();
  };

  const aoTeclar = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      enviar();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        enviar();
      }}
      className="mx-auto w-full max-w-[760px] px-4 pt-2 pb-3 sm:pb-4"
    >
      <div className="flex items-end gap-2 rounded-3xl border border-input bg-card p-2 pl-4 shadow-soft transition focus-within:border-primary focus-within:ring-3 focus-within:ring-ring/20">
        <label htmlFor="mensagem-mira" className="sr-only">
          Mensagem para a Mira
        </label>
        <textarea
          id="mensagem-mira"
          ref={ref}
          rows={1}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={aoTeclar}
          placeholder="Pergunte algo à Mira"
          aria-describedby="dica-campo"
          className="max-h-42 min-h-10 flex-1 resize-none bg-transparent py-2 text-base leading-6 outline-hidden placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          disabled={vazio || ocupado}
          aria-label="Enviar mensagem"
          className={`flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground ${foco}`}
        >
          <ArrowUp aria-hidden="true" className="size-5" />
        </button>
      </div>
      <p id="dica-campo" className="mt-2 text-center text-xs text-muted-foreground">
        Enter envia · Shift+Enter quebra a linha · A Mira só consulta, não movimenta dinheiro
      </p>
    </form>
  );
}

/* -------------------------------------------------------------------- app */

export function MiraChat() {
  const [conversas, setConversas] = useState<Conversa[]>([]);
  const [ativaId, setAtivaId] = useState<string | null>(null);
  const [ocupadoEm, setOcupadoEm] = useState<string | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);
  const [sobreAberto, setSobreAberto] = useState(false);

  const contador = useRef(0);
  const conversasRef = useRef(conversas);
  conversasRef.current = conversas;
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ultimaPergunta = useRef<HTMLDivElement>(null);
  const painel = useRef<HTMLElement>(null);
  const novoId = (prefixo: string) => `${prefixo}-${++contador.current}`;

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    },
    [],
  );

  const ativa = conversas.find((c) => c.id === ativaId) ?? null;
  const mensagens = ativa?.mensagens ?? [];
  const ocupado = ocupadoEm !== null;
  const totalMensagens = mensagens.length;

  useEffect(() => {
    // Mover apenas a conversa mantém o cabeçalho e o aviso de demonstração visíveis.
    const area = painel.current;
    if (!area) return;
    const pergunta = ultimaPergunta.current;
    if (!pergunta) {
      area.scrollTop = 0;
      return;
    }
    const deslocamento = pergunta.getBoundingClientRect().top - area.getBoundingClientRect().top;
    area.scrollTo({
      top: area.scrollTop + deslocamento - 16,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [totalMensagens, ativaId]);

  const acrescentar = (conversaId: string, mensagem: Mensagem) =>
    setConversas((lista) =>
      lista.map((c) => (c.id === conversaId ? { ...c, mensagens: [...c.mensagens, mensagem] } : c)),
    );

  const calcular = useCallback((conversaId: string, pergunta: string) => {
    setOcupadoEm(conversaId);
    temporizador.current = setTimeout(() => {
      let resposta: Resposta | null = null;
      try {
        const anteriores = conversasRef.current.find((c) => c.id === conversaId)?.mensagens ?? [];
        let contexto: Contexto | null = null;
        for (const m of anteriores) if (m.papel === "mira") contexto = m.resposta?.contexto ?? null;
        resposta = responder(pergunta, contexto);
      } catch (erro) {
        console.error("Mira: falha ao responder", erro);
      }
      acrescentar(conversaId, { id: `m-${++contador.current}`, papel: "mira", pergunta, resposta });
      setOcupadoEm(null);
    }, ATRASO_MS);
  }, []);

  const enviar = (bruto: string) => {
    const texto = bruto.trim();
    if (!texto || ocupado) return;
    const mensagem: MensagemUsuario = { id: novoId("m"), papel: "usuario", texto };
    let conversaId = ativaId;
    if (conversaId === null) {
      const nova: Conversa = {
        id: novoId("c"),
        titulo: texto.length > 44 ? `${texto.slice(0, 43).trimEnd()}…` : texto,
        mensagens: [mensagem],
      };
      conversaId = nova.id;
      setConversas((lista) => [nova, ...lista]);
      setAtivaId(nova.id);
    } else {
      acrescentar(conversaId, mensagem);
    }
    calcular(conversaId, texto);
  };

  const repetir = (m: MensagemMira) => {
    if (ocupado || !ativaId) return;
    const id = ativaId;
    setConversas((lista) =>
      lista.map((c) =>
        c.id === id ? { ...c, mensagens: c.mensagens.filter((x) => x.id !== m.id) } : c,
      ),
    );
    calcular(id, m.pergunta);
  };

  const novaConversa = () => {
    setAtivaId(null);
    setMenuAberto(false);
    document.getElementById("mensagem-mira")?.focus();
  };
  const abrirConversa = (id: string) => {
    setAtivaId(id);
    setMenuAberto(false);
  };
  const abrirSobre = () => {
    setMenuAberto(false);
    setSobreAberto(true);
  };

  const lateral = (
    <Lateral
      conversas={conversas}
      ativaId={ativaId}
      aoNova={novaConversa}
      aoAbrir={abrirConversa}
      aoSobre={abrirSobre}
    />
  );
  const indiceUltimaPergunta = mensagens.map((m) => m.papel).lastIndexOf("usuario");

  return (
    <div className="fixed inset-0 flex h-dvh overflow-hidden bg-background">
      <aside aria-label="Banco Mirante" className="hidden w-72 shrink-0 lg:block">
        {lateral}
      </aside>

      <Sheet open={menuAberto} onOpenChange={setMenuAberto}>
        <SheetContent
          side="left"
          className="w-[86vw] max-w-xs border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetTitle className="sr-only">Menu do Banco Mirante</SheetTitle>
          <SheetDescription className="sr-only">
            Nova conversa, histórico da sessão e informações sobre os dados.
          </SheetDescription>
          {lateral}
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center gap-2 border-b border-border/70 px-3 py-2.5 min-[380px]:gap-3 sm:px-5">
          <button
            type="button"
            onClick={() => setMenuAberto(true)}
            aria-label="Abrir menu"
            className={`flex size-10 shrink-0 items-center justify-center rounded-xl hover:bg-accent lg:hidden ${foco}`}
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
          <AvatarMira className="hidden size-9 shrink-0 min-[360px]:flex" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-lg leading-tight font-extrabold tracking-tight">
              Mira
            </h1>
            <p className="hidden truncate text-xs text-muted-foreground sm:block">
              Assistente do Banco Mirante · só consulta
            </p>
          </div>
          <p className="shrink-0 rounded-full border border-rosa bg-rosa-soft px-3 py-1 text-xs font-bold text-rosa-foreground">
            Demonstração · Dados fictícios
          </p>
        </header>

        <main ref={painel} className="min-h-0 flex-1 overflow-y-auto" tabIndex={-1}>
          <div className="mx-auto w-full max-w-[760px] px-4 pb-6">
            {mensagens.length === 0 ? (
              <BoasVindas aoEnviar={enviar} />
            ) : (
              <div
                role="log"
                aria-live="polite"
                aria-label="Conversa com a Mira"
                className="space-y-6 py-6"
              >
                {mensagens.map((m, i) =>
                  m.papel === "usuario" ? (
                    <div
                      key={m.id}
                      ref={i === indiceUltimaPergunta ? ultimaPergunta : undefined}
                      className="flex scroll-mt-4 justify-end"
                    >
                      <p className="max-w-[85%] bolha-mirante rounded-3xl rounded-br-lg px-4 py-2.5 shadow-soft break-words whitespace-pre-wrap text-primary-foreground">
                        <span className="sr-only">Você: </span>
                        {m.texto}
                      </p>
                    </div>
                  ) : (
                    <RespostaMira
                      key={m.id}
                      mensagem={m}
                      ultima={i === mensagens.length - 1}
                      ocupado={ocupado}
                      aoEnviar={enviar}
                      aoRepetir={repetir}
                    />
                  ),
                )}
                {ocupadoEm === ativaId && ocupado && <Digitando />}
                {/* espaço para a última pergunta subir ao topo */}
                <div aria-hidden="true" className="h-[30dvh]" />
              </div>
            )}
          </div>
        </main>

        <div className="border-t border-border/70 bg-background">
          <Campo ocupado={ocupado} aoEnviar={enviar} />
        </div>
      </div>

      <SobreDados aberto={sobreAberto} aoMudar={setSobreAberto} />
    </div>
  );
}
