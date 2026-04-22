# tools.py — Strumenti personalizzati per gli agenti SalesCheck
import os
from typing import Type

import httpx
from crewai.tools import BaseTool
from pydantic import BaseModel, Field


class PerplexitySearchInput(BaseModel):
    """Schema di input per la ricerca Perplexity."""
    query: str = Field(description="La query di ricerca da inviare a Perplexity")


class PerplexitySearchTool(BaseTool):
    """Strumento per cercare informazioni di mercato aggiornate tramite Perplexity AI (modello sonar)."""

    name: str = "perplexity_search"
    description: str = (
        "Cerca informazioni di mercato aggiornate usando Perplexity AI. "
        "Utile per ottenere dati quantitativi su dimensioni di mercato, CAGR, "
        "trend, competitor e rischi emergenti. Restituisce testo con citazioni."
    )
    args_schema: Type[BaseModel] = PerplexitySearchInput

    def _run(self, query: str) -> str:
        api_key = os.getenv("PERPLEXITY_API_KEY", "")
        if not api_key:
            return "Ricerca non disponibile: PERPLEXITY_API_KEY non configurata."

        try:
            response = httpx.post(
                "https://api.perplexity.ai/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "sonar",
                    "messages": [{"role": "user", "content": query}],
                    "return_citations": True,
                },
                timeout=30.0,
            )
            response.raise_for_status()
            data = response.json()

            contenuto = data.get("choices", [{}])[0].get("message", {}).get("content", "")
            citazioni = data.get("citations", [])

            risultato = contenuto
            if citazioni:
                risultato += "\n\nFonti:\n"
                for i, url in enumerate(citazioni, 1):
                    risultato += f"[{i}] {url}\n"

            return risultato if risultato.strip() else "Ricerca non disponibile: nessun risultato."

        except httpx.TimeoutException:
            return "Ricerca non disponibile: timeout della richiesta (30s)."
        except httpx.HTTPStatusError as e:
            return f"Ricerca non disponibile: errore API ({e.response.status_code})."
        except Exception as e:
            return f"Ricerca non disponibile: {e}"
