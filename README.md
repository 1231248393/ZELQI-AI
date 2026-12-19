# ZELQI AI

**A hybrid AI assistant platform for Web, Desktop and Mobile.**

ZELQI AI is a project intended to provide a unified assistant experience across web, desktop and mobile clients, with a hybrid processing approach that can use local and cloud AI services.

> **Project status:** Initial public repository and documentation setup. Implementation details, supported models, features and deployment readiness must be verified against the source code as it is uploaded.

## Project goals

- Provide a consistent assistant experience across Web, Desktop and Mobile.
- Support a hybrid AI architecture that can route supported tasks to local or cloud inference.
- Keep provider configuration and secrets outside the source repository.
- Make setup, development and deployment understandable for contributors.
- Add tests, security checks and release documentation as the project matures.

## Planned platform areas

| Area | Intended responsibility |
|---|---|
| Web | Browser-based assistant interface |
| Desktop | Desktop client and local integration |
| Mobile | Mobile assistant experience |
| Backend / API | Application services and provider integration |
| AI runtime | Local and cloud model orchestration |
| Shared | Reusable types, utilities and shared application logic |

These are project goals, not a claim that every area is currently implemented.

## Repository structure

The repository will reflect the actual source tree as it is pushed from the development machine. The current local project has been shown to include areas such as `Frontend/`, `mobile/`, `shared/`, `storage/`, `tests/`, `tools/`, and `web/`, along with root package and requirements files. Confirm the final structure against the uploaded source.

## Getting started

The complete installation and run instructions will be documented after the source code and environment requirements are reviewed. Do not commit secrets or local environment files.

Typical prerequisites may include:
- Git
- Node.js and npm, for JavaScript/TypeScript components
- Python, for Python services or tools

Use the package files and component-specific documentation as the source of truth for exact versions and commands.

## Configuration and security

- Keep credentials in local environment files.
- Commit safe templates such as `.env.example`, never real secrets.
- Do not commit API keys, tokens, passwords, private certificates, database dumps, or user data.
- Review dependencies and generated artifacts before publishing.

## Development roadmap

See [ROADMAP.md](ROADMAP.md) for the staged plan.

## Releases

Published versions and release notes will appear on the [ZELQI AI Releases page](../../releases).

To draft and publish a new release, use [Create a new release](../../releases/new). Create a version tag (for example, `v0.1.0`) only when the corresponding source code has been pushed and reviewed. Include release notes describing the changes, setup requirements, known limitations and checks performed.

## Team collaboration

For two or more contributors working concurrently, follow the [team collaboration guide](docs/COLLABORATION.md). Use individual branches and pull requests; do not commit directly to `main`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Changes should be made on feature branches and submitted through pull requests.

## Issues and feedback

Use [GitHub Issues](../../issues) to report bugs, propose features, and track work. Include reproduction steps, expected behaviour, actual behaviour, logs with secrets removed, and environment details when reporting a bug.

## License

No license has been selected yet. Until a license is added, all rights are reserved by the copyright holder; public visibility does not automatically grant permission to reuse the code.
