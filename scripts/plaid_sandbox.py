# /// script
# requires-python = ">=3.11"
# dependencies = ["mcp==1.30.0", "httpx==0.29.0", "pywin32==312; sys_platform == 'win32'"]
# ///
"""Assistente local para o Plaid Sandbox. Não faz parte do site público."""
import argparse
import asyncio
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import time
from datetime import date, timedelta

import httpx

ROOT = Path(__file__).resolve().parents[1]
SERVER = ["--with", "plaid-python==47.0.0", "mcp-server-plaid@0.1.1"]
BASE = "https://sandbox.plaid.com"
BANK = "ins_109508"


class Failure(Exception):
    """Mensagem segura para mostrar ao usuário."""


def vault():
    if sys.platform != "win32":
        raise Failure("O cofre local exige Windows.")
    return Path(os.environ["LOCALAPPDATA"]) / "DioBancoMCP" / "sandbox.dpapi"


def save(data):
    import win32crypt
    target = vault()
    target.parent.mkdir(parents=True, exist_ok=True)
    encrypted = win32crypt.CryptProtectData(json.dumps(data).encode(), "DIO Sandbox", None, None, None, 1)
    temp = target.with_suffix(".new")
    temp.write_bytes(encrypted)
    temp.replace(target)


def credentials():
    import win32crypt
    if not vault().exists():
        raise Failure("Configure a Plaid primeiro com a opção configurar.")
    raw = win32crypt.CryptUnprotectData(vault().read_bytes(), None, None, None, 1)[1]
    return json.loads(raw)


def post(keys, endpoint, **arguments):
    if endpoint not in ("/institutions/get_by_id", "/transactions/get", "/accounts/get"):
        raise Failure("Endpoint fora do escopo da demonstração.")
    body = {"client_id": keys["client_id"], "secret": keys["secret"], **arguments}
    if endpoint != "/institutions/get_by_id":
        body["access_token"] = keys["access_token"]
    for attempt in range(3):
        try:
            response = httpx.post(BASE + endpoint, json=body, timeout=16, follow_redirects=False)
            payload = response.json()
        except (httpx.HTTPError, ValueError):
            raise Failure("Sem resposta válida do Sandbox. Verifique a conexão.") from None
        if response.is_success:
            return payload
        code = payload.get("error_code")
        if code == "PRODUCT_NOT_READY":
            if attempt == 2:
                raise Failure("O extrato ainda está sendo preparado. Consulte novamente depois.")
            time.sleep(3 * (attempt + 1))
        elif code in ("INVALID_API_KEYS", "INVALID_CREDENTIALS", "UNAUTHORIZED_ENVIRONMENT"):
            raise Failure("Confira o Client ID e o Secret da seção Sandbox.")
        elif code == "INVALID_ACCESS_TOKEN":
            raise Failure("O acesso ao Item de teste expirou ou foi revogado.")
        else:
            raise Failure(f"O Sandbox recusou a consulta (HTTP {response.status_code}).")


