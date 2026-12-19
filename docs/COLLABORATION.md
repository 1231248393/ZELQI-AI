# Team Collaboration Workflow

ZELQI AI supports multiple contributors working at the same time through independent Git branches and pull requests.

## 1. Add contributors to the repository

The repository owner must invite each person as a collaborator:

1. Open **Settings → Collaborators** (or **Collaborators and teams**).
2. Choose **Add people**.
3. Enter the contributor's exact GitHub username.
4. Send the invitation. Each person must accept it.

Only give write access to people who should push branches and open pull requests. Do not share your GitHub password or personal access token.

## 2. Keep `main` as the shared stable branch

Do not have every contributor commit directly to `main`. Each person should create a separate branch for their task.

Suggested branch names:
- `feat/web-chat-ui`
- `feat/local-ollama-provider`
- `fix/auth-session`
- `docs/windows-installation`

## 3. Contributor setup

Each contributor clones the repository once:

```bash
git clone https://github.com/1231248393/ZELQI-AI.git
cd ZELQI-AI
```

Before beginning a task:

```bash
git switch main
git pull origin main
git switch -c feat/short-task-name
```

Work only on the assigned branch. Commit and push:

```bash
git add .
git commit -m "Add: describe the change"
git push -u origin feat/short-task-name
```

## 4. Open a pull request

1. Open the repository's **Pull requests** tab.
2. Select **New pull request**.
3. Set base to `main` and compare to your feature branch.
4. Describe what changed, how it was tested, and any limitations.
5. Request review from another contributor.
6. Address review comments and push additional commits to the same branch.
7. Merge only after review and required checks pass.

## 5. Keep long-running branches up to date

Before opening or updating a PR, synchronize with `main`:

```bash
git fetch origin
git switch main
git pull origin main
git switch feat/short-task-name
git merge main
```

Resolve conflicts carefully, run relevant tests, then push the branch again.

## 6. Avoid simultaneous-edit conflicts

- Assign clear ownership of files or modules for each task.
- Avoid two people editing the same files at the same time.
- Keep PRs small and focused.
- Pull the latest `main` before starting new work.
- Never force-push shared branches unless the team has explicitly coordinated it.
- Never commit `.env` files, tokens, passwords, generated dependencies, or private data.

## 7. Recommended team roles

| Role | Responsibility |
|---|---|
| Repository owner / maintainer | Manage access, priorities and merges |
| Contributor | Implement assigned issues on a feature branch |
| Reviewer | Review code, tests, security and documentation |

A person can hold more than one role. For a small team, require at least one review from someone other than the PR author before merging.

## 8. Repository settings to enable manually

In **Settings → Rules → Rulesets** (or **Branches**, depending on the GitHub UI), create a branch ruleset targeting `main`:

- Require a pull request before merging.
- Require at least 1 approval.
- Dismiss stale approvals when new commits are pushed.
- Require conversation resolution before merging.
- Block force pushes and branch deletion.
- Require status checks only after the project has a working CI workflow.

Do not require approvals from code owners until a valid `CODEOWNERS` file and reviewer team are configured. Keep an appropriate admin bypass only if the owner deliberately needs it.

## Important

A public repository lets people view and clone code, but it does **not** automatically give everyone write access. Contributors must be invited as collaborators (or work through forks and submit PRs).
