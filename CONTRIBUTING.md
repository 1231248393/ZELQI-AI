# Contributing to ZELQI AI

Thank you for contributing.

## Before starting
- Read the README and relevant component documentation.
- Check existing issues to avoid duplicate work.
- For substantial changes, open an issue first to discuss the approach.
- Never include credentials, tokens, private data or local environment files.

## Branch workflow

Use a descriptive feature branch:

```bash
git switch main
git pull origin main
git switch -c feat/short-description
```

Make focused commits with clear messages:

```bash
git add <files>
git commit -m "Add: concise description"
git push -u origin feat/short-description
```

Then open a pull request against `main`.

## Pull request checklist
- [ ] Explain the problem and proposed change.
- [ ] Link related issues.
- [ ] Include screenshots or recordings for UI changes when useful.
- [ ] Add or update tests.
- [ ] Run relevant checks and report their results.
- [ ] Update documentation and configuration examples.
- [ ] Confirm no secrets or generated dependency folders are included.

## Bug reports

Include:
- Operating system and version
- Relevant runtime and dependency versions
- Steps to reproduce
- Expected and actual behaviour
- Sanitized logs or screenshots

Remove access tokens, API keys, passwords and personal data before posting.

## Feature requests

Describe the user problem, proposed behaviour, alternatives considered, and acceptance criteria.

## Code of conduct

Be respectful, constructive and considerate. Harassment, discrimination and abusive behaviour are not acceptable.
