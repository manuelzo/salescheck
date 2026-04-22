# tasks.py
from crewai import Task

from models import AiEvaluations, AnalisiA1, AnalisiA2, AnalisiA3, ReportOutput
from validation import (
    valida_output_ricerca_mercato,
    valida_output_scoring,
    valida_output_a1,
    valida_output_a2,
    valida_output_a3,
    valida_output_report,
)


class TaskProgetto:

    def task_ricerca_mercato(self, agente) -> Task:
        return Task(
            description=(
                "Esegui 2 ricerche di mercato usando lo strumento perplexity_search.\n\n"
                "RICERCA 1 — Mercato:\n"
                "Query: \"Dimensioni del mercato, crescita (CAGR), previsioni e trend "
                "principali per il settore descritto: {q1_contesto}. Fornisci dati "
                "quantitativi recenti sul mercato italiano ed europeo.\"\n\n"
                "RICERCA 2 — Competitor:\n"
                "Query: \"Principali competitor, trend di consumo, innovazioni e rischi "
                "emergenti nel settore descritto: {q1_contesto}. Strategia dichiarata: "
                "{q2_strategia}. Fornisci informazioni su dinamiche competitive, nuovi "
                "entranti e cambiamenti nella domanda.\"\n\n"
                "Esegui entrambe le ricerche e riporta integralmente i risultati con "
                "le fonti/citazioni URL per ciascuna."
            ),
            expected_output=(
                "Risultati completi delle due ricerche di mercato con:\n"
                "1. Testo completo della ricerca sul mercato (dimensioni, CAGR, previsioni)\n"
                "2. Testo completo della ricerca sui competitor (trend, rischi)\n"
                "3. Lista delle fonti/citazioni URL per ciascuna ricerca"
            ),
            agent=agente,
            guardrail=valida_output_ricerca_mercato,
        )

    def task_scoring(self, agente) -> Task:
        return Task(
            description=(
                "Valuta le risposte dell'utente all'assessment \"Sales Health Check\" "
                "assegnando un punteggio da 1 a 5 a ciascuna domanda (q1-q10).\n\n"
                "REGOLE DI SCORING:\n"
                "1. Per ogni domanda: score (intero 1-5) + motivazione (max 30 parole)\n"
                "2. Basati ESCLUSIVAMENTE sulla rubrica di valutazione fornita\n"
                "3. Valuta lo STATO DELL'ORGANIZZAZIONE, non la qualita della scrittura\n"
                "4. Risposta vaga/evasiva = segnale negativo sulla consapevolezza del management\n"
                "5. Punteggio intero, no mezzi punti\n"
                "6. Motivazioni costruttive: invece di 'Nessun CRM, gestione caotica' "
                "scrivi 'Gestione basata su relazioni personali, con ampio margine di "
                "strutturazione tramite strumenti dedicati'\n"
                "7. Motivazioni nella STESSA LINGUA degli input ({language})\n\n"
                "SCALA:\n"
                "1 = Critico / Assente\n"
                "2 = Inadeguato / Frammentario\n"
                "3 = Parziale / In sviluppo\n"
                "4 = Buono / Strutturato\n"
                "5 = Eccellente / Best practice\n\n"
                "MAPPING DOMANDE -> DIMENSIONI E PESI:\n"
                "{schema_mapping}\n\n"
                "RUBRICA DI VALUTAZIONE v1.1:\n"
                "{rubrica_json}\n\n"
                "RISPOSTE DELL'UTENTE:\n"
                "{answers_json}"
            ),
            expected_output=(
                "Un oggetto JSON con le valutazioni per ogni domanda q1-q10, "
                "ciascuna con score (intero 1-5) e motivazione (max 30 parole, tono costruttivo)."
            ),
            agent=agente,
            output_pydantic=AiEvaluations,
            guardrail=valida_output_scoring,
        )

    def task_analisi_mercato_a1(self, agente, task_ricerca) -> Task:
        return Task(
            description=(
                "Analizza il contesto di mercato dell'azienda confrontando i dati "
                "di ricerca (forniti come contesto dal task precedente) con la "
                "percezione dell'utente.\n\n"
                "COMPITI:\n"
                "1. Sintetizza il contesto di mercato (dimensioni, crescita, trend) — max 200 parole\n"
                "2. Confronta i dati con la descrizione dell'utente (q1 e q2)\n"
                "3. Identifica elementi coerenti e informazioni rilevanti NON menzionate\n"
                "4. Identifica rischi di mercato concreti non considerati\n"
                "5. Riporta le fonti reali dalle citazioni delle ricerche (nome dominio/testata, NON inventare)\n\n"
                "SCALA COERENZA: alta | media | bassa | non_valutabile\n\n"
                "TONO: arricchimento, non correzione. Se l'utente ha omesso informazioni, "
                "presentale come 'elementi aggiuntivi emersi dalla nostra ricerca'.\n\n"
                "Lingua output: {language}\n\n"
                "RISPOSTE DELL'UTENTE:\n"
                "{answers_json}"
            ),
            expected_output=(
                "Un oggetto JSON con: r0_contesto_mercato (sintesi max 200 parole), "
                "r0_fonti_principali (lista fonti), a1_coerenza (alta/media/bassa/non_valutabile), "
                "a1_elementi_coerenti, a1_elementi_mancanti, a1_rischi_non_menzionati, a1_sintesi (max 100 parole)."
            ),
            agent=agente,
            context=[task_ricerca],
            output_pydantic=AnalisiA1,
            guardrail=valida_output_a1,
        )

    def task_coerenza_strategica_a2(self, agente, task_ricerca, task_a1) -> Task:
        return Task(
            description=(
                "Valuta se la strategia commerciale dichiarata dall'utente e coerente "
                "con il contesto reale di mercato emerso dall'analisi A1.\n\n"
                "STRATEGIA DICHIARATA (q2):\n"
                "{q2_risposta}\n\n"
                "COMPITI:\n"
                "1. Identifica elementi della strategia confermati dai dati di mercato\n"
                "2. Identifica elementi problematici o non supportati dai dati\n"
                "3. Segnala opportunita di mercato non indirizzate dalla strategia\n"
                "4. Sii specifico e concreto, evita generalizzazioni\n\n"
                "TONO: valorizza prima gli elementi forti, poi presenta le aree di "
                "miglioramento come opportunita. Evita 'inadeguato', 'carente', 'mancante' — "
                "preferisci 'da sviluppare', 'con potenziale di evoluzione', 'da integrare'.\n\n"
                "Lingua output: {language}"
            ),
            expected_output=(
                "Un oggetto JSON con: a2_coerenza_strategia (alta/media/bassa), "
                "a2_punti_forza_strategia, a2_criticita_strategia, "
                "a2_opportunita_non_colte, a2_sintesi (max 100 parole)."
            ),
            agent=agente,
            context=[task_ricerca, task_a1],
            output_pydantic=AnalisiA2,
            guardrail=valida_output_a2,
        )

    def task_diagnosi_sfide_a3(self, agente, task_scoring, task_a1, task_a2) -> Task:
        return Task(
            description=(
                "Confronta le sfide dichiarate dall'utente con l'analisi oggettiva "
                "(scoring + A1 + A2) per identificare punti ciechi e priorita.\n\n"
                "SFIDE DICHIARATE (q10):\n"
                "{q10_risposta}\n\n"
                "COMPITI:\n"
                "1. Riconosci e valida le sfide identificate dall'utente — dimostra che "
                "la sua analisi e stata ascoltata e presa seriamente\n"
                "2. Identifica 'punti ciechi': aspetti importanti non considerati\n"
                "3. Suggerisci 3 priorita di intervento ordinate per impatto reale, "
                "collegandole alle competenze gia presenti in azienda\n\n"
                "TONO partnership: 'potresti considerare anche...', "
                "'un aspetto che vale la pena esplorare e...', "
                "'dalla nostra analisi emerge anche...'\n\n"
                "Lingua output: {language}"
            ),
            expected_output=(
                "Un oggetto JSON con: a3_diagnosi_corretta (si/parzialmente/no), "
                "a3_sfide_confermate, a3_punti_ciechi, a3_priorita_suggerite "
                "(3 priorita ordinate per impatto), a3_sintesi (max 100 parole)."
            ),
            agent=agente,
            context=[task_scoring, task_a1, task_a2],
            output_pydantic=AnalisiA3,
            guardrail=valida_output_a3,
        )

    def task_report(self, agente, task_scoring, task_a1, task_a2, task_a3) -> Task:
        return Task(
            description=(
                "Sintetizza tutte le analisi precedenti (scoring, A1, A2, A3) in un "
                "report Markdown convincente e azionabile.\n\n"
                "REGOLE DEL REPORT:\n"
                "1. Scrivi nella STESSA LINGUA degli input ({language})\n"
                "2. I punteggi citati devono corrispondere ESATTAMENTE ai numeri dello scoring\n"
                "3. Integra le analisi A1, A2, A3 per insight oltre l'auto-valutazione\n"
                "4. Se A1 rivela info non menzionate, segnalale come 'insight dalla nostra analisi di mercato'\n"
                "5. Se A3 identifica punti ciechi, segnalali con tatto ma con chiarezza\n"
                "6. Tono: professionale, empatico, costruttivo. Usa il 'tu' informale. "
                "Valorizza sempre i punti di forza prima dei miglioramenti\n"
                "7. Termina con CTA verso 'Pro Sales Scan' di Prometrica\n"
                "8. Lunghezza: 500-800 parole\n"
                "9. NON tradurre termini tecnici (pipeline, CRM, KPI, sales enablement)\n"
                "10. Per le fonti di mercato, menziona brevemente senza URL\n"
                "11. Ogni sezione deve iniziare con un punto di forza: "
                "'Hai [aspetto positivo]. Per portarlo al livello successivo, [suggerimento].'\n\n"
                "STRUTTURA OBBLIGATORIA:\n"
                "1. **La Salute Commerciale della Tua Azienda** — titolo\n"
                "2. **Sintesi** (4-5 righe) — score globale vs benchmark, apri con punti di forza\n"
                "3. **Il Tuo Mercato** — 2-3 frasi contesto competitivo reale (da A1)\n"
                "4. **Le 5 Dimensioni** — per ciascuna: nome + punteggio + benchmark + "
                "1-2 frasi + icona gap (🔴 gap <= -1.0 | 🟡 gap tra -1.0 e 0 | 🟢 gap >= 0). "
                "Per Strategia integra A2\n"
                "5. **Le 3 Priorita di Intervento** — cosa emerge + azione concreta\n"
                "6. **Oltre l'Orizzonte** — 2-3 frasi su aspetti da considerare (da A3)\n"
                "7. **CTA verso Pro Sales Scan** — paragrafo motivazionale\n\n"
                "FORMULE (per citare correttamente):\n"
                "- Punteggio dimensione = media pesata score domande della dimensione\n"
                "- Gap = punteggio dimensione - benchmark\n"
                "- Punteggio complessivo = media aritmetica delle 5 dimensioni\n"
                "- Top 3 priorita = 3 dimensioni con gap piu negativo\n\n"
                "BENCHMARK DI RIFERIMENTO:\n"
                "{benchmarks_json}"
            ),
            expected_output=(
                "Un report completo in Markdown di 500-800 parole che segue la struttura "
                "obbligatoria: titolo, sintesi, Il Tuo Mercato, Le 5 Dimensioni con icone "
                "gap, Le 3 Priorita, Oltre l'Orizzonte, CTA Pro Sales Scan."
            ),
            agent=agente,
            context=[task_scoring, task_a1, task_a2, task_a3],
            output_pydantic=ReportOutput,
            guardrail=valida_output_report,
        )