# ml_module/api/web3_connector.py
import json
import os
from typing import Any

from dotenv import load_dotenv
from web3 import Web3
from web3.middleware import geth_poa_middleware

load_dotenv()  # читає .env з кореня проєкту


class Web3ConfigError(Exception):
    """Помилка конфігурації Web3 / блокчейну."""


def _load_web3_and_contract():
    """
    Ініціалізація Web3 + контракт GrantContract.
    Повертає (web3, account, contract).
    """
    rpc_url = os.getenv("RPC_URL")
    contract_address = os.getenv("CONTRACT_ADDRESS")
    private_key = os.getenv("ADMIN_PRIVATE_KEY")

    if not rpc_url or not contract_address or not private_key:
        raise Web3ConfigError("RPC_URL, CONTRACT_ADDRESS or ADMIN_PRIVATE_KEY not set")

    w3 = Web3(Web3.HTTPProvider(rpc_url))

    # Для локальних / POA мереж
    w3.middleware_onion.inject(geth_poa_middleware, layer=0)

    try:
        account = w3.eth.account.from_key(private_key)
    except Exception as e:
        raise Web3ConfigError(f"Invalid private key: {e}")

    base_dir = os.path.dirname(os.path.dirname(__file__))  # ml_module/
    abi_path = os.path.join(base_dir, "abi", "GrantContract.json")

    if not os.path.exists(abi_path):
        raise Web3ConfigError(f"ABI file not found at {abi_path}")

    with open(abi_path, "r", encoding="utf-8") as f:
        abi = json.load(f)

    contract = w3.eth.contract(
        address=Web3.to_checksum_address(contract_address),
        abi=abi,
    )

    return w3, account, contract


def set_ml_score_onchain(application_id: int, score: int) -> Any:
    """
    Викликає setMLScore(applicationId, score) на GrantContract.
    Повертає receipt транзакції.
    """
    w3, account, contract = _load_web3_and_contract()

    nonce = w3.eth.get_transaction_count(account.address)

    tx = contract.functions.setMLScore(int(application_id), int(score)).build_transaction(
        {
            "from": account.address,
            "nonce": nonce,
            "gas": 300000,
            "gasPrice": w3.to_wei("1", "gwei"),
        }
    )

    signed = account.sign_transaction(tx)
    tx_hash = w3.eth.send_raw_transaction(signed.rawTransaction)
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash)

    print(f"[Web3] setMLScore tx hash: {tx_hash.hex()}")

    return receipt


def get_application_from_chain(application_id: int) -> Any:
    """
    Приклад: зчитати заявку по ID.
    """
    w3, account, contract = _load_web3_and_contract()
    app = contract.functions.applications(int(application_id)).call()
    return app
