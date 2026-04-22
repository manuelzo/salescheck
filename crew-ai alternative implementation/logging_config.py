# logging_config.py
import logging
import os
from logging.handlers import RotatingFileHandler

import tiktoken

logger = logging.getLogger("crewai_app")

_encoding = tiktoken.get_encoding("cl100k_base")


def conta_tokens(testo: str) -> int:
    """Conta i token di un testo usando l'encoding cl100k_base (GPT-4o)."""
    return len(_encoding.encode(testo))


def configura_logging():
    """Configura il logging con output su console e file rotativo."""
    if logger.handlers:
        return

    os.makedirs("logs", exist_ok=True)

    logger.setLevel(logging.DEBUG)

    formatter = logging.Formatter(
        "%(asctime)s | %(levelname)-8s | %(name)s | - %(filename)s (%(lineno)d) - | %(message)s"
    )

    # Console handler (INFO)
    console = logging.StreamHandler()
    console.setLevel(logging.INFO)
    console.setFormatter(formatter)
    logger.addHandler(console)

    # File handler (DEBUG, rotazione a 5 MB, 3 backup)
    file_handler = RotatingFileHandler(
        "logs/crew.log", maxBytes=5_000_000, backupCount=3, encoding="utf-8"
    )
    file_handler.setLevel(logging.DEBUG)
    file_handler.setFormatter(formatter)
    logger.addHandler(file_handler)

    # Registra handler sul bus eventi di CrewAI
    _registra_handler_crewai()


# ---------------------------------------------------------------------------
# Handler per eventi CrewAI (registrati sul bus eventi interno)
# ---------------------------------------------------------------------------

