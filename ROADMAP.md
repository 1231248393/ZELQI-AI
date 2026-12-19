# ZELQI AI — Development Roadmap

This roadmap describes intended work. Items are not marked complete until verified in the repository and tested.

## Phase 0 — Repository and project baseline
- [x] Create public GitHub repository.
- [x] Add initial project overview and contribution guidance.
- [ ] Push the local ZELQI source tree to `main`.
- [ ] Review the complete source tree and identify all applications/services.
- [ ] Confirm supported OS versions, runtime versions and package managers.
- [ ] Add safe environment templates and setup instructions.
- [ ] Select and add an explicit open-source or proprietary license.

## Phase 1 — Reproducible development setup
- [ ] Document installation for Windows and Linux.
- [ ] Document environment variables and configuration.
- [ ] Add health checks and startup diagnostics.
- [ ] Add formatting, linting and automated tests.
- [ ] Add CI workflow for the verified build/test commands.

## Phase 2 — Core assistant experience
- [ ] Verify the current chat and conversation flows.
- [ ] Define the provider/model abstraction.
- [ ] Define safe handling for streaming, errors, timeouts and retries.
- [ ] Document local model setup and cloud provider setup separately.
- [ ] Add settings for provider selection and model configuration.

## Phase 3 — Hybrid AI runtime
- [ ] Specify local-versus-cloud routing rules.
- [ ] Add explicit user controls for routing and privacy-sensitive tasks.
- [ ] Handle unavailable local models and provider failures gracefully.
- [ ] Add usage, latency and error observability without logging secrets.
- [ ] Test offline/local operation where supported.

## Phase 4 — Platform clients
- [ ] Verify and document the Web client.
- [ ] Verify and document the Desktop client.
- [ ] Verify and document the Mobile client.
- [ ] Define shared API contracts and version compatibility.
- [ ] Add platform-specific packaging and release checks.

## Phase 5 — Security, quality and release
- [ ] Threat-model authentication, storage, tool use and provider access.
- [ ] Add dependency and secret scanning.
- [ ] Add tests for authorization, data isolation and configuration handling.
- [ ] Document backup, recovery and data deletion behaviour.
- [ ] Publish versioned release notes and installation guides.

## Definition of done

A roadmap item is complete only when:
1. The implementation is present in the repository.
2. Relevant automated or manual tests pass.
3. User-facing documentation is updated.
4. Security and configuration implications are reviewed.
5. The change is merged to the default branch.

## Status labels

Use GitHub Issues and Projects to track each item as **Todo**, **In progress**, **Blocked**, or **Done**. Update this file when priorities materially change.
