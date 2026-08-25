"""
main.py
-------
FastAPI application. Handles HTTP/CORS concerns only — all LangGraph
orchestration lives in agent.py.

Architecture:
React -> FastAPI (this file) -> LangGraph (agent.py) -> Tools/RAG (tools.py, rag/)
       -> LLM -> FastAPI -> React
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from langchain_core.messages import AIMessage, HumanMessage

from agent import get_chatbot
from models import ChatRequest, ChatResponse

app = FastAPI(title="AI Support Agent Backend")

# --------------------------------------------------------------------
# CORS — allow the React frontend to call this API.
# Restrict allow_origins to your actual frontend URL(s) in production.
# --------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _extract_text(content) -> str:
    """
    Normalizes LangChain message content (str or list of parts) into
    a plain string for the API response.
    """
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict) and "text" in item:
                parts.append(str(item["text"]))
        return "".join(parts)
    return str(content)


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    """
    Runs the user's message through the LangGraph agent (which may
    call rag_tool and/or order_tool) and returns the final reply.
    """
    try:
        conversation = [
            HumanMessage(content=turn.content)
            if turn.role == "user"
            else AIMessage(content=turn.content)
            for turn in request.history
        ]
        conversation.append(HumanMessage(content=request.message))
        result = get_chatbot().invoke({"messages": conversation})
        last_message = result["messages"][-1]
        reply = _extract_text(last_message.content)

        return ChatResponse(reply=reply, session_id=request.session_id)

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
