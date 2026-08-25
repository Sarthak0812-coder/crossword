"""
tools.py
--------
Agent tools: `rag_tool` (knowledge-base Q&A) and `order_tool`
(order lookup). Logic is unchanged from the original notebook — only
reorganized to use the shared LLM (config.get_llm), shared retriever
(rag.retriever.get_retriever), and centralized prompts (prompts.py).
"""

from langchain_community.document_loaders import DirectoryLoader, TextLoader
from langchain_core.tools import tool

from config import get_llm, ORDER_DATA_PATH
from prompts import RAG_ANSWER_PROMPT, ORDER_ANSWER_PROMPT
from rag.retriever import get_retriever

# --------------------------------------------------------------------
# Order documents are loaded once and cached (mirrors the notebook's
# single `documents = loader.load()` call for the order data folder).
# --------------------------------------------------------------------
_order_documents = None


def _load_order_documents():
    global _order_documents
    if _order_documents is None:
        loader = DirectoryLoader(
            str(ORDER_DATA_PATH),
            glob="*",
            loader_cls=TextLoader,
            loader_kwargs={"encoding": "utf-8"},
        )
        _order_documents = loader.load()
    return _order_documents


@tool
def rag_tool(query: str):
    """
    Answer questions strictly using the knowledge base.
    """
    retriever = get_retriever()
    docs = retriever.invoke(query)

    if not docs:
        return {
            "status": "no_information",
            "answer": "No information available in the knowledge base.",
            "sources": [],
        }

    # ---------------------------------------------------------
    # Build context
    # ---------------------------------------------------------
    context = "\n\n".join(
        f"[Source {i+1}]\n{doc.page_content}"
        for i, doc in enumerate(docs)
    )

    sources = [doc.metadata for doc in docs]

    # ---------------------------------------------------------
    # Ask Gemini to answer strictly from context
    # ---------------------------------------------------------
    answer_prompt = RAG_ANSWER_PROMPT.format(context=context, query=query)

    llm = get_llm()
    response = llm.invoke(answer_prompt)

    # ---------------------------------------------------------
    # Safely extract Gemini response
    # ---------------------------------------------------------
    content = response.content

    if isinstance(content, str):
        answer = content.strip()
    elif isinstance(content, list):
        parts = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict):
                if "text" in item:
                    parts.append(str(item["text"]))
        answer = "".join(parts).strip()
    else:
        answer = str(content).strip()

    # ---------------------------------------------------------
    # Determine status
    # ---------------------------------------------------------
    if answer == "Not relevant to the knowledge base.":
        status = "not_relevant"
    elif answer == "No information available in the knowledge base.":
        status = "no_information"
    else:
        status = "answered"

    return {
        "status": status,
        "answer": answer,
        "sources": sources,
    }


@tool
def order_tool(order_id: str, user_question: str):
    """
    Retrieve an order and answer the user's question strictly
    using only the matched order data.
    """
    order_id = order_id.strip().upper()

    if not order_id:
        return "Invalid order ID."

    documents = _load_order_documents()
    llm = get_llm()

    # --------------------------------------------------
    # FIND ORDER
    # --------------------------------------------------
    for doc in documents:
        data = doc.metadata

        stored_order_id = str(data.get("order_id", "")).strip().upper()

        if stored_order_id != order_id:
            continue

        # --------------------------------------------------
        # ONLY CUSTOMER-SAFE DATA
        # --------------------------------------------------
        safe_order = {
            "order_id": data.get("order_id"),
            "membership_tier": data.get("membership_tier"),
            "status": data.get("status"),
            "status_updated_at": data.get("status_updated_at"),
            "shipped_at": data.get("shipped_at"),
            "delivered_at": data.get("delivered_at"),
            "carrier": data.get("carrier"),
            "tracking_number": data.get("tracking_number"),
            "estimated_delivery": data.get("estimated_delivery"),
            "customer_safe_message": data.get("customer_safe_message"),
        }

        # Remove empty values
        safe_order = {
            key: value
            for key, value in safe_order.items()
            if value is not None and value != ""
        }

        # --------------------------------------------------
        # STRICT LLM PROMPT
        # --------------------------------------------------
        prompt = ORDER_ANSWER_PROMPT.format(
            safe_order=safe_order,
            user_question=user_question,
        )

        # --------------------------------------------------
        # LLM INTERPRETATION
        # --------------------------------------------------
        response = llm.invoke(prompt)

        return response.content

    # --------------------------------------------------
    # ORDER NOT FOUND
    # --------------------------------------------------
    return "No order was found with that order ID."
