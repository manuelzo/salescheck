# SalesCheck: Multi-Agent Commercial Health Assessment

SalesCheck is an advanced AI-driven platform designed to evaluate the commercial maturity and health of Small and Medium-sized Enterprises (SMEs). It leverages a multi-agent orchestration framework (**CrewAI**) to combine deep qualitative insights from Large Language Models with rigorous quantitative calculations.

---

## 🚀 Key Features

*   **Multi-Agent Intelligence:** Five specialized AI agents working in sequence to provide a comprehensive analysis.
*   **Real-Time Market Data:** Integration with **Perplexity Search** to enrich assessments with up-to-date industry trends.
*   **Hybrid Evaluation:** Qualitative reasoning by LLMs paired with **deterministic Python logic** for statistical rigor.
*   **Actionable Reporting:** Generates a professional Markdown report with prioritized intervention strategies.
*   **Multi-Model Support:** Configurable to use OpenAI, Anthropic, or Google models.

---

## 🛠 Architecture & Workflow

SalesCheck operates using a sequential pipeline where each agent's output enriches the next, creating a cumulative intelligence chain.

### System Workflow Diagram

```mermaid
graph TB
    %% Definitions of Styles
    classDef agent fill:#f9f,stroke:#333,stroke-width:2px,color:#000
    classDef task fill:#bbf,stroke:#333,stroke-width:1px,color:#000
    classDef data fill:#eee,stroke:#999,stroke-dasharray: 5 5,color:#666

    %% Input
    INPUT(["Input Data: JSON Answers q1-q10"])

    %% AGENTS LAYER
    subgraph AGENTS ["AGENTS (The Intelligence Personas)"]
        direction LR
        A1["Market Researcher: Web Data Specialist"]:::agent
        A2["Scoring Evaluator: Rubric-based Auditor"]:::agent
        A3["Market Analyst: Strategy Consistency Checker"]:::agent
        A4["Challenges Diagnostic: Blind-spot Specialist"]:::agent
        A5["Report Editor: Empathic Copywriter"]:::agent
    end

    %% TASKS LAYER
    subgraph TASKS ["TASKS (The Sequential Workflow)"]
        direction TB
        T1["T1: Research (Perplexity search)"]:::task
        T2["T2: Scoring (1-5 Rubric assessment)"]:::task
        T3["T3: A1 Context (Perception vs Reality)"]:::task
        T4["T4: A2 Strategy (Strategic fit analysis)"]:::task
        T5["T5: A3 Diagnosis (Blind spots & Priorities)"]:::task
        T6["T6: Report (Markdown Generation)"]:::task
    end

    %% PYTHON LOGIC
    PY["Python Logic: Weighted Averages"]:::task
    OUTPUT(["Final Result: JSON + Markdown Report"])

    %% Mapping Agents to Tasks (Ownership)
    A1 -.-> T1
    A2 -.-> T2
    A3 -.-> T3
    A3 -.-> T4
    A4 -.-> T5
    A5 -.-> T6

    %% Sequential Flow
    INPUT --> T1
    INPUT --> T2
    
    T1 -- "Market Trends" --> T3
    T3 -- "Coherence Scale" --> T4
    
    T2 -- "Scores & Motivations" --> T5
    T3 -- "Market Data" --> T5
    T4 -- "Strategy Gaps" --> T5
    
    T5 -- "Priorities" --> T6
    T2 -.-> T6
    T3 -.-> T6
    T4 -.-> T6

    %% Deterministic Path
    T2 -- "Raw Scores (Pydantic)" --> PY
    PY --> OUTPUT
    T6 --> OUTPUT
```

### Agent & Task Breakdown

| Agent | Responsibility | Task Performed |
| :--- | :--- | :--- |
| **Market Researcher** | Market intelligence & competitor hunting. | **T1: Research** (Perplexity query) |
| **Scoring Evaluator** | Commercial maturity auditing. | **T2: Scoring** (1-5 Rubric assessment) |
| **Market Analyst** | Strategy-market alignment checking. | **T3: A1 Context** & **T4: A2 Strategy** |
| **Challenges Diagnostic** | Blind-spot identification. | **T5: A3 Diagnosis** (Priorities) |
| **Report Editor** | Empathetic communication & synthesis. | **T6: Report** (Markdown Generation) |

---

## 🧠 Intelligence & Logic

### Detailed Prompt Analysis
The system's effectiveness lies in the separation between the agent's identity (**Backstory**) and the task's operational instructions (**Task Description**).

*   **Positive Framing:** Agents avoid negative words like "lacking" or "wrong," preferring "room for evolution."
*   **Rigid Constraints:** Scoring is limited to integer values (1-5) and 30-word motivations.
*   **Golden Rule:** Every report section starts with a strength to maintain a constructive tone.

### Hybrid Logic: Qualitative vs. Quantitative
SalesCheck uses a hybrid approach to ensure both depth of insight and statistical rigor:
1.  **Qualitative (CrewAI):** 5 agents handle semantic analysis and narrative generation.
2.  **Quantitative (Python):** A deterministic module (`calcolo.py`) processes raw scores to calculate weighted averages for 5 Strategic Dimensions (Strategy, Processes, Lead Gen, Management, Infrastructure).

---

## ⚙️ Setup & Installation

### Prerequisites
*   Python 3.10+
*   Git

### 1. Installation
```bash
git clone https://github.com/manuelzo/crew-ai-testing.git
cd crew-ai-testing
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configuration
Copy the example environment file and fill in your API keys:
```bash
cp .env.example .env
```
Key requirements: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, and `PERPLEXITY_API_KEY`.

---

## 📋 Usage

### Running the Analysis
To process an assessment (e.g., `input/test-response-acme.json`):
```bash
python main.py
```

### Viewing Results
*   **Console:** Real-time reasoning logs and final scores.
*   **Output Folder:** A timestamped JSON file (e.g., `output/YY-MM-DD-HH-MM-input-output.json`) containing the full result and the Markdown report.
*   **Logs:** Detailed execution data in the `logs/` folder.

---

## 🧬 Technical Implementation
*   **Pydantic Validation:** All agent outputs are structured via Pydantic models for robust data exchange.
*   **Context Chain:** Each task receives the output of previous tasks as context.
*   **Deterministic Accuracy:** Python-based calculations prevent LLM math hallucinations.

---

## 🛡 Security
Never commit your `.env` file. Use `.env.example` as a template.