def configure():
    import tkinter as tk
    from tkinter import ttk, messagebox
    app = tk.Tk()
    app.title("DIO  |  Plaid Sandbox")
    app.resizable(False, False)
    panel = ttk.Frame(app, padding=24)
    panel.grid()
    ttk.Label(panel, text="Conectar ao banco de teste", font=("Segoe UI", 15, "bold")).grid(sticky="w")
    ttk.Label(panel, text="Cole os valores de Developers → Keys. Use somente Sandbox.\n"
              "O Windows protege as chaves no seu perfil, fora do projeto.").grid(sticky="w", pady=(7, 10))
    fields = []
    for name in ("Client ID", "Sandbox secret"):
        ttk.Label(panel, text=name).grid(sticky="w", pady=(9, 3))
        field = ttk.Entry(panel, show="•", width=54, font=("Segoe UI", 11))
        field.grid(sticky="ew")
        fields.append(field)
    message = tk.StringVar(value="A validação consulta apenas sandbox.plaid.com.")
    ttk.Label(panel, textvariable=message, wraplength=435).grid(sticky="w", pady=14)
    ok = False

    def submit():
        nonlocal ok
        client, secret = (field.get().strip() for field in fields)
        if not all(re.fullmatch(r"[a-zA-Z0-9_-]{12,128}", value) for value in (client, secret)):
            message.set("Preencha os dois campos usando os botões de copiar da Plaid.")
            return
        keys = {"client_id": client, "secret": secret}
        button.configure(state="disabled")
        message.set("Validando com a Plaid Sandbox…")
        app.update_idletasks()
        try:
            result = post(keys, "/institutions/get_by_id", institution_id=BANK, country_codes=["US"])
            if result["institution"]["institution_id"] != BANK:
                raise Failure("O banco de teste esperado não foi encontrado.")
            if vault().exists():
                old = credentials()
                if old["client_id"] != client:
                    raise Failure("Já existe outro perfil de teste local. Nada foi alterado.")
                keys = {**old, **keys}
            save(keys)
            ok = True
        except Failure as err:
            message.set(str(err))
        except Exception:
            message.set("Não foi possível validar ou salvar. Nenhuma chave foi exibida.")
        finally:
            button.configure(state="normal")
        if ok:
            for field in fields:
                field.delete(0, "end")
            messagebox.showinfo("Plaid Sandbox", "Chaves validadas e salvas. Pode voltar ao Codex.", parent=app)
            app.destroy()

    button = ttk.Button(panel, text="Validar e salvar neste computador", command=submit)
    button.grid(sticky="ew", ipady=5)
    app.bind("<Return>", lambda event: submit())
    fields[0].focus_set()
    app.eval("tk::PlaceWindow . center")
    app.lift()
    app.mainloop()
    print("Sandbox configurado." if ok else "Janela fechada sem salvar.")


def server_options(keys):
    command = shutil.which("uvx")
    if not command:
        raise Failure("uvx não localizado. Instale o uv e reinicie o terminal.")
    return command, {"PLAID_CLIENT_ID": keys["client_id"], "PLAID_SECRET": keys["secret"]}


async def mcp_client(keys, mode):
    from mcp import ClientSession, StdioServerParameters
    from mcp.client.stdio import stdio_client
    command, env = server_options(keys)
    params = StdioServerParameters(command=command, args=SERVER, env=env)
    with open(os.devnull, "w") as quiet:
        async with stdio_client(params, errlog=quiet) as (reader, writer):
            async with ClientSession(reader, writer) as session:
                await session.initialize()
                names = {tool.name for tool in (await session.list_tools()).tools}
                print("Plaid MCP STDIO:", ", ".join(sorted(names)))
                if mode == "testar":
                    return
                if mode == "docs":
                    tool = next(t for t in (await session.list_tools()).tools if t.name == "search_documentation")
                    field = next(iter(tool.inputSchema["properties"]))
                    reply = await session.call_tool(tool.name, {field: "What is a Sandbox Item? Explain /accounts/get and /transactions/get."})
                    if reply.isError or not reply.content or "error" in reply.content[0].text[:25].lower():
                        raise Failure("O serviço de documentação não respondeu.")
                    print(reply.content[0].text[:1600])
                    return
                reply = await session.call_tool("get_sandbox_access_token", {"initial_products": "transactions"})
                token = re.search(r"Access Token:\s*(access-sandbox-[\w-]+)", reply.content[0].text)
                if reply.isError or not token:
                    raise Failure("A Plaid não retornou um token de Sandbox válido. Confira as chaves.")
                keys["access_token"] = token.group(1)
                save(keys)
                print("Item de teste criado via MCP. Acesso guardado no perfil do Windows.")


def run_client(keys, mode):
    try:
        asyncio.run(asyncio.wait_for(mcp_client(keys, mode), timeout=75))
    except BaseExceptionGroup as group:
        failed = group.subgroup(Failure)
        while isinstance(failed, BaseExceptionGroup):
            failed = failed.exceptions[0]
        if failed:
            raise failed from None
        raise Failure("O servidor MCP da Plaid não concluiu a solicitação.") from None


