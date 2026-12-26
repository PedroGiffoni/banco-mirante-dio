// Executa consultas de demonstração em um navegador limpo. Não usa o perfil do usuário.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const site = process.env.MIRANTE_URL ?? "https://banco-mirante-dio.lovable.app";
const salvar = process.argv.includes("--prints");
if (salvar) await mkdir("docs/prints", { recursive: true });
const browser = await chromium.launch({ channel: process.env.MIRANTE_BROWSER ?? "chrome" });
const erros = [];

async function testarTela(width, height) {
  const mobile = width < 800;
  const page = await browser.newPage({
    viewport: { width, height },
    locale: "pt-BR",
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", (error) => erros.push(error.message));
  page.on("request", (request) => {
    if (/(^|\.)(plaid\.com|pluggy\.ai|openai\.com)$/.test(new URL(request.url()).hostname)) {
      erros.push("Chamada externa à API de dados ou IA");
    }
  });
  const botao = (name) => page.getByRole("button", { name, exact: true });
  const campo = page.getByRole("textbox", { name: "Mensagem para a Mira" });
  const respostas = page.getByRole("article", { name: "Resposta da Mira" });
  const inicio = page.getByRole("heading", { name: "Olá, Pedro! Sou a Mira." });
  const aviso = page.getByText("Demonstração · Dados fictícios", { exact: true });

  async function conferirTela(nome) {
    await aviso.waitFor();
    const badge = await aviso.boundingBox();
    assert.ok(badge && badge.y >= 0 && badge.x + badge.width <= width, "Aviso visível em " + nome);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
      nome,
    );
    assert.ok(await campo.isVisible());
    if (salvar) {
      // Espera a rolagem suave terminar sem modificar a página.
      await page.evaluate(async () => {
        const coluna = document.querySelector("main");
        let anterior = -1;
        let estavel = 0;
        for (let i = 0; i < 120 && estavel < 10; i++) {
          await new Promise((ok) => requestAnimationFrame(ok));
          estavel = coluna.scrollTop === anterior ? estavel + 1 : 0;
          anterior = coluna.scrollTop;
        }
      });
      await page.screenshot({ path: "docs/prints/" + nome + ".png", animations: "disabled" });
    }
    console.log("OK", width + "px", nome);
  }

  async function perguntar(pergunta, esperado, atalho = false) {
    const proxima = respostas.nth(await respostas.count());
    if (atalho) {
      await page.getByRole("main").getByRole("button", { name: pergunta, exact: true }).click();
    } else {
      await campo.fill(pergunta);
      await campo.press("Enter");
    }
    await proxima.getByText(esperado).first().waitFor();
    return proxima;
  }
  const resposta = await page.goto(site, { waitUntil: "load", timeout: 45000 });
  assert.equal(resposta?.status(), 200);
  await inicio.waitFor();
  if (["localhost", "127.0.0.1"].includes(new URL(site).hostname)) {
    await page.waitForLoadState("networkidle", { timeout: 35000 });
  }
  if (await botao("Dismiss").isVisible()) await botao("Dismiss").click();
  assert.equal(await botao("Enviar mensagem").isEnabled(), false);
  await conferirTela(mobile ? "inicio-mobile" : "inicio");
  await campo.fill("Teste");
  assert.equal(await botao("Enviar mensagem").isEnabled(), true, "Campo pronto para enviar");
  await campo.press("Shift+Enter");
  assert.equal(await campo.inputValue(), "Teste\n");
  await campo.fill("");
  await perguntar("Quanto gastei com alimentação?", /1\.548,99/, true);
  if (!mobile) await conferirTela("alimentacao");
  await perguntar("Só de dezembro", /516,33/);
  const filtrada = await perguntar("Só na Plaid Checking", /16,33/);
  await filtrada.getByRole("button", { name: /Ver os 2 registros/ }).click();
  await filtrada
    .getByText(/McDonald/)
    .first()
    .waitFor();
  await filtrada
    .getByText(/Starbucks/)
    .first()
    .waitFor();
  await conferirTela(mobile ? "filtros-mobile" : "filtros");
  if (mobile) await botao("Abrir menu").click();
  await botao("Nova conversa").click();
  await inicio.waitFor();
  assert.equal(await respostas.count(), 0);
  if (mobile) {
    await perguntar("Saldo da Plaid Checking", /100,00/);
    assert.match(await respostas.last().innerText(), /110,00/);
    await botao("Extrato da Plaid Checking").waitFor();
    await conferirTela("saldo-mobile");
    await perguntar("Faça um Pix de 100", /Não faço operações bancárias/);
  } else {
    await page.setViewportSize({ width, height: 1320 });
    const padroes = await perguntar("Três padrões dos meus gastos", /35,19/, true);
    assert.match(await padroes.innerText(), /20\.550,00/);
    assert.match(await padroes.innerText(), /96,8%/);
    await conferirTela("padroes");
    await page.setViewportSize({ width, height: 1500 });
    await botao("Sobre os dados").click();
    const dialogo = page.getByRole("dialog");
    await dialogo.getByText("Conferência dos dados").waitFor();
    assert.equal(await dialogo.getByRole("table").count(), 2);
    const saldos = dialogo.getByRole("table").last();
    assert.equal(await saldos.getByRole("row").count(), 15);
    await saldos.scrollIntoViewIfNeeded();
    if (salvar) await page.screenshot({ path: "docs/prints/tabelas.png", animations: "disabled" });
    await page.keyboard.press("Escape");
    await dialogo.waitFor({ state: "hidden" });
    await page.setViewportSize({ width, height });
    await perguntar("Últimas cinco transações", /United Airlines/);
    await conferirTela("extrato");
    await perguntar("Quanto devo no cartão de crédito?", /410,00/);
    await perguntar("Quanto gastei no iFood?", /Não encontrei/);
    await perguntar("Quanto gastei em maio?", /Não encontrei/);
    await perguntar("Faça um Pix de 100", /Não faço operações bancárias/);
    await page
      .getByRole("navigation")
      .getByRole("button", { name: /Quanto gastei com alimenta/ })
      .click();
    await respostas.last().getByText(/16,33/).first().waitFor();
    assert.equal(await respostas.count(), 3);
  }
  await page.close();
}

try {
  await testarTela(1366, 900);
  await testarTela(390, 844);
  assert.deepEqual(erros, []);
  console.log("Consulta, filtros, histórico, recusa de operações e navegação validados.");
} finally {
  if (erros.length) console.error("Erros de página", erros);
  for (const contexto of browser.contexts()) {
    for (const pagina of contexto.pages()) {
      console.error(
        (
          await pagina
            .locator("main")
            .innerText({ timeout: 1500 })
            .catch(() => "")
        ).slice(0, 400),
      );
    }
  }
  await browser.close();
}
