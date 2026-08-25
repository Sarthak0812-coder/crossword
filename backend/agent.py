"""
agent.py
--------
All LangGraph orchestration: state definition, nodes, routing, and
graph compilation. Logic is unchanged from the original notebook —
only reorganized and wrapped in a `build_graph()` function so it can
be imported cleanly by main.py.
"""

from typing import Annotated, TypedDict

from langchain_core.messages import BaseMessage
from langgraph.graph import StateGraph, START
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode, tools_condition

from config import get_llm
from tools import rag_tool, order_tool

tools = [rag_tool, order_tool]

class ChatState(TypedDict):
    messages: Annotated[list[BaseMessage], add_messages]


def chat_node(state: ChatState):
    messages = state["messages"]
    llm_with_tools = get_llm().bind_tools(tools)
    response = llm_with_tools.invoke(messages)
    return {"messages": [response]}


def build_graph():
    """
    Builds and compiles the LangGraph state graph:
    START -> chat_node -> (tools_condition) -> tools -> chat_node -> END
    """
    tool_node = ToolNode(tools)

    graph = StateGraph(ChatState)

    graph.add_node("chat_node", chat_node)
    graph.add_node("tools", tool_node)

    graph.add_edge(START, "chat_node")
    graph.add_conditional_edges("chat_node", tools_condition)
    graph.add_edge("tools", "chat_node")

    return graph.compile()


_chatbot = None


def get_chatbot():
    """Build the graph lazily so health checks work without an API key."""
    global _chatbot
    if _chatbot is None:
        _chatbot = build_graph()
    return _chatbot
