# crew.py
from crewai import Crew, Process

from agents import AgentiProgetto
from tasks import TaskProgetto

def crea_crew(
    llm_ricerca,
    llm_scoring,
    llm_analisi,
    llm_diagnostico,
    llm_report,
) -> Crew:
    """
    Orchestra la crew SalesCheck: 5 agenti, 6 task sequenziali.

    Args:
        llm_ricerca: LLM per il ricercatore di mercato (Perplexity tool)
        llm_scoring: LLM per il valutatore scoring (rubrica-based)
        llm_analisi: LLM per l'analista mercato (A1 + A2)
        llm_diagnostico: LLM per il diagnostico sfide (A3)
        llm_report: LLM per il redattore report
    """
    fabbrica_agenti = AgentiProgetto()
    fabbrica_task = TaskProgetto()

    # Istanzia agenti
    ricercatore_mercato = fabbrica_agenti.ricercatore_mercato(llm_ricerca)
    valutatore = fabbrica_agenti.valutatore_scoring(llm_scoring)
    analista = fabbrica_agenti.analista_mercato(llm_analisi)
    diagnostico = fabbrica_agenti.diagnostico_sfide(llm_diagnostico)
    redattore = fabbrica_agenti.redattore_report(llm_report)

    # Istanzia task con catena di contesto
    t1_ricerca = fabbrica_task.task_ricerca_mercato(ricercatore_mercato)
    t2_scoring = fabbrica_task.task_scoring(valutatore)
    t3_a1 = fabbrica_task.task_analisi_mercato_a1(analista, t1_ricerca)
    t4_a2 = fabbrica_task.task_coerenza_strategica_a2(analista, t1_ricerca, t3_a1)
    t5_a3 = fabbrica_task.task_diagnosi_sfide_a3(diagnostico, t2_scoring, t3_a1, t4_a2)
    t6_report = fabbrica_task.task_report(redattore, t2_scoring, t3_a1, t4_a2, t5_a3)

    return Crew(
        agents=[ricercatore_mercato, valutatore, analista, diagnostico, redattore],
        tasks=[t1_ricerca, t2_scoring, t3_a1, t4_a2, t5_a3, t6_report],
        process=Process.sequential,
        verbose=True,
        tracing=False,
    )