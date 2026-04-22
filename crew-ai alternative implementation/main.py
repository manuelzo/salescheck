# main.py
import json
import os
import sys
from datetime import datetime
from pathlib import Path

from openai import APIConnectionError, RateLimitError, AuthenticationError

from config import carica_configurazione, LLMFactory
from crew import crea_crew
from logging_config import configura_logging, logger

def _formatta_mapping(schema: dict) -> str:
    """Formatta il mapping domande -> dimensioni e pesi come stringa leggibile."""
    righe = []
    for q in schema["questions"]:
        righe.append(f"- {q['id']}: dimensione \"{q['dimension_primaria']}\", peso {q['peso']}")
    return "\n".join(righe)


def _carica_input(percorso: str) -> tuple[dict, str]:
    """Carica risposte e lingua da un file JSON di input."""
    from pathlib import Path
    percorso_file = Path(percorso)
    if not percorso_file.exists():
        raise FileNotFoundError(f"File di input non trovato: {percorso}")
    with open(percorso_file, encoding="utf-8") as f:
        data = json.load(f)
    answers = data.get("answers", data)
    language = data.get("language", "it")
    return answers, language


def main():
    """Entry point per la pipeline SalesCheck multi-agente."""
    from calcolo import calcola_punteggi, merge_risultato_finale
    from dati_salute_commerciale import SCHEMA_ASSESSMENT, RUBRICA_V1_1, BENCHMARKS

    # 1. Carica configurazione
    carica_configurazione()
    configura_logging()
    logger.info("Avvio pipeline SalesCheck multi-agente")

    # 2. Carica dati utente da file JSON
    percorso_input = sys.argv[2] if len(sys.argv) > 2 else "input/test-response-acme.json"
    answers, language = _carica_input(percorso_input)
    logger.info("Input caricato da: %s (%d domande, lingua: %s)", percorso_input, len(answers), language)

    # 3. Prepara inputs per interpolazione CrewAI
    inputs = {
        "answers_json": json.dumps(answers, indent=2, ensure_ascii=False),
        "rubrica_json": json.dumps(RUBRICA_V1_1, indent=2, ensure_ascii=False),
        "schema_mapping": _formatta_mapping(SCHEMA_ASSESSMENT),
        "benchmarks_json": json.dumps(BENCHMARKS, indent=2, ensure_ascii=False),
        "language": language,
        "q1_contesto": answers["q1"]["risposta"][:500],
        "q2_strategia": answers["q2"]["risposta"][:500],
        "q2_risposta": answers["q2"]["risposta"],
        "q10_risposta": answers["q10"]["risposta"],
    }

    # 4. Crea LLM per ogni agente (configurabili indipendentemente)
    llm_ricerca = LLMFactory.openai("gpt-4o-mini", temperature=0.3, max_tokens=2048)
    llm_scoring = LLMFactory.claude(temperature=0.2, max_tokens=4096)
    llm_analisi = LLMFactory.claude(temperature=0.3, max_tokens=4096)
    llm_diagnostico = LLMFactory.claude(temperature=0.3, max_tokens=4096)
    llm_report = LLMFactory.claude(temperature=0.4, max_tokens=4096)

    # 5. Crea e lancia la crew
    crew = crea_crew(
        llm_ricerca, llm_scoring, llm_analisi, llm_diagnostico, llm_report,
    )

    try:
        risultato_crew = crew.kickoff(inputs=inputs)
    except AuthenticationError:
        logger.error("Chiave API non valida o mancante")
        sys.exit(1)
    except RateLimitError:
        logger.error("Rate limit raggiunto — riprovare tra qualche secondo")
        sys.exit(1)
    except APIConnectionError:
        logger.error("Impossibile connettersi all'API LLM")
        sys.exit(1)
    except TimeoutError:
        logger.error("Timeout durante l'esecuzione di un task")
        sys.exit(1)
    except Exception as e:
        logger.error("Errore imprevisto: %s", e)
        sys.exit(1)

    # 6. Estrai output strutturati dai task
    task_outputs = risultato_crew.tasks_output

    # Task 2 (scoring) — indice 1
    scoring_output = task_outputs[1]
    if scoring_output.pydantic:
        ai_evaluations = scoring_output.pydantic.model_dump()
    else:
        ai_evaluations = json.loads(scoring_output.raw)

    # Task 3 (A1) — indice 2
    a1_output = task_outputs[2]
    if a1_output.pydantic:
        analisi_a1 = a1_output.pydantic.model_dump()
    else:
        analisi_a1 = json.loads(a1_output.raw)

    # Task 4 (A2) — indice 3
    a2_output = task_outputs[3]
    if a2_output.pydantic:
        analisi_a2 = a2_output.pydantic.model_dump()
    else:
        analisi_a2 = json.loads(a2_output.raw)

    # Task 5 (A3) — indice 4
    a3_output = task_outputs[4]
    if a3_output.pydantic:
        analisi_a3 = a3_output.pydantic.model_dump()
    else:
        analisi_a3 = json.loads(a3_output.raw)

    # Task 6 (report) — indice 5
    report_output = task_outputs[5]
    if report_output.pydantic:
        ai_report = report_output.pydantic.ai_report
    else:
        ai_report = report_output.raw

    # 7. Calcolo deterministico punteggi
    punteggi = calcola_punteggi(ai_evaluations, SCHEMA_ASSESSMENT, BENCHMARKS)

    # 8. Token usage aggregati
    usage = risultato_crew.token_usage
    token_usage = {
        "total_tokens": usage.total_tokens,
        "prompt_tokens": usage.prompt_tokens,
        "completion_tokens": usage.completion_tokens,
        "cached_prompt_tokens": usage.cached_prompt_tokens,
        "successful_requests": usage.successful_requests,
    }

    # 9. Merge risultato finale
    risultato_finale = merge_risultato_finale(
        punteggi=punteggi,
        ai_evaluations=ai_evaluations,
        analisi_a1=analisi_a1,
        analisi_a2=analisi_a2,
        analisi_a3=analisi_a3,
        ai_report=ai_report,
        modello_llm="claude-haiku-4-5-20251001",
    )
    risultato_finale["token_usage"] = token_usage

    # 10. Output
    print("\n" + "=" * 60)
    print("RISULTATO FINALE SALESCHECK")
    print("=" * 60)
    print(json.dumps(risultato_finale, indent=2, ensure_ascii=False))

    # 11. Salva input + risultato in output/
    os.makedirs("output", exist_ok=True)
    nome_input = Path(percorso_input).stem
    timestamp = datetime.now().strftime("%y-%m-%d-%H-%M")
    nome_output = f"{timestamp}-{nome_input}-output.json"
    percorso_output = os.path.join("output", nome_output)

    output_completo = {
        "input": answers,
        "language": language,
        "risultato": risultato_finale,
    }
    with open(percorso_output, "w", encoding="utf-8") as f:
        json.dump(output_completo, f, indent=2, ensure_ascii=False)

    logger.info("Output salvato in: %s", percorso_output)

    return risultato_finale


if __name__ == "__main__":
    main()
