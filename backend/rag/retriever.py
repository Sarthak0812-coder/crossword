"""
rag/retriever.py
-----------------
Builds the FAISS vector store from the knowledge base and exposes a
retriever. Embeddings + vector store are built once and cached, so
tools.py can call get_retriever() without re-embedding on every request.
"""

from langchain_community.vectorstores import FAISS
from langchain_google_genai import GoogleGenerativeAIEmbeddings

from config import GOOGLE_API_KEY, EMBEDDING_MODEL, RETRIEVER_K
from rag.loader import load_knowledge_base_documents, split_documents

_vector_store = None
_retriever = None


def _get_embeddings() -> GoogleGenerativeAIEmbeddings:
    return GoogleGenerativeAIEmbeddings(
        model=EMBEDDING_MODEL,
        google_api_key=GOOGLE_API_KEY,
    )


def build_retriever():
    """
    Loads + splits the knowledge base, embeds it, and builds a FAISS
    retriever. Cached after first call.
    """
    global _vector_store, _retriever

    documents = load_knowledge_base_documents()
    chunks = split_documents(documents)

    embeddings = _get_embeddings()
    _vector_store = FAISS.from_documents(chunks, embeddings)
    _retriever = _vector_store.as_retriever(search_kwargs={"k": RETRIEVER_K})

    return _retriever


def get_retriever():
    """
    Returns the cached retriever, building it on first call.
    """
    global _retriever
    if _retriever is None:
        return build_retriever()
    return _retriever
