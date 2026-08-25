# Backend — FastAPI + LangGraph Agent

Modular backend for the RAG + order-lookup chat agent.

## Architecture

```
React → FastAPI (main.py) → LangGraph (agent.py) → Tools/RAG (tools.py, rag/) → LLM → FastAPI → React
```

## File structure

```
backend/
├── main.py           # FastAPI app, routes, CORS — HTTP layer only
├── agent.py           # LangGraph state, nodes, routing, compiled graph
├── tools.py            # rag_tool, order_tool
├── models.py            # Pydantic request/response schemas
├── prompts.py             # Strict grounding prompts (RAG + order)
├── config.py                # Env vars, paths, shared LLM instance
├── rag/
│   ├── loader.py               # Loads + splits the Markdown knowledge base
│   └── retriever.py              # Embeddings + FAISS retriever
├── data/
│   ├── knowledge-base/             # Your .md knowledge-base files go here
│   └── orders/                       # Your order source files go here
├── .env.example                        # Copy to .env and fill in your key
├── requirements.txt
└── README.md
```

## Setup

1. **Create a virtual environment**

   ```bash
   python -m venv venv
   source venv/bin/activate    # Windows: venv\Scripts\activate
   ```

2. **Install dependencies**

   ```bash
   pip install -r requirements.txt
   ```

3. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Then edit `.env` and set:

   ```
   GOOGLE_API_KEY=your_google_api_key_here
   ```

4. **Add your data**

   - Put your Markdown knowledge-base files in `data/knowledge-base/`.
   - Put your order source files in `data/orders/`.

5. **Run the server**

   ```bash
   uvicorn main:app --reload --port 8000
   ```

   The API is now available at `http://localhost:8000`.

## Endpoints

### `GET /health`
Simple liveness check.

### `POST /chat`

Request:

```json
{
  "message": "When will order ORD-1004 arrive?",
  "session_id": "optional-client-id"
}
```

Response:

```json
{
  "reply": "...",
  "session_id": "optional-client-id"
}
```

## Calling from React

```javascript
async function sendMessage(message) {
  const res = await fetch("http://localhost:8000/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  return res.json();
}
```

## Notes on the reorganization

- **No logic was changed** in the RAG tool, order tool, or LangGraph
  graph — the code in `tools.py`, `agent.py`, `rag/loader.py`, and
  `rag/retriever.py` is the same code from the original notebook,
  just split into modules.
- The **LLM client is initialized once**, in `config.py` (`get_llm()`),
  and reused by `tools.py` and `agent.py` — it is not re-instantiated
  anywhere else.
- The **retriever is built once and cached** (`rag/retriever.py`)
  instead of re-embedding the knowledge base on every request.
- `order_tool` reads order metadata from loaded documents — see the
  note in `data/orders/README.md` if your original order files relied
  on a custom loader step to populate that metadata.
