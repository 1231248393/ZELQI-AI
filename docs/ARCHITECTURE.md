# ZELQI architecture (v0.5.0)

- `frontend/`: React + Vite user interface.
- `backend/`: FastAPI routes, runtime configuration and SQLite persistence.
- `ai/engine.py`: provider selection.
- `ai/providers/mock.py`: explicit demonstration provider.
- `ai/providers/ollama.py`: local Ollama inference over `127.0.0.1:11434`; no hosted AI API key.
- `ai/providers/openai_compatible.py`: optional remote OpenAI-compatible API adapter.
- `ai/memory/`: local saved-memory store.
- `ai/agents/`: task-specific prompts for research, writing and coding.
- `tools/`: tool registry (catalogue only in this release).

## Trust boundary

Local model inference means prompts are sent to the local Ollama service. If the user selects a remote provider, prompts are sent to that provider. The frontend/backend do not train foundation models. Open-weight models retain their own licence and attribution requirements.

## Next engineering milestones

1. Per-user authentication and encrypted secrets.
2. Multi-conversation workspace and project context.
3. Document parsing, chunking, embeddings and local RAG.
4. Permissioned tool execution with audit log and confirmation gates.
5. Web search connector with citations.
6. Streaming responses, cancellation and retry.
7. Evaluation suite, prompt-injection tests and model benchmarks.
8. Desktop packaging and mobile API pairing.
