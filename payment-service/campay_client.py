"""
Campay API Client — Mobile Money Cameroun (MTN & Orange)
Docs : https://campay.net/api/docs/
Demo : https://demo.campay.net/api/
"""
import os, re
from datetime import datetime, timedelta
import httpx

CAMPAY_BASE  = os.getenv("CAMPAY_BASE_URL",  "https://demo.campay.net/api")
CAMPAY_USER  = os.getenv("CAMPAY_USERNAME",  "")
CAMPAY_PASS  = os.getenv("CAMPAY_PASSWORD",  "")

# Cameroun +237 — prefixes opérateurs
_MTN_PREFIXES    = ("670","671","672","673","674","675","676","677","678","679",
                    "650","651","652","653","654","680","681","682","683","684","685")
_ORANGE_PREFIXES = ("690","691","692","693","694","695","696","697","698","699",
                    "655","656","657","658","659")


def detect_operator(phone: str) -> str:
    """Retourne 'mtn', 'orange' ou 'unknown' selon le numéro camerounais."""
    digits = re.sub(r"\D", "", phone)
    if digits.startswith("237"):
        digits = digits[3:]
    if any(digits.startswith(p) for p in _MTN_PREFIXES):
        return "mtn"
    if any(digits.startswith(p) for p in _ORANGE_PREFIXES):
        return "orange"
    return "unknown"


def format_phone_cm(phone: str) -> str:
    """Normalise en 237XXXXXXXXX (format attendu par Campay)."""
    digits = re.sub(r"\D", "", phone)
    if digits.startswith("237"):
        return digits
    return "237" + digits


class CampayClient:
    def __init__(self):
        self._token: str | None = None
        self._token_expiry: datetime | None = None

    async def _token_valid(self) -> bool:
        return bool(
            self._token
            and self._token_expiry
            and datetime.utcnow() < self._token_expiry - timedelta(minutes=2)
        )

    async def get_token(self) -> str:
        if await self._token_valid():
            return self._token
        async with httpx.AsyncClient(timeout=15) as client:
            r = await client.post(
                f"{CAMPAY_BASE}/token/",
                json={"username": CAMPAY_USER, "password": CAMPAY_PASS},
            )
            r.raise_for_status()
            data = r.json()
            self._token = data["token"]
            # Campay tokens expire after 1h
            self._token_expiry = datetime.utcnow() + timedelta(hours=1)
            return self._token

    async def collect(
        self,
        amount: int,
        phone: str,
        description: str,
        external_ref: str,
        webhook_url: str = "",
        redirect_url: str = "",
    ) -> dict:
        """
        Initie un paiement Mobile Money (USSD push vers le téléphone de l'utilisateur).
        Retourne le dict Campay avec `reference` et `status`.
        """
        token = await self.get_token()
        payload = {
            "amount":             str(amount),
            "currency":           "XAF",
            "from":               format_phone_cm(phone),
            "description":        description,
            "external_reference": external_ref,
        }
        if webhook_url:
            payload["webhook_url"]  = webhook_url
        if redirect_url:
            payload["redirect_url"] = redirect_url

        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.post(
                f"{CAMPAY_BASE}/collect/",
                headers={"Authorization": f"Token {token}"},
                json=payload,
            )
            r.raise_for_status()
            return r.json()

    async def check_transaction(self, reference: str) -> dict:
        """
        Vérifie le statut d'une transaction.
        Statuts possibles : PENDING | SUCCESSFUL | FAILED
        """
        token = await self.get_token()
        async with httpx.AsyncClient(timeout=15) as client:
            r = await client.get(
                f"{CAMPAY_BASE}/transaction/{reference}/",
                headers={"Authorization": f"Token {token}"},
            )
            r.raise_for_status()
            return r.json()


# Singleton
campay = CampayClient()
