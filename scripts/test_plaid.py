# /// script
# requires-python = ">=3.11"
# dependencies = ["httpx==0.29.0"]
# ///
"""Testes sem rede e sem credenciais de qualquer usuário."""
import unittest
from unittest.mock import Mock, patch
import plaid_sandbox as bank


class PlaidTest(unittest.TestCase):
    def test_paginacao_por_tamanho_efetivo(self):
        first = {"date": "2026-11-03", "transaction_id": "a"}
        second = {**first, "transaction_id": "b"}
        with patch.object(bank, "post", side_effect=[
            {"total_transactions": 2, "transactions": [first]},
            {"total_transactions": 2, "transactions": [second]},
        ]) as request:
            self.assertEqual(bank.read_transactions({}, "2026-11-01", "2026-11-30"), [first, second])
            self.assertEqual(request.call_args.kwargs["options"]["offset"], 1)

    def test_rejeita_leitura_parcial_ou_duplicada(self):
        single = {"date": "2026-11-02", "transaction_id": "a"}
        for batch in [[], [single, single], [{**single, "date": "2027-02-01"}]]:
            with patch.object(bank, "post", return_value={"total_transactions": 2, "transactions": batch}):
                with self.assertRaises(bank.Failure):
                    bank.read_transactions({}, "2026-11-01", "2026-11-30")

    def test_sem_movimento(self):
        with patch.object(bank, "post", return_value={"total_transactions": 0, "transactions": []}):
            self.assertEqual(bank.read_transactions({}, "2026-11-01", "2026-11-30"), [])

    @patch.object(bank.time, "sleep")
    @patch.object(bank.httpx, "post")
    def test_repeticao_limitada_ao_sandbox(self, request, _sleep):
        request.return_value = Mock(is_success=False)
        request.return_value.json.return_value = {"error_code": "PRODUCT_NOT_READY"}
        with self.assertRaisesRegex(bank.Failure, "preparado"):
            bank.post(dict.fromkeys(["client_id", "secret", "access_token"]), "/transactions/get")
        self.assertEqual(request.call_count, 3)
        self.assertEqual(request.call_args.args[0], "https://sandbox.plaid.com/transactions/get")
        self.assertFalse(request.call_args.kwargs["follow_redirects"])

    @patch.object(bank.httpx, "post")
    def test_erro_privado_nao_vaza(self, request):
        request.return_value = Mock(is_success=False, status_code=400)
        request.return_value.json.return_value = {"error_code": "PRIVADO", "error_message": "PRIVADO"}
        with self.assertRaises(bank.Failure) as raised:
            bank.post(dict.fromkeys(["client_id", "secret", "access_token"]), "/accounts/get")
        self.assertNotIn("PRIVADO", str(raised.exception))
        self.assertEqual(request.call_count, 1)

    def test_projecao_descarta_ids_e_mantem_nulos(self):
        acc = dict(account_id="privado", name="Conta", type="credit", balances={"current": 3.1234})
        tx = dict(account_id="privado", transaction_id="privado", name="Café", amount=-1,
                  date="2026-11-12", pending=True)
        result = bank.snapshot([acc], [tx], "2026-11-01", "2026-11-30")
        self.assertNotIn("privado", str(result))
        self.assertIsNone(result["accounts"][0]["available"])
        self.assertEqual(result["accounts"][0]["current"], 3.1234)
        self.assertEqual(result["transactions"][0]["account"], "c1")
        self.assertEqual(result["transactions"][0]["amount"], -1)
        self.assertTrue(result["transactions"][0]["pending"])

    def test_bloqueia_operacao_de_escrita(self):
        with self.assertRaises(bank.Failure):
            bank.post({}, "/transfer/create")


if __name__ == "__main__":
    unittest.main()
