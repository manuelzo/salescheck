# config.py
import os
from pathlib import Path
from dotenv import load_dotenv

def carica_configurazione():
    """Carica il file .env dalla root del progetto."""
    env_path = Path(__file__).resolve().parent / '.env'
    load_dotenv(dotenv_path=env_path, override=True)

class LLMFactory:
    """
    Factory per creare diverse istanze di modelli senza
    esporre i nomi tecnici nel file .env.
    """

    @staticmethod
    def openai(model_name="gpt-4o-mini", temperature=0.3, max_tokens=1024):
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            model=model_name,
            api_key=os.getenv("OPENAI_API_KEY"),
            temperature=temperature,
            max_tokens=max_tokens
        )

    @staticmethod
    def gemini(model_name="gemini-2.5-flash", temperature=0.3, max_tokens=1024):
        from langchain_google_genai import ChatGoogleGenerativeAI
        return ChatGoogleGenerativeAI(
            model=model_name,
            google_api_key=os.getenv("GEMINI_API_KEY"),
            temperature=temperature,
            max_output_tokens=max_tokens
        )

    @staticmethod
    def claude(model_name="claude-haiku-4-5-20251001", temperature=0.3, max_tokens=1024):
        from langchain_anthropic import ChatAnthropic
        return ChatAnthropic(
            model_name=model_name,
            anthropic_api_key=os.getenv("ANTHROPIC_API_KEY"),
            temperature=temperature,
            max_tokens=max_tokens
        )

    @staticmethod
    def openrouter(model_name="moonshotai/kimi-k2.5", temperature=0.3, max_tokens=1024):
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=os.getenv("OPENROUTER_API_KEY"),
            model=model_name,
            temperature=temperature,
            max_tokens=max_tokens
        )

    @staticmethod
    def lmstudio(temperature=0.3, max_tokens=1024):
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            base_url=os.getenv("LMSTUDIO_BASE_URL", "http://localhost:1234/v1"),
            api_key="lm-studio",
            model="local-model",
            temperature=temperature,
            max_tokens=max_tokens,
        )
