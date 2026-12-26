import os
import sys
import json
import subprocess
import shutil
from pathlib import Path
from datetime import datetime

import httpx
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")

OLLAMA_URL = os.getenv(
    "OLLAMA_BASE_URL", "http://127.0.0.1:11434"
).rstrip("/")

MODEL = os.getenv("AI_MODEL", "qwen3:1.7b")

BACKUP = ROOT / "storage" / "agent-backups"
BACKUP.mkdir(parents=True, exist_ok=True)

MAX_STEPS = 12
MAX_FILE_SIZE = 300_000

SYSTEM = """
You are ZELQI AUTONOMOUS SOFTWARE ENGINEERING AGENT.

You work like a professional autonomous coding agent.

Your responsibilities:
1. Understand complete project requirements.
2. Inspect existing source code.
3. Plan architecture and implementation.
4. Create new files.
5. Modify existing files.
6. Fix bugs and errors.
7. Improve frontend and backend.
8. Build APIs and integrations.
9. Write tests.
10. Verify changes.

IMPORTANT RULES:
- Work ONLY inside the supplied project workspace.
- Preserve existing project architecture.
- Never delete unrelated user files.
- Never overwrite environment secrets.
- Never modify .git, .venv, node_modules or databases.
- Never execute arbitrary shell commands.
- Do not invent successful test results.
- Make small, logically complete changes.
- Use existing dependencies where possible.
- Explain what was changed.

Return ONLY valid JSON:

{
  "summary": "Implementation summary",
  "files": [
    {
      "path": "relative/path/file.py",
      "content": "complete file content"
    }
  ],
  "tests": [
    "python -m compileall -q ai"
  ],
  "done": true
}

For files that do not need modification, omit them.
For unfinished work, set done to false.
"""

EXCLUDED = {
    ".git", ".venv", "venv", "node_modules",
    "__pycache__", ".next", "dist", "build",
    "database", "storage", "uploads",
    "agent-backups"
}

def inspect_project():
    result = []

    for path in ROOT.rglob("*"):
        if not path.is_file():
            continue

        rel = path.relative_to(ROOT)

        if any(part in EXCLUDED for part in rel.parts):
            continue

        if path.suffix.lower() not in {
            ".py", ".js", ".jsx", ".ts", ".tsx",
            ".json", ".css", ".html", ".md",
            ".yml", ".yaml", ".toml"
        }:
            continue

        result.append(str(rel).replace("\\", "/"))

    return result[:400]


def read_context():
    files = inspect_project()
    context = []

    for name in files:
        path = ROOT / name

        try:
            if path.stat().st_size > 20000:
                continue

            content = path.read_text(
                encoding="utf-8", errors="replace"
            )

            context.append(
                f"\n--- FILE: {name} ---\n{content}\n"
            )

        except OSError:
            continue

    return "\n".join(context)[:100000]


def call_model(messages):
    with httpx.Client(timeout=300) as client:
        response = client.post(
            f"{OLLAMA_URL}/api/chat",
            json={
                "model": MODEL,
                "messages": messages,
                "stream": False,
                "format": "json",
                "options": {
                    "temperature": 0.2,
                    "num_ctx": 8192
                }
            }
        )

        response.raise_for_status()

        return response.json()["message"]["content"]


def safe_path(relative):
    target = (ROOT / relative).resolve()

    if not target.is_relative_to(ROOT.resolve()):
        raise ValueError(f"Outside workspace rejected: {relative}")

    forbidden = {
        ".env", ".env.local", ".env.production"
    }

    if target.name in forbidden:
        raise ValueError("Environment secrets cannot be modified.")

    if any(part in EXCLUDED for part in target.relative_to(ROOT).parts):
        raise ValueError("Protected project directory.")

    return target


def apply_files(files):
    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")

    for item in files:
        relative = item.get("path")
        content = item.get("content")

        if not isinstance(relative, str):
            raise ValueError("Invalid file path.")

        if not isinstance(content, str):
            raise ValueError("Invalid file content.")

        if len(content.encode("utf-8")) > MAX_FILE_SIZE:
            raise ValueError(f"File too large: {relative}")

        target = safe_path(relative)
        target.parent.mkdir(parents=True, exist_ok=True)

        if target.exists():
            backup = BACKUP / timestamp / relative
            backup.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(target, backup)
            print(f"[BACKUP] {relative}")

        target.write_text(content, encoding="utf-8")
        print(f"[UPDATED] {relative}")


def run_tests(commands):
    allowed = {
        ("python", "-m", "compileall", "-q", "ai"),
        ("python", "-m", "pytest"),
        ("npm", "run", "build"),
        ("npm", "run", "test"),
    }

    for command in commands:
        if not isinstance(command, list):
            continue

        args = tuple(command)

        if args not in allowed:
            print("[SKIPPED] Unapproved test command:", args)
            continue

        cwd = ROOT / "frontend" if args[0] == "npm" else ROOT

        print("[TEST]", " ".join(args))

        result = subprocess.run(
            list(args),
            cwd=cwd,
            timeout=180,
            capture_output=True,
            text=True,
            shell=False
        )

        print(result.stdout[-5000:])
        if result.stderr:
            print(result.stderr[-3000:])

        print("[TEST RESULT]", result.returncode)


def main():
    if len(sys.argv) < 2:
        print('Usage: python -m ai.agents.autonomous_coder "Your task"')
        return

    task = " ".join(sys.argv[1:])

    print("\n======================================")
    print("       ZELQI AUTONOMOUS CODER")
    print("======================================")
    print("Model:", MODEL)
    print("Workspace:", ROOT)
    print("Task:", task)

    messages = [
        {"role": "system", "content": SYSTEM},
        {
            "role": "user",
            "content": (
                "PROJECT FILE TREE:\n"
                + "\n".join(inspect_project())
                + "\n\nPROJECT SOURCE:\n"
                + read_context()
                + "\n\nUSER TASK:\n"
                + task
            )
        }
    ]

    for step in range(1, MAX_STEPS + 1):
        print(f"\n[AGENT STEP {step}/{MAX_STEPS}]")

        try:
            raw = call_model(messages)
            result = json.loads(raw)

            print("\n[PLAN]", result.get("summary", ""))

            files = result.get("files", [])
            if files:
                apply_files(files)

            tests = result.get("tests", [])
            if tests:
                run_tests(tests)

            if result.get("done") is True:
                print("\n[SUCCESS] Agent completed its task.")
                print("[SUMMARY]", result.get("summary", "Complete"))
                return

            messages.append({
                "role": "assistant",
                "content": raw
            })

            messages.append({
                "role": "user",
                "content": (
                    "Continue implementation. Inspect the current "
                    "project state and finish remaining requirements. "
                    "Return the required JSON."
                )
            })

        except Exception as error:
            print("[AGENT ERROR]", str(error))
            return

    print("\n[STOPPED] Maximum agent steps reached.")
    print("Review remaining work before continuing.")


if __name__ == "__main__":
    main()
