# Security Policy

## Reporting a vulnerability

Please do not publish exploitable vulnerability details, credentials, tokens, private keys, or personal data in a public issue.

Use GitHub's private vulnerability reporting feature for this repository if it is enabled. Otherwise, contact the repository maintainer privately through the contact method listed on the GitHub profile.

Include:
- A clear description of the affected component
- Steps to reproduce or a proof of concept that does not expose real user data
- Potential impact
- Any suggested mitigation

## Secret handling

- Never commit API keys, access tokens, passwords, signing keys or production credentials.
- Keep local secrets in ignored environment files or a dedicated secret manager.
- Rotate any credential that is accidentally exposed.
- Sanitize logs before sharing them.

## Scope

Security reports should focus on vulnerabilities in this project and its maintained dependencies. Please allow maintainers reasonable time to investigate and prepare a fix before public disclosure.
