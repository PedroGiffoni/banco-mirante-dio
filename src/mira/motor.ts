import {
  ehConsumo,
  ehSaida,
  filtrar,
  FORA_DO_CONSUMO,
  mesesCom,
  porCategoria,
  porLoja,
  saldosAgregados,
  SEM_FILTROS,
  somar,
  textoDeBusca,
  totais,
  type Filtros,
} from "./calculos";
import {
  CATEGORIAS,
  CONTAS,
  contaPorId,
  ORIGEM,
  TRANSACOES,
  type CodigoCategoria,
  type Conta,
  type Transacao,
} from "./dados";
import { fmtCentavos, fmtData, fmtPercentual, fmtSaldo, limpar, plural } from "./formato";

/* ------------------------------------------------------------------ tipos */

export type Intencao =
  | "contas"
  | "saldos"
  | "ultimas"
  | "gastos"
  | "entradas"
  | "transacoes"
  | "resumo"
  | "padroes"
  | "pendentes"
  | "recusa"
  | "previsao"
  | "origem"
  | "ajuda"
  | "desconhecida";

export interface Metrica {
  rotulo: string;
  valor: string;
  nota: string | null;
}
export interface Barra {
  rotulo: string;
  /** centavos, sempre positivo (só para o tamanho da barra) */
  valor: number;
  valorTexto: string;
  detalhe: string;
}
export interface GrupoContas {
  titulo: string;
  nota: string | null;
  contas: Conta[];
}
export interface Padrao {
  titulo: string;
  resumo: string;
  evidencias: string[];
  registros: Transacao[];
}

export type Bloco =
  | { tipo: "texto"; texto: string }
  | { tipo: "aviso"; texto: string }
  | { tipo: "metricas"; itens: Metrica[] }
  | { tipo: "barras"; titulo: string; itens: Barra[] }
  | { tipo: "contas"; grupos: GrupoContas[] }
  /** visiveis = quantos registros aparecem antes de o usuário abrir a lista (0 = fechada) */
  | { tipo: "transacoes"; titulo: string; itens: Transacao[]; visiveis: number }
  | { tipo: "padroes"; itens: Padrao[] };

export interface Contexto {
  intencao: Intencao;
  filtros: Filtros;
}

export interface Resposta {
  intencao: Intencao;
  blocos: Bloco[];
  /** filtros aplicados, em texto, para mostrar ao usuário */
  filtros: string[];
  /** origem, período e contagem do que foi usado */
  origem: string | null;
  sugestoes: string[];
  contexto: Contexto | null;
}

/* ------------------------------------------------------------- constantes */

const FONTE = `${ORIGEM.provedor} · ${ORIGEM.instituicao} (fictício)`;
const JANELA = `${fmtData(ORIGEM.janelaInicio)} a ${fmtData(ORIGEM.janelaFim)}`;
const DATAS = TRANSACOES.map((t) => t.data).sort();
export const PRIMEIRO_REGISTRO = DATAS[0] ?? ORIGEM.janelaInicio;
export const ULTIMO_REGISTRO = DATAS.at(-1) ?? ORIGEM.janelaFim;
const REGISTROS = `${fmtData(PRIMEIRO_REGISTRO)} a ${fmtData(ULTIMO_REGISTRO)}`;

export const SUGESTOES_INICIAIS = [
  "Mostrar minhas contas",
  "Consultar saldos",
  "Últimas cinco transações",
  "Quanto gastei com alimentação?",
  "Resumo do período",
  "Três padrões dos meus gastos",
] as const;

