"""
config.py
---------
Loads environment variables and holds shared configuration.

This is the single place the LLM client is initialized. Other modules
(tools.py, agent.py, rag/retriever.py) import `get_llm()` / constants
from here instead of creating their own ChatGoogleGenerativeAI instances,
to avoid duplicate LLM initialization.
"""

import os
from pathlib import Path

from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

# Load variables from .env into the environment
load_dotenv(override=True)

# --------------------------------------------------------------------
# API keys
# --------------------------------------------------------------------
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")

# --------------------------------------------------------------------
# Paths
# --------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent

# Markdown knowledge base used by rag/loader.py + rag/retriever.py
KB_PATH = Path(os.getenv("KB_PATH", BASE_DIR / "data" / "knowledge-base"))

# Order source files used by tools.py (order_tool)
ORDER_DATA_PATH = Path(os.getenv("ORDER_DATA_PATH", BASE_DIR / "data" / "orders"))

# --------------------------------------------------------------------
# Model configuration
# --------------------------------------------------------------------
LLM_MODEL = os.getenv("LLM_MODEL", "gemini-3.6-flash")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "models/gemini-embedding-001")
RETRIEVER_K = int(os.getenv("RETRIEVER_K", "4"))

# --------------------------------------------------------------------
# Shared LLM singleton
# --------------------------------------------------------------------
_llm = None


def get_llm() -> ChatGoogleGenerativeAI:
    """
    Returns a single shared ChatGoogleGenerativeAI instance.
    Created lazily on first use so importing this module never fails
    just because the key isn't set yet (e.g. during tooling/tests).
    """
    global _llm
    if _llm is None:
        if not GOOGLE_API_KEY or GOOGLE_API_KEY == "GOOGLE_API_KEY is not set. Add it to your .env file.":
            raise RuntimeError(
                "GOOGLE_API_KEY is not set. Add it to your .env file."
            )
        _llm = ChatGoogleGenerativeAI(
            model=LLM_MODEL,
            temperature=0,
            google_api_key=GOOGLE_API_KEY,
        )
    return _llm
