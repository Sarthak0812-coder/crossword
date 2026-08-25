"""
models.py
---------
Pydantic request/response schemas for the FastAPI endpoints consumed
by the React frontend.
"""

from typing import Literal, Optional

from pydantic import BaseModel, Field


class ConversationTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=20_000)


class ChatRequest(BaseModel):
    message: str = Field(..., description="The user's chat message.")
    session_id: Optional[str] = Field(
        default=None,
        description="Optional client-supplied session/conversation id.",
    )
    history: list[ConversationTurn] = Field(
        default_factory=list,
        description="Previous messages in the current browser conversation.",
        max_length=30,
    )


class ChatResponse(BaseModel):
    reply: str = Field(..., description="The assistant's reply text.")
    session_id: Optional[str] = Field(
        default=None,
        description="Echoes back the session id, if one was provided.",
    )
