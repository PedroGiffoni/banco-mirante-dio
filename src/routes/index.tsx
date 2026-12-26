import { createFileRoute } from "@tanstack/react-router";

import { MiraChat } from "@/components/mira/MiraChat";

const TITULO = "Banco Mirante — Mira, seu chat financeiro";
const DESCRICAO =
  "Pergunte à Mira sobre contas, saldos, dívidas e transações em português. Demonstração do Banco Mirante com dados fictícios.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITULO },
      { name: "description", content: DESCRICAO },
      { property: "og:title", content: TITULO },
      { property: "og:description", content: DESCRICAO },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <MiraChat />;
}