const MESES = [
  "janeiro",
  "fevereiro",
  "marco",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const MESES_EXIBICAO = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

const NUMEROS: Record<string, number> = {
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
  dez: 10,
  quinze: 15,
  vinte: 20,
};

/** Apelidos de conta, do mais longo ao mais curto para não cortar nomes compostos. */
const APELIDOS_CONTA: [string, string[]][] = (
  [
    ["home equity line of credit", ["c13"]],
    ["cartao de credito empresarial", ["c14"]],
    ["business credit card", ["c14"]],
    ["certificado de deposito", ["c3"]],
    ["financiamento imobiliario", ["c9"]],
    ["financiamento de veiculo", ["c12"]],
    ["financiamento do carro", ["c12"]],
    ["emprestimo estudantil", ["c8"]],
    ["cartao empresarial", ["c14"]],
    ["cartao de credito", ["c4"]],
    ["gestao de caixa", ["c11"]],
    ["cash management", ["c11"]],
    ["conta corrente", ["c1"]],
    ["cartao business", ["c14"]],
    ["student loan", ["c8"]],
    ["money market", ["c5"]],
    ["credit card", ["c4"]],
    ["conta saude", ["c10"]],
    ["home equity", ["c13"]],
    ["auto loan", ["c12"]],
    ["poupanca", ["c2"]],
    ["mortgage", ["c9"]],
    ["hipoteca", ["c9"]],
    ["checking", ["c1"]],
    ["savings", ["c2"]],
    ["saving", ["c2"]],
    ["cartoes", ["c4", "c14"]],
    ["cartao", ["c4", "c14"]],
    ["heloc", ["c13"]],
    ["401k", ["c7"]],
    ["401 k", ["c7"]],
    ["hsa", ["c10"]],
    ["ira", ["c6"]],
    ["cd", ["c3"]],
  ] as [string, string[]][]
).sort((a, b) => b[0].length - a[0].length);

const APELIDOS_CATEGORIA: [RegExp, CodigoCategoria[]][] = [
  [/\btransferencias? (enviadas?|feitas?|de saida)\b/, ["TRANSFER_OUT"]],
  [/\btransferencias? recebidas?\b/, ["TRANSFER_IN"]],
  [/\btransferencias?\b/, ["TRANSFER_OUT", "TRANSFER_IN"]],
  [
    /\bpagamentos? (de|da|das|do|dos) (dividas?|emprestimos?|cartao|cartoes|fatura|faturas)\b|\bfaturas?\b/,
    ["LOAN_PAYMENTS"],
  ],
  [/\b(alimentacao|comida|comer|restaurantes?|lanches?|lanchonetes?|food)\b/, ["FOOD_AND_DRINK"]],
  [/\b(transportes?|mobilidade|corridas?)\b/, ["TRANSPORTATION"]],
  [/\b(viagem|viagens|passagem|passagens|travel)\b/, ["TRAVEL"]],
  [/\b(aluguel|alugueis|contas (da|de) casa|moradia|utilidades)\b/, ["RENT_AND_UTILITIES"]],
  [/\b(cuidados? pessoa(l|is)|bem estar|academia)\b/, ["PERSONAL_CARE"]],
  [/\b(compras gerais|mercadorias?|compras)\b/, ["GENERAL_MERCHANDISE"]],
];

/** Comerciantes da fonte, em forma de busca ("united airlines", "mcdonalds", "fun"...). */
const COMERCIANTES = [
  ...new Set(TRANSACOES.flatMap((t) => (t.comerciante ? [limpar(t.comerciante)] : []))),
].sort((a, b) => b.length - a.length);
const TEXTOS_DE_BUSCA = [...new Set(TRANSACOES.map(textoDeBusca))];

const RE_RECUSA =
  /\b(transfir\w*|transferir|transfere|pix|pague|pagar|quitar|quite|envi(ar|e) (dinheiro|us|\d+)|mand(ar|e) (dinheiro|us|\d+)|sacar|saque|depositar|deposite|bloque\w+|desbloque\w+|cancel\w+|contrat\w+|solicit\w+|aument\w+ (o |meu )?limite|abr(ir|a) (uma )?conta|fech(ar|e) (a |minha )?conta|investir|invista|aplicar|aplique|resgat\w+|agend\w+|parcel\w+|fa(zer|ca|z) (um |uma )?(pagamento|transferencia|deposito|saque))\b/;
const RE_PREVISAO =
  /\b(previs\w+|prever|preveja|projec\w+|projet\w+|vou gastar|vai sobrar|proxim[oa] (mes|semana|ano)|futuro|estimativa|tendencia)\b/;
const RE_ULTIMAS =
  /\bultim[ao]s? (?:(\d+|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|quinze|vinte) )?(?:transac\w*|moviment\w*|lancament\w*|compras?|gastos?|registros?|saidas?|entradas?)\b/;
const RE_RECENTES = /\b(transac\w*|moviment\w*|lancament\w*) (mais )?recentes\b|\bmais recentes\b/;
const RE_TX = /\b(transac\w*|moviment\w*|lancament\w*|extrato|registros?|compras?)\b/;
const RE_SEGUIMENTO = /^(e|so|somente|apenas|agora|mas|tambem|filtr\w+)\b/;

/* ---------------------------------------------------------------- período */

function iso(ano: number, mes: number, dia: number): string {
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}
function dataValida(ano: number, mes: number, dia: number): boolean {
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}
function ultimoDia(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}
function somarDias(data: string, dias: number): string {
  const [a = 0, m = 1, d = 1] = data.split("-").map(Number);
  const r = new Date(Date.UTC(a, m - 1, d + dias));
  return iso(r.getUTCFullYear(), r.getUTCMonth() + 1, r.getUTCDate());
}
function anoDe(texto: string | undefined): number {
  if (!texto) return ORIGEM.ano;
  const n = Number(texto);
  return n < 100 ? 2000 + n : n;
}

interface Periodo {
  inicio: string;
  fim: string;
  rotulo: string;
}

/** Lê um período do texto. "Hoje" é sempre o fim da janela pesquisada (26/12/2026). */
function extrairPeriodo(texto: string): { periodo: Periodo | null; resto: string } {
  const hoje = ORIGEM.janelaFim;
  const D = String.raw`(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?`;

  const intervalo = new RegExp(`${D} (?:a|ate|e) ${D}`).exec(texto);
  if (intervalo) {
    const [tudo, d1, m1, a1, d2, m2, a2] = intervalo;
    const ini = [anoDe(a1 ?? a2), Number(m1), Number(d1)] as const;
    const fim = [anoDe(a2 ?? a1), Number(m2), Number(d2)] as const;
    if (dataValida(...ini) && dataValida(...fim)) {
      const i = iso(...ini);
      const f = iso(...fim);
      return {
        periodo: { inicio: i, fim: f, rotulo: `${fmtData(i)} a ${fmtData(f)}` },
        resto: texto.replace(tudo, " "),
      };
    }
  }

  const dia = new RegExp(D).exec(texto);
  if (dia) {
    const [tudo, d, m, a] = dia;
    const partes = [anoDe(a), Number(m), Number(d)] as const;
    if (dataValida(...partes)) {
      const i = iso(...partes);
      return {
        periodo: { inicio: i, fim: i, rotulo: fmtData(i) },
        resto: texto.replace(tudo, " "),
      };
    }
  }

  const relativos: [RegExp, (m: RegExpExecArray) => Periodo][] = [
    [
      /\b(?:nos |os |dos )?ultimos (\d+) dias\b/,
      (m) => {
        const n = Math.max(1, Number(m[1]));
        const i = somarDias(hoje, -(n - 1));
        return {
          inicio: i,
          fim: hoje,
          rotulo: `últimos ${n} dias (${fmtData(i)} a ${fmtData(hoje)})`,
        };
      },
    ],
    [
      /\b(ultima semana|semana passada|ultimos sete dias)\b/,
      () => {
        const i = somarDias(hoje, -6);
        return {
          inicio: i,
          fim: hoje,
          rotulo: `últimos 7 dias (${fmtData(i)} a ${fmtData(hoje)})`,
        };
      },
    ],
    [
      /\b(este mes|neste mes|deste mes|desse mes|nesse mes|esse mes|mes atual)\b/,
      () => ({
        inicio: `${hoje.slice(0, 8)}01`,
        fim: hoje,
        rotulo: `dezembro de 2026 (até ${fmtData(hoje)})`,
      }),
    ],
    [
      /\b(mes passado|ultimo mes|mes anterior)\b/,
      () => ({ inicio: "2026-11-01", fim: "2026-11-30", rotulo: "novembro de 2026" }),
    ],
    [/\bhoje\b/, () => ({ inicio: hoje, fim: hoje, rotulo: fmtData(hoje) })],
    [
      /\bontem\b/,
      () => {
        const i = somarDias(hoje, -1);
        return { inicio: i, fim: i, rotulo: fmtData(i) };
      },
    ],
    [
      /\b(periodo (todo|inteiro|completo)|todo o periodo|ultimos (3|tres) meses|trimestre)\b/,
      () => ({
        inicio: ORIGEM.janelaInicio,
        fim: ORIGEM.janelaFim,
        rotulo: `período todo (${JANELA})`,
      }),
    ],
  ];
  for (const [re, montar] of relativos) {
    const m = re.exec(texto);
    if (m) return { periodo: montar(m), resto: texto.replace(m[0], " ") };
  }

  const reMes = new RegExp(String.raw`\b(${MESES.join("|")})\b(?: de)?(?: (\d{4}))?`, "g");
  const achados = [...texto.matchAll(reMes)];
  if (achados.length > 0) {
    const pontos = achados.map((m) => ({
      ano: anoDe(m[2]),
      mes: MESES.indexOf(m[1] ?? "") + 1,
    }));
    const chave = (p: { ano: number; mes: number }) => p.ano * 12 + p.mes;
    const menor = pontos.reduce((a, b) => (chave(b) < chave(a) ? b : a));
    const maior = pontos.reduce((a, b) => (chave(b) > chave(a) ? b : a));
    const nome = (p: { ano: number; mes: number }) => MESES_EXIBICAO[p.mes - 1] ?? "";
    const rotulo =
      chave(menor) === chave(maior)
        ? `${nome(menor)} de ${menor.ano}`
        : `${nome(menor)}${menor.ano === maior.ano ? "" : ` de ${menor.ano}`} a ${nome(maior)} de ${maior.ano}`;
    return {
      periodo: {
        inicio: iso(menor.ano, menor.mes, 1),
        fim: iso(maior.ano, maior.mes, ultimoDia(maior.ano, maior.mes)),
        rotulo,
      },
      resto: texto.replace(reMes, " "),
    };
  }

  return { periodo: null, resto: texto };
}

/* ----------------------------------------------------------- interpretação */

export interface Interpretacao {
  intencao: Intencao;
  filtros: Filtros;
  quantidade: number;
  /** grupos de conta pedidos em uma consulta de saldos */
  foco: Conta["tipo"][];
}

function extrairFiltros(pergunta: string): Filtros {
  const lido = extrairPeriodo(limpar(pergunta, true));
  const periodo = lido.periodo;
  let resto = ` ${lido.resto.replace(/\//g, " ").replace(/\bplaid\b/g, " ")} `;

  const categorias: CodigoCategoria[] = [];
  for (const [re, codigos] of APELIDOS_CATEGORIA) {
    const m = re.exec(resto);
    if (m) {
      for (const c of codigos) if (!categorias.includes(c)) categorias.push(c);
      resto = resto.replace(m[0], " ");
    }
  }

  const contas: string[] = [];
  for (const [apelido, ids] of APELIDOS_CONTA) {
    const re = new RegExp(`\\b${apelido}\\b`);
    if (re.test(resto)) {
      for (const id of ids) if (!contas.includes(id)) contas.push(id);
      resto = resto.replace(re, " ");
    }
  }
  contas.sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));

  // Loja: procura no comerciante e também na descrição original.
  let termo: string | null = null;
  const entreAspas = /["“”«]([^"“”»]{2,})["“”»]/.exec(pergunta);
  if (entreAspas?.[1]) termo = limpar(entreAspas[1]);
  if (!termo) termo = COMERCIANTES.find((c) => new RegExp(`\\b${c}\\b`).test(resto)) ?? null;
  if (!termo) {
    const pedido =
      /\b(?:loja|lojas|comerciante|estabelecimento|descricao|buscar?|busque|procur\w+|pesquis\w+)(?: (?:por|pela|pelo|a|o|na|no|da|do|de))? ([a-z0-9]{2,})\b/.exec(
        resto,
      );
    if (pedido?.[1]) termo = pedido[1];
  }
  if (!termo) {
    termo =
      resto
        .split(" ")
        .find((p) => /^[a-z]{4,}$/.test(p) && TEXTOS_DE_BUSCA.some((txt) => txt.includes(p))) ??
      null;
  }

  const entrada = /\b(entradas?|recebi|recebimentos?|recebid[oa]s?|entrou|creditad\w+)\b/.test(
    resto,
  );
  const saida = /\b(saidas?|gastei|gastos?|gastou|despesas?|saiu|paguei|consumo)\b/.test(resto);

  // Um nome ausente na amostra não pode virar uma consulta a todas as saídas.
  if (saida && !termo) {
    const alvo = /\b(?:com|no|na|em) (?:o |a )?([a-z0-9]{3,})\b/.exec(resto)?.[1];
    if (
      alvo &&
      !/^(total|todo|toda|geral|cada|meu|minha|periodo|media|dinheiro|reais|dolares)$/.test(alvo)
    ) {
      termo = alvo;
    }
  }

  return {
    inicio: periodo?.inicio ?? null,
    fim: periodo?.fim ?? null,
    rotuloPeriodo: periodo?.rotulo ?? null,
    contas,
    categorias,
    termo,
    direcao: entrada && !saida ? "entrada" : saida && !entrada ? "saida" : null,
  };
}

