"""
rag/loader.py
-------------
Loads the Markdown knowledge base and splits it into chunks for
embedding. Logic is unchanged from the original notebook, just moved
here.
"""

from langchain_community.document_loaders import DirectoryLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter

from config import KB_PATH


def load_knowledge_base_documents():
    """
    Loads all Markdown (*.md) files from the knowledge-base directory.
    """
    loader = DirectoryLoader(
        str(KB_PATH),
        glob="*.md",
        loader_cls=TextLoader,
        loader_kwargs={"encoding": "utf-8"},
    )
    documents = loader.load()
    return documents


def split_documents(documents, chunk_size: int = 1000, chunk_overlap: int = 200):
    """
    Splits loaded documents into overlapping chunks for embedding.
    """
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
    )
    return splitter.split_documents(documents)
