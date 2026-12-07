#!/usr/bin/env python3
"""
repo_graph.py — Persistent graph index & 1-file = 1-commit = 1-push loop runner
for /Users/kanchannath/Coding repositories.
"""

import argparse
import json
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

DEFAULT_ROOT = Path("/Users/kanchannath/Coding")
DEFAULT_GRAPH = Path(__file__).resolve().parent.parent / "repo_graph.json"


def run_git(repo: Path, args: list[str], check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(
        ["git", *args],
        cwd=str(repo),
        check=check,
        text=True,
        capture_output=True,
    )


def discover_repos(root: Path, max_depth: int = 3) -> list[Path]:
    repos: list[Path] = []
    root_depth = len(root.parts)
    for dirpath, dirnames, _ in os.walk(root):
        current = Path(dirpath)
        depth = len(current.parts) - root_depth
        if ".git" in dirnames:
            repos.append(current)
            dirnames[:] = []  # Do not descend into .git repo subdirs
            continue
        # Prune heavy or hidden directories
        dirnames[:] = sorted(
            d for d in dirnames
            if not d.startswith(".") and d not in {"node_modules", "venv", ".venv", "dist", "build", "__pycache__"}
        )
        if depth >= max_depth:
            dirnames[:] = []
    return sorted(repos)


def load_graph(graph_path: Path) -> dict:
    if graph_path.exists():
        try:
            return json.loads(graph_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            pass
    return {"root": str(DEFAULT_ROOT), "nodes": {}, "edges": []}


def save_graph(graph_path: Path, data: dict) -> None:
    graph_path.parent.mkdir(parents=True, exist_ok=True)
    graph_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def parse_porcelain(output: str, include_ds_store: bool) -> tuple[list[dict], int]:
    changes: list[dict] = []
    ds_store_count = 0
    for line in output.splitlines():
        if not line.strip():
            continue
        code = line[:2].strip()
        raw_path = line[3:].strip()
        # Handle renames: "old -> new"
        path = raw_path.split(" -> ")[-1].strip('"')
        if not include_ds_store and Path(path).name == ".DS_Store":
            ds_store_count += 1
            continue
        changes.append({"status": code, "path": path})
    return changes, ds_store_count


def get_repo_meta(repo: Path) -> tuple[str, str]:
    branch_res = run_git(repo, ["rev-parse", "--abbrev-ref", "HEAD"], check=False)
    branch = branch_res.stdout.strip() if branch_res.returncode == 0 else "UNKNOWN"
    remote_res = run_git(repo, ["remote", "get-url", "origin"], check=False)
    remote = remote_res.stdout.strip() if remote_res.returncode == 0 else "NO_REMOTE"
    return branch, remote


def cmd_scan(args: argparse.Namespace) -> int:
    root = Path(args.root).resolve()
    graph_path = Path(args.graph).resolve()
    graph = load_graph(graph_path)

    known_paths = {Path(n["path"]) for n in graph.get("nodes", {}).values()}
    if args.rebuild or not known_paths or graph.get("root") != str(root):
        repo_paths = discover_repos(root)
    else:
        # Keep existing valid graph nodes + check top-level Coding dir for any brand-new repos
        valid = [p for p in known_paths if (p / ".git").exists()]
        top_new = [
            d for d in root.iterdir()
            if d.is_dir() and not d.name.startswith(".") and (d / ".git").exists() and d not in known_paths
        ]
        repo_paths = sorted(set(valid + top_new))

    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    nodes: dict[str, dict] = {}
    edges: list[dict] = []
    dirty_repos: list[dict] = []
    ds_only_repos: list[str] = []

    for repo in repo_paths:
        rel_id = str(repo.relative_to(root))
        branch, remote = get_repo_meta(repo)
        st_res = run_git(repo, ["status", "--porcelain", "-uall"], check=False)
        changes, ds_count = parse_porcelain(st_res.stdout, args.include_ds_store)

        git_index = repo / ".git" / "index"
        index_mtime = git_index.stat().st_mtime if git_index.exists() else 0.0
        status_label = "dirty" if changes else "clean"

        nodes[rel_id] = {
            "path": str(repo),
            "branch": branch,
            "remote": remote,
            "index_mtime": index_mtime,
            "last_scanned": now,
            "status": status_label,
            "change_count": len(changes),
        }
        edges.append({"from": "root", "to": rel_id, "type": "CONTAINS"})
        if remote != "NO_REMOTE":
            edges.append({"from": rel_id, "to": remote, "type": "REMOTES_TO"})

        if changes:
            dirty_repos.append({
                "id": rel_id,
                "path": str(repo),
                "branch": branch,
                "remote": remote,
                "changes": changes,
                "ds_store_skipped": ds_count,
            })
        elif ds_count > 0:
            ds_only_repos.append(rel_id)

    save_graph(graph_path, {"root": str(root), "updated_at": now, "nodes": nodes, "edges": edges})

    summary = {
        "total_nodes": len(nodes),
        "clean_nodes": len(nodes) - len(dirty_repos),
        "dirty_nodes": len(dirty_repos),
        "ds_store_only_nodes": ds_only_repos,
        "dirty": dirty_repos,
    }
    print(json.dumps(summary, indent=2))
    return 0


def cmd_graph(args: argparse.Namespace) -> int:
    graph_path = Path(args.graph).resolve()
    graph = load_graph(graph_path)
    nodes = graph.get("nodes", {})
    print(f"Root: {graph.get('root')} | Nodes: {len(nodes)} | Updated: {graph.get('updated_at', 'never')}")
    for nid, info in sorted(nodes.items()):
        print(f"  [{info['status']:5}] {nid} ({info['branch']}) -> {info['remote']}")
    return 0


def cmd_push_loop(args: argparse.Namespace) -> int:
    repo = Path(args.repo).resolve()
    if not (repo / ".git").exists():
        print(f"ERROR: Not a git repository: {repo}", file=sys.stderr)
        return 1

    raw = Path(args.file).read_text(encoding="utf-8") if args.file else sys.stdin.read()
    items = json.loads(raw)
    if not isinstance(items, list) or not items:
        print("ERROR: Expected non-empty JSON list of {path, message} objects.", file=sys.stderr)
        return 1

    branch, remote = get_repo_meta(repo)
    if remote == "NO_REMOTE":
        print(f"ERROR: Repo {repo} has no 'origin' remote.", file=sys.stderr)
        return 1

    total = len(items)
    for idx, item in enumerate(items, 1):
        path = item["path"]
        message = item["message"]
        run_git(repo, ["add", "--", path])
        run_git(repo, ["commit", "-m", message])
        sha = run_git(repo, ["rev-parse", "--short", "HEAD"]).stdout.strip()
        run_git(repo, ["push", "origin", branch])
        print(f"[{idx}/{total}] {sha} {path} -> pushed ({branch})")

    # Update graph node status
    graph_path = Path(args.graph).resolve()
    if graph_path.exists():
        graph = load_graph(graph_path)
        for nid, info in graph.get("nodes", {}).items():
            if Path(info["path"]).resolve() == repo:
                st_res = run_git(repo, ["status", "--porcelain", "-uall"], check=False)
                rem_changes, _ = parse_porcelain(st_res.stdout, False)
                info["status"] = "dirty" if rem_changes else "clean"
                info["change_count"] = len(rem_changes)
                info["last_scanned"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
        save_graph(graph_path, graph)

    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Graph-indexed Git sync loop tool")
    parser.add_argument("--graph", default=str(DEFAULT_GRAPH), help="Path to repo_graph.json")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_scan = sub.add_parser("scan", help="Scan Coding repos using graph index")
    p_scan.add_argument("--root", default=str(DEFAULT_ROOT), help="Root Coding directory")
    p_scan.add_argument("--rebuild", action="store_true", help="Force full repo rediscovery")
    p_scan.add_argument("--include-ds-store", action="store_true", help="Include .DS_Store files")

    sub.add_parser("graph", help="Print cached repo graph summary")

    p_loop = sub.add_parser("push-loop", help="Commit and push files 1-by-1 in a loop")
    p_loop.add_argument("--repo", required=True, help="Target repository path")
    p_loop.add_argument("--file", help="Optional JSON file path (reads stdin if omitted)")

    args = parser.parse_args()
    if args.cmd == "scan":
        return cmd_scan(args)
    if args.cmd == "graph":
        return cmd_graph(args)
    if args.cmd == "push-loop":
        return cmd_push_loop(args)
    return 1


if __name__ == "__main__":
    sys.exit(main())
