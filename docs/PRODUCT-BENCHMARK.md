# ZELQI product benchmark — public capability patterns

This is a product-design study based on publicly documented capabilities, not reverse-engineering proprietary source code, private APIs, model weights, or protected UI assets. ZELQI should implement its own visual identity and workflows.

| Product | Publicly documented strength | ZELQI design lesson |
|---|---|---|
| ChatGPT | General chat, projects, files, tools, image and data workflows, coding via Codex | One conversation workspace with project context and distinct Chat / Work / Code modes |
| Claude | Artifacts for editable documents, dashboards and interactive tools; Claude Code agent loop | Side-by-side artifact preview, editable outputs, gather → act → verify workflow |
| Gemini | Deep Research plans and researches across web and selected personal sources | Research plans, source selection, multi-step cited reports |
| Grok | Chat, real-time web/X search, voice, media generation and multi-agent workflows | Separate live-search mode, optional voice, visible specialist-agent contributions |
| Perplexity | Web-first answer engine, citations, research and multi-step Computer workflows | Citations on claims, source quality indicators, research mode separate from ordinary chat |
| GitHub Copilot / coding agents | Repository-aware coding, multi-file edits, terminal/test loops, review and pull-request workflow | Code workspace with plan, diff, tests, approvals and repository context |

## Proposed ZELQI navigation

1. **Chat** — fast local conversation, history, memory controls.
2. **Research** — plan, web retrieval, source list, cited report.
3. **Create** — document, spreadsheet, presentation and artifact generation.
4. **Code** — repository explorer, plan, patch/diff, test runner and review gates.
5. **Agents** — Research, Writing, Coding, Data and File agents with clear permissions.
6. **Knowledge** — local file library, document parsing, embeddings and retrieval.
7. **Models** — local Ollama model status, model selection and hardware-aware guidance.
8. **Settings** — privacy, storage, model runtime, export and deletion controls.

## Independence boundaries

- **App independence:** ZELQI owns its application code, database schema, UX and agent orchestration.
- **Inference independence:** use a local model runtime such as Ollama with an open-weight model; no ChatGPT/Gemini/Grok API is required for chat inference.
- **Capability dependencies:** web search requires an internet search source; voice transcription/synthesis and image generation require local models or external services. These should be optional adapters, not hidden mandatory dependencies.
- **Model ownership:** using open weights is not the same as creating a new foundation model. Respect each model's licence and attribution requirements.

## Delivery sequence

- **MVP:** local chat, model status, chat history, memory, local files.
- **Next:** document parsing + local RAG, multi-chat projects, streaming.
- **Then:** permissioned tools, web search with citations, coding workspace and artifact exports.
- **Production:** authentication, encrypted secrets, sandboxing, audit logs, evaluation, backups, desktop/mobile packaging and deployment.