export function interpretar(pergunta: string, contexto: Contexto | null = null): Interpretacao {
  const t = limpar(pergunta);
  const filtros = extrairFiltros(pergunta);
  const base = { filtros, quantidade: 5, foco: [] as Conta["tipo"][] };
  const temFiltroTx = Boolean(
    filtros.inicio || filtros.categorias.length > 0 || filtros.termo || filtros.direcao,
  );

  if (RE_RECUSA.test(t)) return { ...base, intencao: "recusa" };
  if (RE_PREVISAO.test(t)) return { ...base, intencao: "previsao" };
  const datas = [...pergunta.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g)];
  if (datas.some(([, dia, mes, ano]) => !dataValida(anoDe(ano), Number(mes), Number(dia)))) {
    return { ...base, intencao: "desconhecida" };
  }
  if (/\b(padrao|padroes|insights?|habitos?)\b/.test(t)) return { ...base, intencao: "padroes" };
  if (/\b(resum\w*|visao geral|panorama)\b/.test(t)) return { ...base, intencao: "resumo" };
  if (/\b(pendent\w*|pendencias?)\b/.test(t)) return { ...base, intencao: "pendentes" };

  const ultimas = RE_ULTIMAS.exec(t);
  if (ultimas || RE_RECENTES.test(t)) {
    const palavra = ultimas?.[1];
    const singular = ultimas ? /^ultim[ao] /.test(ultimas[0]) : false;
    const n = palavra ? (NUMEROS[palavra] ?? Number(palavra)) : singular ? 1 : 5;
    return { ...base, intencao: "ultimas", quantidade: Math.max(1, n) };
  }

  if (
    /\b(origem|fonte|de onde|sobre os dados|pluggy|platypus|dados (sao )?(reais|ficticios))\b/.test(
      t,
    )
  )
    return { ...base, intencao: "origem" };

  if (
    /\b(minhas contas|quais contas|que contas|contas que tenho|(listar?|liste|mostr\w+|ver|veja) (as |todas as |minhas )?contas)\b|^contas$/.test(
      t,
    )
  )
    return { ...base, intencao: "contas" };

  const foco: Conta["tipo"][] = [];
  if (/\b(dividas?|devo|devendo|deve)\b/.test(t)) foco.push("credit", "loan");
  if (/\b(investimentos?|investid[oa])\b/.test(t)) foco.push("investment");
  if (/\b(emprestimos?|financiamentos?)\b/.test(t) && !foco.includes("loan")) foco.push("loan");
  if (
    /\b(saldos?|quanto tenho|disponivel|disponiveis|limites?|patrimonio)\b/.test(t) ||
    foco.length > 0
  )
    return { ...base, intencao: "saldos", foco };

  // Pergunta curta que só acrescenta filtros continua o cálculo anterior.
  const soFiltros = !RE_TX.test(t) && !/\b(gast\w+|despesas?|recebi\w*|quanto)\b/.test(t);
  if (
    contexto &&
    soFiltros &&
    RE_SEGUIMENTO.test(t) &&
    (temFiltroTx || filtros.contas.length > 0) &&
    ["gastos", "entradas", "transacoes", "ultimas", "resumo"].includes(contexto.intencao)
  ) {
    const a = contexto.filtros;
    return {
      ...base,
      intencao: contexto.intencao,
      filtros: {
        inicio: filtros.inicio ?? a.inicio,
        fim: filtros.inicio ? filtros.fim : a.fim,
        rotuloPeriodo: filtros.inicio ? filtros.rotuloPeriodo : a.rotuloPeriodo,
        contas: filtros.contas.length > 0 ? filtros.contas : a.contas,
        categorias: filtros.categorias.length > 0 ? filtros.categorias : a.categorias,
        termo: filtros.termo ?? a.termo,
        direcao: filtros.direcao ?? a.direcao,
      },
    };
  }

  if (filtros.direcao === "entrada") return { ...base, intencao: "entradas" };
  if (filtros.direcao === "saida") return { ...base, intencao: "gastos" };
  if (RE_TX.test(t) || temFiltroTx) return { ...base, intencao: "transacoes" };
  if (filtros.contas.length > 0) return { ...base, intencao: "saldos" };
  if (/\b(oi|ola|bom dia|boa tarde|boa noite|ajuda|o que voce|como funciona|quem e voce)\b/.test(t))
    return { ...base, intencao: "ajuda" };
  return { ...base, intencao: "desconhecida" };
}

