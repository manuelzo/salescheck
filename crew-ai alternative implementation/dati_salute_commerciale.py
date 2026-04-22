# dati_salute_commerciale.py — Carica configurazione SalesCheck da file JSON
import json
from pathlib import Path

_CONFIG_PATH = Path(__file__).resolve().parent / "config" / "salescheck_config.json"


def _carica_config() -> dict:
    """Carica e restituisce il contenuto di config/salescheck_config.json."""
    with open(_CONFIG_PATH, encoding="utf-8") as f:
        return json.load(f)


_config = _carica_config()

SCHEMA_ASSESSMENT: dict = _config["schema_assessment"]
RUBRICA_V1_1: dict = _config["rubrica_v1_1"]
BENCHMARKS: dict = _config["benchmarks"]