def read_transactions(keys, start, end):
    records = []
    seen = set()
    expected = None
    while True:
        page = post(keys, "/transactions/get", start_date=start, end_date=end,
                    options={"count": 100, "offset": len(records)})
        if expected is None:
            expected = page["total_transactions"]
        batch = page["transactions"]
        if page["total_transactions"] != expected or (not batch and len(records) < expected):
            raise Failure("O extrato mudou durante a leitura. Repita a consulta.")
        for row in batch:
            if row["transaction_id"] in seen or not start <= row["date"] <= end:
                raise Failure("A API retornou uma duplicata ou data fora do período.")
            seen.add(row["transaction_id"])
            records.append(row)
        if len(records) == expected:
            return records
        if len(records) > expected:
            raise Failure("Total divergente. O extrato não foi salvo.")


def snapshot(accounts, transactions, start, end):
    """Projetar apenas os campos necessários. IDs reais nunca são exportados."""
    aliases = {row["account_id"]: f"c{n}" for n, row in enumerate(accounts, 1)}
    data = {"source": "Plaid Sandbox", "start": start, "end": end, "accounts": [], "transactions": []}
    for row in accounts:
        balances = row["balances"]
        data["accounts"].append({
            "id": aliases[row["account_id"]], "name": row["name"],
            "type": row["type"], "subtype": row.get("subtype"),
            "currency": balances.get("iso_currency_code"), "current": balances.get("current"),
            "available": balances.get("available"), "limit": balances.get("limit"),
        })
    for row in sorted(transactions, key=lambda t: t["date"], reverse=True):
        data["transactions"].append({
            "account": aliases[row["account_id"]], "date": row["date"],
            "description": row["name"], "merchant": row.get("merchant_name"),
            "amount": row["amount"], "currency": row.get("iso_currency_code"),
            "pending": row["pending"], "category": (row.get("personal_finance_category") or {}).get("primary"),
        })
    return data


def export_snapshot(keys):
    today = date.today()
    start, end = (today - timedelta(days=89)).isoformat(), today.isoformat()
    result = post(keys, "/accounts/get")
    if result["item"]["institution_id"] != BANK:
        raise Failure("A instituição difere da esperada. Nada foi exportado.")
    rows = read_transactions(keys, start, end)
    data = snapshot(result["accounts"], rows, start, end)
    public = json.dumps(data, indent=2, ensure_ascii=False, allow_nan=False) + "\n"
    if any(value in public for value in keys.values()) or re.search(r"(?i)(?:access|public|link)-(?:sandbox|production)-", public):
        raise Failure("A exportação contém um campo privado.")
    target = ROOT / "tmp" / "sandbox.json"
    target.parent.mkdir(exist_ok=True)
    target.write_text(public, encoding="utf-8")
    print(f"Plaid Sandbox | First Platypus Bank | {start} a {end}")
    print(f"{len(data['accounts'])} contas, {len(rows)} transações, {sum(t['pending'] for t in rows)} pendentes.")
    print("Recorte local pronto para revisão em tmp/sandbox.json.")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["configurar", "status", "testar", "docs", "mcp", "criar", "consultar"])
    action = parser.parse_args().action
    if action == "configurar":
        return configure()
    if action == "status":
        print("Cofre presente." if vault().is_file() else "Sem chaves locais.")
        return
    if action in ("testar", "docs"):
        # Listar ferramentas e consultar a documentação pública não autentica um Item.
        return run_client(dict.fromkeys(["client_id", "secret"], "offline"), action)
    keys = credentials()
    if action == "mcp":
        command, env = server_options(keys)
        sys.exit(subprocess.call([command, *SERVER], env={**os.environ, **env}))
    if action == "criar":
        if keys.get("access_token"):
            print("Item já configurado. Nenhum novo Item foi criado.")
            return
        return run_client(keys, action)
    if not keys.get("access_token", "").startswith("access-sandbox-"):
        raise Failure("Crie o Item de teste antes da consulta.")
    export_snapshot(keys)


if __name__ == "__main__":
    try:
        main()
    except Failure as error:
        sys.exit(str(error))
    except Exception as error:
        sys.exit(f"Operação interrompida ({type(error).__name__}). Detalhes privados omitidos.")