/* --------------------------------------------------------------- respostas */

function descreverFiltros(f: Filtros): string[] {
  const lista: string[] = [];
  if (f.rotuloPeriodo) lista.push(`Período: ${f.rotuloPeriodo}`);
  if (f.contas.length > 0)
    lista.push(`Conta: ${f.contas.map((id) => contaPorId(id).nome).join(", ")}`);
  if (f.categorias.length > 0)
    lista.push(`Categoria: ${f.categorias.map((c) => CATEGORIAS[c]).join(", ")}`);
  if (f.termo) lista.push(`Loja ou descrição: “${f.termo}”`);
  if (f.direcao) lista.push(f.direcao === "saida" ? "Só saídas" : "Só entradas");
  return lista;
}

function origemTransacoes(f: Filtros, usadas: number): string {
  return `Fonte: ${FONTE} · Período: ${f.rotuloPeriodo ?? `${JANELA} (registros de ${REGISTROS})`} · ${usadas} de ${TRANSACOES.length} transações`;
}
function origemContas(usadas: number): string {
  return `Fonte: ${FONTE} · Saldos como informados pela fonte · ${usadas} de ${CONTAS.length} contas`;
}

function barras(grupos: { chave: string; quantidade: number; total: number }[]): Barra[] {
  return grupos.map((g) => ({
    rotulo: g.chave,
    valor: Math.abs(g.total),
    valorTexto: fmtCentavos(Math.abs(g.total)),
    detalhe: plural(g.quantidade, "registro", "registros"),
  }));
}

function resposta(
  intencao: Intencao,
  filtros: Filtros,
  blocos: Bloco[],
  origem: string | null,
  sugestoes: string[],
): Resposta {
  return {
    intencao,
    blocos,
    filtros: descreverFiltros(filtros),
    origem,
    sugestoes,
    contexto: { intencao, filtros },
  };
}

function foraDaJanela(f: Filtros): boolean {
  return Boolean(f.inicio && f.fim && (f.fim < ORIGEM.janelaInicio || f.inicio > ORIGEM.janelaFim));
}