def _registra_handler_crewai():
    """Registra handler sul bus eventi di CrewAI per loggare nel file."""
    from crewai.events.event_bus import crewai_event_bus
    from crewai.events.event_types import (
        CrewKickoffCompletedEvent,
        CrewKickoffFailedEvent,
        CrewKickoffStartedEvent,
        LLMCallCompletedEvent,
        LLMCallFailedEvent,
        LLMCallStartedEvent,
        LLMGuardrailCompletedEvent,
        LLMGuardrailStartedEvent,
        TaskCompletedEvent,
        TaskFailedEvent,
        TaskStartedEvent,
        ToolUsageErrorEvent,
        ToolUsageFinishedEvent,
        ToolUsageStartedEvent,
    )
    from crewai.events.types.logging_events import (
        AgentLogsExecutionEvent,
        AgentLogsStartedEvent,
    )

    # Snapshot token usage per tracciare il delta per ogni chiamata LLM
    _llm_call_snapshots = {}

    # ── Crew ──

    @crewai_event_bus.on(CrewKickoffStartedEvent)
    def on_crew_started(source, event):
        logger.info("=== CREW AVVIATA: %s (ID: %s) ===", event.crew_name or "Crew", source.id)
        if event.inputs:
            for chiave, valore in event.inputs.items():
                logger.debug("Input: %s='%s'", chiave, valore)

    @crewai_event_bus.on(CrewKickoffCompletedEvent)
    def on_crew_completed(source, event):
        logger.info("=== CREW COMPLETATA: %s ===", event.crew_name or "Crew")
        usage = getattr(event.output, "token_usage", None)
        if usage:
            logger.info(
                "Token usage: total=%d | prompt=%d | completion=%d | cached=%d | richieste=%d",
                usage.total_tokens,
                usage.prompt_tokens,
                usage.completion_tokens,
                usage.cached_prompt_tokens,
                usage.successful_requests,
            )
        raw = str(event.output)
        logger.info("Risultato finale (%d token)", conta_tokens(raw))
        logger.debug("Risultato completo:\n%s", raw)

    @crewai_event_bus.on(CrewKickoffFailedEvent)
    def on_crew_failed(source, event):
        logger.error("=== CREW FALLITA: %s | Errore: %s ===", event.crew_name or "Crew", event.error)

    # ── Task ──

    def _nome_task(source):
        if hasattr(source, "name") and source.name:
            return source.name
        if hasattr(source, "description") and source.description:
            return source.description[:120]
        return "N/A"

    @crewai_event_bus.on(TaskStartedEvent)
    def on_task_started(source, event):
        logger.info(">>> Task avviato: %s", _nome_task(source))

    @crewai_event_bus.on(TaskCompletedEvent)
    def on_task_completed(source, event):
        nome = _nome_task(source)
        agente = source.agent.role if hasattr(source, "agent") and source.agent else "N/A"
        raw = str(event.output)
        n_token = conta_tokens(raw)
        anteprima = raw[:200].replace("\n", " ")
        logger.info("<<< Task completato: %s | Agente: %s", nome, agente)
        logger.info("Output (%d token): %s", n_token, anteprima)

    @crewai_event_bus.on(TaskFailedEvent)
    def on_task_failed(source, event):
        nome = _nome_task(source)
        agente = source.agent.role if hasattr(source, "agent") and source.agent else "N/A"
        logger.error("!!! Task fallito: %s | Agente: %s | Errore: %s", nome, agente, event.error)

    # ── Agente ──

    @crewai_event_bus.on(AgentLogsStartedEvent)
    def on_agent_started(_, event):
        desc = event.task_description
        if desc and len(desc) > 120:
            desc = desc[:120] + "..."
        logger.info("Agente avviato: %s | Task: %s", event.agent_role, desc)

    @crewai_event_bus.on(AgentLogsExecutionEvent)
    def on_agent_execution(_, event):
        from crewai.agents.parser import AgentAction, AgentFinish

        if isinstance(event.formatted_answer, AgentAction):
            output = str(event.formatted_answer.result)[:300].replace("\n", " ")
            logger.info("Agente %s | Tool output: %s", event.agent_role, output)
        elif isinstance(event.formatted_answer, AgentFinish):
            output = str(event.formatted_answer.output)[:300].replace("\n", " ")
            logger.info("Agente %s | Final answer: %s", event.agent_role, output)

    # ── Tool ──

    @crewai_event_bus.on(ToolUsageStartedEvent)
    def on_tool_started(source, event):
        args_str = str(event.tool_args)
        if len(args_str) > 200:
            args_str = args_str[:200] + "..."
        logger.info("Tool avviato: %s | Args: %s", event.tool_name, args_str)

    @crewai_event_bus.on(ToolUsageFinishedEvent)
    def on_tool_finished(source, event):
        output = str(event.output)[:300].replace("\n", " ")
        logger.info("Tool completato: %s | Output: %s", event.tool_name, output)

    @crewai_event_bus.on(ToolUsageErrorEvent)
    def on_tool_error(source, event):
        logger.error(
            "Tool errore: %s | Errore: %s | Tentativo: %d",
            event.tool_name, event.error, event.run_attempts,
        )

    # ── LLM ──

    @crewai_event_bus.on(LLMCallStartedEvent)
    def on_llm_started(source, event):
        usage = getattr(source, "_token_usage", {})
        _llm_call_snapshots[event.call_id] = dict(usage)

    @crewai_event_bus.on(LLMCallCompletedEvent)
    def on_llm_completed(source, event):
        snapshot = _llm_call_snapshots.pop(event.call_id, {})
        current = getattr(source, "_token_usage", {})
        input_tk = current.get("prompt_tokens", 0) - snapshot.get("prompt_tokens", 0)
        output_tk = current.get("completion_tokens", 0) - snapshot.get("completion_tokens", 0)
        cached_tk = current.get("cached_prompt_tokens", 0) - snapshot.get("cached_prompt_tokens", 0)
        agente = getattr(event, "agent_role", None) or "N/A"
        logger.info(
            "LLM call | model=%s | agent=%s | input_tokens=%d | output_tokens=%d | cached_tokens=%d",
            event.model, agente, input_tk, output_tk, cached_tk,
        )

    @crewai_event_bus.on(LLMCallFailedEvent)
    def on_llm_failed(_, event):
        logger.error("LLM call fallita: %s", event.error)

    # ── Guardrail ──

    @crewai_event_bus.on(LLMGuardrailStartedEvent)
    def on_guardrail_started(_, event):
        guardrail_str = str(event.guardrail)
        if len(guardrail_str) > 80:
            guardrail_str = guardrail_str[:80] + "..."
        logger.info("Guardrail avviato: %s | Tentativo: %d", guardrail_str, event.retry_count + 1)

    @crewai_event_bus.on(LLMGuardrailCompletedEvent)
    def on_guardrail_completed(_, event):
        if event.success:
            logger.info("Guardrail superato | Tentativi: %d", event.retry_count + 1)
        else:
            logger.warning("Guardrail fallito: %s | Tentativi: %d", event.error, event.retry_count + 1)
