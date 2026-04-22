# calcolo.py — Calcoli deterministici punteggi SalesCheck
# Portato dal JavaScript del nodo n8n "Calcolo Punteggi Deterministico"


def calcola_punteggi(ai_evaluations: dict, schema: dict, benchmarks: dict) -> dict:
    """Calcola punteggi per dimensione (media pesata), gap, overall e top 3 priorita.

    Args:
        ai_evaluations: dict con q1-q10, ciascuno con "score" e "motivazione"
        schema: SCHEMA_ASSESSMENT con dimensions e questions
        benchmarks: BENCHMARKS con score di riferimento per dimensione

    Returns:
        dict con scores, overall_score, overall_benchmark, top_3_priorities
    """
    dimensioni = {}

    for dim in schema["dimensions"]:
        domande_dim = [
            q for q in schema["questions"]
            if q["dimension_primaria"] == dim["id"]
        ]

        somma_pesata = 0.0
        somma_pesi = 0.0
        dettagli = []

        for q in domande_dim:
            val = ai_evaluations.get(q["id"])
            if val and isinstance(val.get("score"), (int, float)):
                somma_pesata += val["score"] * q["peso"]
                somma_pesi += q["peso"]
                dettagli.append({
                    "id": q["id"],
                    "titolo": q["titolo"],
                    "score": val["score"],
                    "peso": q["peso"],
                    "motivazione": val.get("motivazione", ""),
                })

        score = round(somma_pesata / somma_pesi, 2) if somma_pesi > 0 else 0.0
        bench = benchmarks.get(dim["id"], 3.0)

        dimensioni[dim["id"]] = {
            "label": dim["label"],
            "score": score,
            "max": 5,
            "benchmark": bench,
            "gap": round(score - bench, 2),
            "dettagli": dettagli,
        }

    tutti_score = [d["score"] for d in dimensioni.values()]
    overall_score = round(sum(tutti_score) / len(tutti_score), 2) if tutti_score else 0.0

    priorita = sorted(dimensioni.items(), key=lambda x: x[1]["gap"])[:3]
    top_3 = [
        {
            "id": dim_id,
            "label": dim_data["label"],
            "score": dim_data["score"],
            "benchmark": dim_data["benchmark"],
            "gap": dim_data["gap"],
        }
        for dim_id, dim_data in priorita
    ]

    return {
        "scores": dimensioni,
        "overall_score": overall_score,
        "overall_benchmark": benchmarks.get("overall", 3.0),
        "top_3_priorities": top_3,
    }


def merge_risultato_finale(
    punteggi: dict,
    ai_evaluations: dict,
    analisi_a1: dict,
    analisi_a2: dict,
    analisi_a3: dict,
    ai_report: str,
    modello_llm: str,
) -> dict:
    """Unisce punteggi deterministici + output agenti nel JSON finale.

    Returns:
        dict con la stessa struttura del risultato n8n
    """
    return {
        "ai_evaluations": ai_evaluations,
        "scores": punteggi["scores"],
        "overall_score": punteggi["overall_score"],
        "overall_benchmark": punteggi["overall_benchmark"],
        "top_3_priorities": punteggi["top_3_priorities"],
        "analisi_a1": analisi_a1,
        "analisi_a2": analisi_a2,
        "analisi_a3": analisi_a3,
        "ai_report": ai_report,
        "ai_model_scoring": modello_llm,
        "ai_model_analisi": modello_llm,
        "ai_model_report": modello_llm,
    }