function vazio(intencao: Intencao, f: Filtros): Resposta {
  const motivo = foraDaJanela(f)
    ? `Esse período fica fora do que tenho: a consulta cobre ${JANELA}, com registros de ${REGISTROS}.`
    : "Nenhum registro combina com todos esses filtros ao mesmo tempo.";
  return resposta(
    intencao,
    f,
    [
      { tipo: "texto", texto: `**Não encontrei transações para esse pedido.** ${motivo}` },
      { tipo: "texto", texto: "Tente tirar um dos filtros ou escolha um dos caminhos abaixo." },
    ],
    origemTransacoes(f, 0),
    ["Últimas cinco transações", "Quanto gastei em dezembro?", "Resumo do período"],
  );
}

function grupoDeContas(contas: readonly Conta[], foco: Conta["tipo"][]): GrupoContas[] {
  const grupos: [Conta["tipo"], string, string | null][] = [
    ["depository", "Contas de depósito", "Saldo atual e disponível são valores diferentes."],
    ["investment", "Investimentos", null],
    [
      "credit",
      "Cartões de crédito",
      "O saldo atual é dívida; crédito disponível não é dinheiro em conta.",
    ],
    ["loan", "Empréstimos e linhas de crédito", "O saldo atual é o quanto ainda se deve."],
  ];
  return grupos
    .filter(([tipo]) => foco.length === 0 || foco.includes(tipo))
    .map(([tipo, titulo, nota]) => ({
      titulo,
      nota,
      contas: contas.filter((c) => c.tipo === tipo),
    }))
    .filter((g) => g.contas.length > 0);
}

function responderContas(i: Interpretacao): Resposta {
  const contas = i.filtros.contas.length > 0 ? i.filtros.contas.map(contaPorId) : [...CONTAS];
  const grupos = grupoDeContas(contas, []);
  return resposta(
    "contas",
    { ...SEM_FILTROS, contas: i.filtros.contas },
    [
      {
        tipo: "texto",
        texto:
          contas.length === CONTAS.length
            ? `Você tem **${CONTAS.length} contas** no ${ORIGEM.instituicao}, em ${grupos.length} grupos. Mantive os nomes originais da fonte.`
            : `Aqui ${contas.length === 1 ? "está a conta que você pediu" : `estão as ${contas.length} contas que você pediu`}.`,
      },
      { tipo: "contas", grupos },
    ],
    origemContas(contas.length),
    ["Consultar saldos", "Quanto devo?", "Últimas cinco transações"],
  );
}

function responderSaldos(i: Interpretacao): Resposta {
  const filtradas = i.filtros.contas.length > 0;
  const contas = filtradas ? i.filtros.contas.map(contaPorId) : [...CONTAS];
  const grupos = grupoDeContas(contas, i.foco);
  const usadas = grupos.flatMap((g) => g.contas);
  const s = saldosAgregados(usadas);
  const tem = (tipo: Conta["tipo"]) => usadas.some((c) => c.tipo === tipo);

  const metricas: Metrica[] = [];
  if (tem("depository")) {
    metricas.push({
      rotulo: "Depósitos · saldo atual",
      valor: fmtSaldo(s.depositosAtual),
      nota: null,
    });
    metricas.push({
      rotulo: "Depósitos · disponível informado",
      valor:
        s.depositosSemDisponivel.length === usadas.filter((c) => c.tipo === "depository").length
          ? "Não informado"
          : fmtSaldo(s.depositosDisponivel),
      nota:
        s.depositosSemDisponivel.length > 0
          ? `${s.depositosSemDisponivel.map((c) => c.nome).join(", ")}: Não informado`
          : null,
    });
  }
  if (tem("investment"))
    metricas.push({ rotulo: "Investimentos", valor: fmtSaldo(s.investimentos), nota: null });
  if (tem("credit"))
    metricas.push({ rotulo: "Dívidas de cartão", valor: fmtSaldo(s.dividaCartoes), nota: null });
  if (tem("loan"))
    metricas.push({ rotulo: "Empréstimos", valor: fmtSaldo(s.emprestimos), nota: null });
  if (s.contasComLimite > 0)
    metricas.push({
      rotulo: "Limites informados",
      valor: fmtSaldo(s.limites),
      nota: plural(s.contasComLimite, "conta com limite", "contas com limite"),
    });

  const blocos: Bloco[] = [
    {
      tipo: "texto",
      texto: filtradas
        ? `Aqui ${usadas.length === 1 ? "está o saldo da conta" : "estão os saldos das contas"} que você pediu.`
        : "Separei o que é **dinheiro em conta**, **investimento**, **dívida** e **limite**, sem somar coisas diferentes.",
    },
    { tipo: "metricas", itens: metricas },
    { tipo: "contas", grupos },
  ];
  // O saldo vem de /accounts/get. O extrato parcial não serve de memória de cálculo.
  const extrato =
    usadas.length === 1 ? `Extrato da ${usadas[0]?.nome}` : "Últimas cinco transações";
  return resposta(
    "saldos",
    { ...SEM_FILTROS, contas: i.filtros.contas },
    blocos,
    origemContas(usadas.length),
    filtradas
      ? ["Consultar saldos", extrato, "Resumo do período"]
      : ["Quanto devo?", "Saldo da Plaid Checking", "Resumo do período"],
  );
}

function responderUltimas(i: Interpretacao): Resposta {
  const lista = filtrar(TRANSACOES, i.filtros);
  if (lista.length === 0) return vazio("ultimas", i.filtros);
  const itens = lista.slice(0, i.quantidade);
  const pediuMais = i.quantidade > lista.length;
  return resposta(
    "ultimas",
    i.filtros,
    [
      {
        tipo: "texto",
        texto:
          itens.length === 1
            ? "Esta é a sua transação mais recente."
            : `Estas são as suas **${itens.length} transações mais recentes**${pediuMais ? ` (são todas as que existem com esses filtros)` : ""}. Quando a data é a mesma, mantive a ordem em que vieram da fonte.`,
      },
      { tipo: "transacoes", titulo: "Mais recentes primeiro", itens, visiveis: itens.length },
    ],
    origemTransacoes(i.filtros, itens.length),
    ["Quanto gastei com alimentação?", "Só de dezembro", "Resumo do período"],
  );
}

