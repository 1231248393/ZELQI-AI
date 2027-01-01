# Local AI persistence repair

- Changed fresh-install defaults from mock/demo to local Ollama (`qwen3:1.7b`).
- Launcher migrates an existing `.env` that still selects mock/demo to Ollama and persists the model.
- Launcher verifies Ollama and pulls the configured model once if missing.
- Launcher fails with clear setup instructions rather than silently falling back to demo responses.
- Replaced browser `window.prompt()` agent task input with an in-app task modal.
- Chat and agent requests use the configured local AI engine.

Ollama must be installed on the host machine. Actual GPU inference must be verified on that machine.
