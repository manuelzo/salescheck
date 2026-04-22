# models.py — Modelli Pydantic per output strutturati SalesCheck
from typing import Literal
from pydantic import BaseModel, Field


class ValutazioneDomanda(BaseModel):
    """Valutazione singola domanda: score 1-5 + motivazione."""
    score: int = Field(ge=1, le=5, description="Punteggio intero da 1 a 5")
    motivazione: str = Field(min_length=1, description="Motivazione costruttiva, max 30 parole")


class AiEvaluations(BaseModel):
    """Valutazioni LLM per tutte le 10 domande dell'assessment."""
    q1: ValutazioneDomanda
    q2: ValutazioneDomanda
    q3: ValutazioneDomanda
    q4: ValutazioneDomanda
    q5: ValutazioneDomanda
    q6: ValutazioneDomanda
    q7: ValutazioneDomanda
    q8: ValutazioneDomanda
    q9: ValutazioneDomanda
    q10: ValutazioneDomanda


class AnalisiA1(BaseModel):
    """Analisi del contesto di mercato (A1)."""
    r0_contesto_mercato: str = Field(min_length=1, description="Sintesi contesto di mercato, max 200 parole")
    r0_fonti_principali: list[str] = Field(description="Lista fonti principali dalle ricerche")
    a1_coerenza: Literal["alta", "media", "bassa", "non_valutabile"] = Field(
        description="Coerenza tra percezione utente e dati reali"
    )
    a1_elementi_coerenti: str = Field(min_length=1, description="Elementi confermati dai dati di mercato")
    a1_elementi_mancanti: str = Field(min_length=1, description="Informazioni rilevanti non menzionate dall'utente")
    a1_rischi_non_menzionati: str = Field(min_length=1, description="Rischi concreti non considerati")
    a1_sintesi: str = Field(min_length=1, description="Sintesi max 100 parole")


class AnalisiA2(BaseModel):
    """Analisi della coerenza strategica (A2)."""
    a2_coerenza_strategia: Literal["alta", "media", "bassa"] = Field(
        description="Coerenza strategia vs contesto reale"
    )
    a2_punti_forza_strategia: str = Field(min_length=1, description="Elementi coerenti con il contesto reale")
    a2_criticita_strategia: str = Field(min_length=1, description="Elementi problematici o non coerenti")
    a2_opportunita_non_colte: str = Field(min_length=1, description="Opportunita non indirizzate dalla strategia")
    a2_sintesi: str = Field(min_length=1, description="Sintesi max 100 parole")


class AnalisiA3(BaseModel):
    """Diagnosi sfide e punti ciechi (A3)."""
    a3_diagnosi_corretta: Literal["si", "parzialmente", "no"] = Field(
        description="L'utente ha identificato correttamente le sfide?"
    )
    a3_sfide_confermate: str = Field(min_length=1, description="Sfide confermate come prioritarie")
    a3_punti_ciechi: str = Field(min_length=1, description="Criticita importanti non menzionate")
    a3_priorita_suggerite: str = Field(min_length=1, description="3 priorita ordinate per impatto")
    a3_sintesi: str = Field(min_length=1, description="Sintesi max 100 parole")


class ReportOutput(BaseModel):
    """Report qualitativo in Markdown."""
    ai_report: str = Field(min_length=200, description="Report Markdown completo, 500-800 parole")