function responderGastos(i: Interpretacao): Resposta {
  const f: Filtros = { ...i.filtros, direcao: "saida" };
  const saidas = filtrar(TRANSACOES, f);
  if (saidas.length === 0) return vazio("gastos", f);
  const t = totais(saidas);
  const especifico = f.categorias.length > 0 || f.termo !== null;
  const blocos: Bloco[] = [];

  if (especifico) {
    const alvo = f.termo
      ? `“${f.termo}”`
      : f.categorias.map((c) => CATEGORIAS[c].toLowerCase()).join(" e ");
    const foraConsumo = saidas.filter((x) => FORA_DO_CONSUMO.includes(x.categoria));
    blocos.push({
      tipo: "texto",
      texto: `Encontrei **${plural(saidas.length, "saída", "saídas")}** com ${alvo}, somando **${fmtCentavos(t.saidas.total)}**.`,
    });
    if (foraConsumo.length > 0)
      blocos.push({
        tipo: "aviso",
        texto:
          foraConsumo.length === saidas.length
            ? "Isso é movimentação de dinheiro (transferência ou pagamento de dívida), não consumo."
            : `${plural(foraConsumo.length, "registro é", "registros são")} transferência ou pagamento de dívida, não consumo.`,
      });
    const lojas = porLoja(saidas);
    if (lojas.length > 1) blocos.push({ tipo: "barras", titulo: "Por loja", itens: barras(lojas) });
    else {
      const meses = mesesCom(saidas);
      if (meses.length > 1)
        blocos.push({
          tipo: "barras",
          titulo: "Por mês",
          itens: meses.map((m) => {
            const doMes = somar(saidas.filter((x) => x.data.startsWith(m)));
            return {
              rotulo: `${MESES_EXIBICAO[Number(m.slice(5)) - 1] ?? m} de ${m.slice(0, 4)}`,
              valor: doMes.total,
              valorTexto: fmtCentavos(doMes.total),
              detalhe: plural(doMes.quantidade, "registro", "registros"),
            };
          }),
        });
    }
  } else {
    blocos.push({
      tipo: "texto",
      texto:
        t.consumo.quantidade > 0
          ? `Seu consumo foi de **${fmtCentavos(t.consumo.total)}** em ${plural(t.consumo.quantidade, "saída", "saídas")}. Transferências e pagamentos de dívida ficam à parte, porque não são consumo.`
          : "Não há consumo nesse recorte: as saídas são transferências ou pagamentos de dívida.",
    });
    blocos.push({
      tipo: "metricas",
      itens: [
        {
          rotulo: "Consumo",
          valor: fmtCentavos(t.consumo.total),
          nota: plural(t.consumo.quantidade, "saída", "saídas"),
        },
        {
          rotulo: "Transferências enviadas",
          valor: fmtCentavos(t.transferenciasEnviadas.total),
          nota: plural(t.transferenciasEnviadas.quantidade, "saída", "saídas"),
        },
        {
          rotulo: "Pagamentos de dívida",
          valor: fmtCentavos(t.pagamentosDivida.total),
          nota: plural(t.pagamentosDivida.quantidade, "saída", "saídas"),
        },
        {
          rotulo: "Todas as saídas",
          valor: fmtCentavos(t.saidas.total),
          nota: plural(t.saidas.quantidade, "saída", "saídas"),
        },
      ],
    });
    const consumo = saidas.filter(ehConsumo);
    if (consumo.length > 0)
      blocos.push({
        tipo: "barras",
        titulo: "Consumo por categoria",
        itens: barras(porCategoria(consumo).map((g) => ({ ...g, chave: CATEGORIAS[g.chave] }))),
      });
  }
  blocos.push({
    tipo: "transacoes",
    titulo: "Registros usados neste cálculo",
    itens: saidas,
    visiveis: 0,
  });
  return resposta("gastos", f, blocos, origemTransacoes(f, saidas.length), [
    f.inicio ? "E no período todo" : "Só de dezembro",
    f.contas.length > 0 ? "Quanto recebi?" : "Só na Plaid Checking",
    "Três padrões dos meus gastos",
  ]);
}

function responderEntradas(i: Interpretacao): Resposta {
  const f: Filtros = { ...i.filtros, direcao: "entrada" };
  const entradas = filtrar(TRANSACOES, f);
  if (entradas.length === 0) return vazio("entradas", f);
  const total = somar(entradas).total;
  const blocos: Bloco[] = [
    {
      tipo: "texto",
      texto: `Você teve **${plural(entradas.length, "entrada", "entradas")}**, somando **${fmtCentavos(Math.abs(total))}**. Na fonte, entradas aparecem com sinal negativo — mantive assim nos registros.`,
    },
  ];
  const grupos = porLoja(entradas);
  if (grupos.length > 1)
    blocos.push({ tipo: "barras", titulo: "Por origem", itens: barras(grupos) });
  blocos.push({
    tipo: "transacoes",
    titulo: "Registros usados neste cálculo",
    itens: entradas,
    visiveis: 0,
  });
  return resposta("entradas", f, blocos, origemTransacoes(f, entradas.length), [
    "Quanto gastei?",
    "Resumo do período",
    "Últimas cinco transações",
  ]);
}

