# validation.py
import json
import logging
from typing import Any

from crewai.tasks.task_output import TaskOutput

logger = logging.getLogger("crewai_app")



def valida_output_ricerca_mercato(output: TaskOutput) -> tuple[bool, Any]:
    """Verifica che la ricerca di mercato abbia prodotto risultati non vuoti."""
    testo = output.raw or ""
    if len(testo.strip()) < 50:
        return (False, "Ricerca troppo breve o vuota. Riprova eseguendo entrambe le query.")
    conteggio_non_disponibile = testo.lower().count("ricerca non disponibile")
    if conteggio_non_disponibile >= 2:
        logger.warning("Entrambe le ricerche Perplexity non disponibili, pipeline degradata.")
    return (True, testo)


def valida_output_scoring(output: TaskOutput) -> tuple[bool, Any]:
    """Verifica che lo scoring contenga 10 valutazioni valide (score 1-5 + motivazione)."""
    if output.pydantic:
        return (True, output.pydantic)

    # Fallback: prova a validare dal JSON raw
    try:
        data = json.loads(output.raw) if isinstance(output.raw, str) else output.raw
    except (json.JSONDecodeError, TypeError):
        return (False, "Output non e un JSON valido. Rispondi con un oggetto JSON.")

    domande_attese = [f"q{i}" for i in range(1, 11)]
    for qid in domande_attese:
        val = data.get(qid)
        if not val:
            return (False, f"Valutazione mancante per {qid}. Includi tutte le domande q1-q10.")
        score = val.get("score")
        if not isinstance(score, int) or score < 1 or score > 5:
            return (False, f"Score non valido per {qid}: {score}. Deve essere intero 1-5.")
        if not val.get("motivazione"):
            return (False, f"Motivazione mancante per {qid}.")

    return (True, data)


def valida_output_a1(output: TaskOutput) -> tuple[bool, Any]:
    """Verifica che l'analisi A1 contenga tutti i campi obbligatori."""
    if output.pydantic:
        return (True, output.pydantic)

    try:
        data = json.loads(output.raw) if isinstance(output.raw, str) else output.raw
    except (json.JSONDecodeError, TypeError):
        return (False, "Output non e un JSON valido. Rispondi con un oggetto JSON.")

    campi_obbligatori = [
        "r0_contesto_mercato", "r0_fonti_principali", "a1_coerenza",
        "a1_elementi_coerenti", "a1_elementi_mancanti",
        "a1_rischi_non_menzionati", "a1_sintesi",
    ]
    for campo in campi_obbligatori:
        if not data.get(campo) and data.get(campo) != []:
            return (False, f"Campo '{campo}' mancante o vuoto.")

    coerenza_valide = {"alta", "media", "bassa", "non_valutabile"}
    if data.get("a1_coerenza") not in coerenza_valide:
        return (False, f"a1_coerenza deve essere: {', '.join(coerenza_valide)}. Ricevuto: '{data.get('a1_coerenza')}'")

    return (True, data)


def valida_output_a2(output: TaskOutput) -> tuple[bool, Any]:
    """Verifica che l'analisi A2 contenga tutti i campi obbligatori."""
    if output.pydantic:
        return (True, output.pydantic)

    try:
        data = json.loads(output.raw) if isinstance(output.raw, str) else output.raw
    except (json.JSONDecodeError, TypeError):
        return (False, "Output non e un JSON valido. Rispondi con un oggetto JSON.")

    campi_obbligatori = [
        "a2_coerenza_strategia", "a2_punti_forza_strategia",
        "a2_criticita_strategia", "a2_opportunita_non_colte", "a2_sintesi",
    ]
    for campo in campi_obbligatori:
        if not data.get(campo):
            return (False, f"Campo '{campo}' mancante o vuoto.")

    coerenza_valide = {"alta", "media", "bassa"}
    if data.get("a2_coerenza_strategia") not in coerenza_valide:
        return (False, f"a2_coerenza_strategia deve essere: {', '.join(coerenza_valide)}.")

    return (True, data)


def valida_output_a3(output: TaskOutput) -> tuple[bool, Any]:
    """Verifica che l'analisi A3 contenga tutti i campi obbligatori."""
    if output.pydantic:
        return (True, output.pydantic)

    try:
        data = json.loads(output.raw) if isinstance(output.raw, str) else output.raw
    except (json.JSONDecodeError, TypeError):
        return (False, "Output non e un JSON valido. Rispondi con un oggetto JSON.")

    campi_obbligatori = [
        "a3_diagnosi_corretta", "a3_sfide_confermate",
        "a3_punti_ciechi", "a3_priorita_suggerite", "a3_sintesi",
    ]
    for campo in campi_obbligatori:
        if not data.get(campo):
            return (False, f"Campo '{campo}' mancante o vuoto.")

    diagnosi_valide = {"si", "parzialmente", "no"}
    val = (data.get("a3_diagnosi_corretta") or "").lower().replace("ì", "i")
    if val not in diagnosi_valide:
        return (False, f"a3_diagnosi_corretta deve essere: si, parzialmente, no.")

    return (True, data)


def valida_output_report(output: TaskOutput) -> tuple[bool, Any]:
    """Verifica che il report sia completo e rispetti la struttura."""
    if output.pydantic:
        report = output.pydantic.ai_report
    else:
        report = output.raw or ""

    if len(report) < 200:
        return (False, f"Report troppo corto ({len(report)} caratteri, minimo 200). Espandi il contenuto.")

    return (True, report)
