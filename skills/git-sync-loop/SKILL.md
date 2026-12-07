---
name: git-sync-loop
description: "Graph-indexed multi-repo Git syncer for /Users/kanchannath/Coding. Maintains a persistent repo graph (repo_graph.json) to skip full directory scans and save tokens, finds all uncommitted file changes, and commits + pushes each change individually in a 1-change = 1-commit = 1-push loop to GitHub. Trigger on /git-sync-loop, 'commit and push all coding folders', 'one change one commit one push', or 'sync coding repos'."
---

# Git Sync Loop (`git-sync-loop`)

Token-efficient, graph-indexed Git synchronization across `/Users/kanchannath/Coding`.
Every dirty file gets its own commit and its own `git push` (**1 file = 1 commit = 1 push**).

## Why Graph-Indexed?

Instead of scanning every folder with shell/find commands and burning tokens on clean repos, `scripts/repo_graph.py` maintains a persistent **Repo Graph** (`repo_graph.json`):
- **Nodes**: Each Git repository under `/Users/kanchannath/Coding` (path, branch, remote URL, `.git/index` mtime, last status).
- **Edges**: `CONTAINS` (workspace -> repo) and `REMOTES_TO` (repo -> GitHub URL).
- **Token Savings**: Only dirty repos and changed file paths are returned to the model; clean nodes are summarized as a single count.

---

## Workflow

### Step 1: Query & Refresh the Repo Graph (1 command)
Run the deterministic scanner from the skill's `scripts/` directory:
```bash
python3 ~/.gemini/config/skills/git-sync-loop/scripts/repo_graph.py scan
```
- Pass `--rebuild` if new nested repositories were added deep inside `/Users/kanchannath/Coding`.
- Pass `--include-ds-store` only if the user explicitly wants `.DS_Store` files included.

### Step 2: Check for Ambiguities or Hazards (Ask First)
Before committing or pushing, check the scan output:
- If a repo has **no `origin` remote** or is in **detached HEAD**, ask the user.
- If **sensitive files** appear (`.env`, `*.pem`, `*.key`, `secrets/`, credentials), exclude them and ask the user.
- If repos only have `.DS_Store` changes (reported separately), skip them by default or confirm with the user.

### Step 3: Execute 1-Change = 1-Commit = 1-Push Loop
For each approved dirty repo, generate a concise, descriptive Conventional Commit message per file (`feat:`, `fix:`, `test:`, `docs:`, `chore:`), then run `push-loop` with a JSON payload via stdin or a file:

```bash
python3 ~/.gemini/config/skills/git-sync-loop/scripts/repo_graph.py push-loop --repo /Users/kanchannath/Coding/<RepoName> <<'EOF'
[
  {"path": "src/example.py", "message": "feat: add example module"},
  {"path": "tests/test_example.py", "message": "test: add unit tests for example module"}
]
EOF
```

The script loops through each item:
1. `git add -- <path>`
2. `git commit -m <message>`
3. `git push origin <branch>`
4. Updates the repo node in `repo_graph.json` to `clean` when finished.

### Step 4: Verify & Report
Confirm the repo is clean (`git -C <repo> status --short`) and report:
- Total commits & pushes per repo (with first..last short SHA)
- Any skipped repos/files (e.g., `.DS_Store`)

## Extra Commands
View the current repository graph structure:
```bash
python3 ~/.gemini/config/skills/git-sync-loop/scripts/repo_graph.py graph
```