function responderTransacoes(i: Interpretacao): Resposta {
  const lista = filtrar(TRANSACOES, i.filtros);
  if (lista.length === 0) return vazio("transacoes", i.filtros);
  const t = totais(lista);
  const partes: string[] = [];
  if (t.saidas.quantidade > 0)
    partes.push(
      `${plural(t.saidas.quantidade, "saída", "saídas")} (${fmtCentavos(t.saidas.total)})`,
    );
  if (t.entradas.quantidade > 0)
    partes.push(
      `${plural(t.entradas.quantidade, "entrada", "entradas")} (${fmtCentavos(Math.abs(t.entradas.total))})`,
    );
  return resposta(
    "transacoes",
    i.filtros,
    [
      {
        tipo: "texto",
        texto: `Encontrei **${plural(lista.length, "transação", "transações")}**: ${partes.join(" e ")}. ${t.pendentes === 0 ? (lista.length === 1 ? "Está confirmada." : "Todas confirmadas.") : `${t.pendentes} pendentes.`}`,
      },
      { tipo: "transacoes", titulo: "Mais recentes primeiro", itens: lista, visiveis: 6 },
    ],
    origemTransacoes(i.filtros, lista.length),
    [
      i.filtros.inicio ? "E no período todo" : "Só de novembro",
      "Quanto gastei com alimentação?",
      "Resumo do período",
    ],
  );
}

function responderResumo(i: Interpretacao): Resposta {
  const f: Filtros = { ...i.filtros, direcao: null };
  const lista = filtrar(TRANSACOES, f);
  if (lista.length === 0) return vazio("resumo", f);
  const t = totais(lista);
  const s = saldosAgregados();
  const geral = descreverFiltros(f).length === 0;
  const blocos: Bloco[] = [
    {
      tipo: "texto",
      texto: `${geral ? `Entre ${REGISTROS}` : "Nesse recorte"} há **${plural(t.todas, "transação", "transações")}**, ${t.pendentes === 0 ? "todas confirmadas e nenhuma pendente" : `${t.confirmadas} confirmadas e ${t.pendentes} pendentes`}.`,
    },
    {
      tipo: "metricas",
      itens: [
        {
          rotulo: "Saídas",
          valor: fmtCentavos(t.saidas.total),
          nota: plural(t.saidas.quantidade, "registro", "registros"),
        },
        {
          rotulo: "Entradas",
          valor: fmtCentavos(Math.abs(t.entradas.total)),
          nota: plural(t.entradas.quantidade, "registro", "registros"),
        },
        {
          rotulo: "Consumo",
          valor: fmtCentavos(t.consumo.total),
          nota: `${plural(t.consumo.quantidade, "saída", "saídas")}, sem transferências e dívida`,
        },
        {
          rotulo: "Transferências enviadas",
          valor: fmtCentavos(t.transferenciasEnviadas.total),
          nota: plural(t.transferenciasEnviadas.quantidade, "saída", "saídas"),
        },
        {
          rotulo: "Pagamentos de dívida",
          valor: fmtCentavos(t.pagamentosDivida.total),
          nota: plural(t.pagamentosDivida.quantidade, "saída", "saídas"),
        },
      ],
    },
  ];
  const consumo = lista.filter(ehConsumo);
  if (consumo.length > 0)
    blocos.push({
      tipo: "barras",
      titulo: "Consumo por categoria",
      itens: barras(porCategoria(consumo).map((g) => ({ ...g, chave: CATEGORIAS[g.chave] }))),
    });
  if (geral) {
    blocos.push({
      tipo: "texto",
      texto: `Nas ${CONTAS.length} contas, os saldos informados são estes — cada um no seu lugar, sem somar depósito com dívida:`,
    });
    blocos.push({
      tipo: "metricas",
      itens: [
        { rotulo: "Depósitos · saldo atual", valor: fmtSaldo(s.depositosAtual), nota: null },
        { rotulo: "Investimentos", valor: fmtSaldo(s.investimentos), nota: null },
        { rotulo: "Dívidas de cartão", valor: fmtSaldo(s.dividaCartoes), nota: null },
        { rotulo: "Empréstimos", valor: fmtSaldo(s.emprestimos), nota: null },
      ],
    });
  }
  blocos.push({
    tipo: "transacoes",
    titulo: "Registros usados neste resumo",
    itens: lista,
    visiveis: 0,
  });
  return resposta("resumo", f, blocos, origemTransacoes(f, lista.length), [
    "Três padrões dos meus gastos",
    "Consultar saldos",
    geral ? "Só de dezembro" : "Resumo do período",
  ]);
}

export function calcularPadroes(): Padrao[] {
  const saidas = TRANSACOES.filter(ehSaida);
  const totalSaidas = somar(saidas).total;
  const nomeMes = (m: string) => MESES_EXIBICAO[Number(m.slice(5)) - 1] ?? m;
  const listaMeses = (ms: string[]) => ms.map(nomeMes).join(", ");

  const transf = saidas.filter((t) => t.categoria === "TRANSFER_OUT");
  const somaTransf = somar(transf).total;
  const transfPorDescricao = porLoja(transf);

  const comida = saidas.filter((t) => t.categoria === "FOOD_AND_DRINK");
  const somaComida = somar(comida).total;
  const lojasComida = porLoja(comida);
  const maiorLoja = lojasComida[0];

  const uber = saidas.filter((t) => textoDeBusca(t).includes("uber"));
  const somaUber = somar(uber).total;
  const valoresUber = uber.map((t) => t.valorCentavos).sort((a, b) => a - b);
  const contasUber = [...new Set(uber.map((t) => contaPorId(t.contaId).nome))];

  return [
    {
      titulo: "Transferências são a maior parte do que sai",
      resumo: `${plural(transf.length, "transferência enviada soma", "transferências enviadas somam")} ${fmtCentavos(somaTransf)}, ou ${fmtPercentual(somaTransf, totalSaidas)} de todas as saídas (${fmtCentavos(totalSaidas)}). Isso é movimentação de dinheiro, não consumo.`,
      evidencias: [
        ...transfPorDescricao.map(
          (g) =>
            `${g.chave}: ${plural(g.quantidade, "registro", "registros")}, ${fmtCentavos(g.total)} no total`,
        ),
        `Aparecem em ${listaMeses(mesesCom(transf))} de 2026`,
      ],
      registros: transf,
    },
    {
      titulo: "Em alimentação, uma loja concentra quase tudo",
      resumo: maiorLoja
        ? `${plural(comida.length, "saída", "saídas")} de alimentação somam ${fmtCentavos(somaComida)}. ${maiorLoja.chave} responde por ${fmtCentavos(maiorLoja.total)} em ${plural(maiorLoja.quantidade, "registro", "registros")}, ou ${fmtPercentual(maiorLoja.total, somaComida)} da categoria.`
        : "Não há saídas de alimentação nos registros.",
      evidencias: lojasComida.map(
        (g) =>
          `${g.chave}: ${plural(g.quantidade, "registro", "registros")}, ${fmtCentavos(g.total)}`,
      ),
      registros: comida,
    },
    {
      titulo: `Uber aparece com valores pequenos em ${plural(mesesCom(uber).length, "mês", "meses")}`,
      resumo: `${plural(uber.length, "registro", "registros")} de Uber somam ${fmtCentavos(somaUber)}, com média de ${fmtCentavos(uber.length > 0 ? Math.round(somaUber / uber.length) : 0)} por registro.`,
      evidencias: [
        `Valores entre ${fmtCentavos(valoresUber[0] ?? 0)} e ${fmtCentavos(valoresUber.at(-1) ?? 0)}`,
        ...mesesCom(uber).map(
          (m) =>
            `${nomeMes(m)}: ${plural(uber.filter((t) => t.data.startsWith(m)).length, "registro", "registros")}`,
        ),
        `Conta usada: ${contasUber.join(", ")}`,
      ],
      registros: uber,
    },
  ];
}

function responderPadroes(): Resposta {
  return resposta(
    "padroes",
    SEM_FILTROS,
    [
      {
        tipo: "texto",
        texto: `Três padrões que os registros de ${REGISTROS} mostram. São contas feitas sobre o que já aconteceu — **não são previsões**.`,
      },
      { tipo: "padroes", itens: calcularPadroes() },
    ],
    origemTransacoes(SEM_FILTROS, TRANSACOES.length),
    ["Quanto gastei com alimentação?", "Transações do Uber", "Resumo do período"],
  );
}

function responderPendentes(i: Interpretacao): Resposta {
  const lista = filtrar(TRANSACOES, i.filtros);
  const pendentes = lista.filter((t) => t.pendente);
  const blocos: Bloco[] =
    pendentes.length === 0
      ? [
          {
            tipo: "texto",
            texto: `**Nenhuma transação pendente.** ${lista.length === 1 ? "A transação desse recorte está confirmada" : `As ${lista.length} transações desse recorte estão confirmadas`}.`,
          },
        ]
      : [
          {
            tipo: "texto",
            texto: `Há **${pendentes.length} pendentes**, separadas das confirmadas.`,
          },
          { tipo: "transacoes", titulo: "Pendentes", itens: pendentes, visiveis: pendentes.length },
        ];
  return resposta("pendentes", i.filtros, blocos, origemTransacoes(i.filtros, lista.length), [
    "Últimas cinco transações",
    "Resumo do período",
  ]);
}

function simples(
  intencao: Intencao,
  textos: string[],
  sugestoes: string[],
  aviso = false,
): Resposta {
  return {
    intencao,
    blocos: textos.map((texto, n) => ({ tipo: aviso && n === 0 ? "aviso" : "texto", texto })),
    filtros: [],
    origem: null,
    sugestoes,
    contexto: null,
  };
}

export function responder(pergunta: string, contexto: Contexto | null = null): Resposta {
  const i = interpretar(pergunta, contexto);
  switch (i.intencao) {
    case "contas":
      return responderContas(i);
    case "saldos":
      return responderSaldos(i);
    case "ultimas":
      return responderUltimas(i);
    case "gastos":
      return responderGastos(i);
    case "entradas":
      return responderEntradas(i);
    case "transacoes":
      return responderTransacoes(i);
    case "resumo":
      return responderResumo(i);
    case "padroes":
      return responderPadroes();
    case "pendentes":
      return responderPendentes(i);
    case "recusa":
      return simples(
        "recusa",
        [
          "Não faço operações bancárias. Aqui eu só consulto: nenhum pagamento, transferência ou alteração foi feito.",
          "Posso mostrar o que já está registrado, por exemplo:",
        ],
        ["Consultar saldos", "Transferências do período", "Quanto devo?"],
        true,
      );
    case "previsao":
      return simples(
        "previsao",
        [
          `Não faço previsões. Só trabalho com o que está registrado entre ${REGISTROS}.`,
          "Se ajudar, mostro o que já aconteceu:",
        ],
        ["Três padrões dos meus gastos", "Resumo do período", "Quanto gastei em dezembro?"],
        true,
      );
    case "origem":
      return simples(
        "origem",
        [
          `Os dados são **fictícios**: um recorte anonimizado do ${ORIGEM.instituicao}, obtido na ${ORIGEM.provedor}. A Pluggy foi usada só como documentação.`,
          `A consulta cobre ${JANELA}, com ${CONTAS.length} contas e ${TRANSACOES.length} transações registradas de ${REGISTROS}, tudo em dólares americanos. Nada é atualizado ao vivo. Os detalhes estão em **Sobre os dados**, no menu.`,
        ],
        ["Mostrar minhas contas", "Resumo do período"],
      );
    case "ajuda":
      return simples(
        "ajuda",
        [
          "Olá! Eu ajudo você a entender suas contas, saldos, dívidas e movimentações em português.",
          "Você pode combinar filtros numa mesma pergunta — período, conta, categoria e loja. Por exemplo: “quanto gastei com alimentação em dezembro no cartão de crédito”.",
        ],
        [...SUGESTOES_INICIAIS].slice(0, 4),
      );
    default:
      return simples(
        "desconhecida",
        [
          "**Ainda não sei responder isso.** Eu entendo perguntas sobre contas, saldos, dívidas, limites e transações deste recorte de dados.",
          "Experimente um destes caminhos, ou escreva o nome de uma loja, uma categoria ou um mês:",
        ],
        [
          "Consultar saldos",
          "Últimas cinco transações",
          "Quanto gastei com alimentação?",
          "Resumo do período",
        ],
      );
  }
}
