---
name: zero-dollar-carousel
description: >
  Set up "the $0 carousel": installs OpenCode (free, open source, works like Claude Code but runs any
  model) and picks the free open model GLM 5.3 Flash, so the user can make style-sheet carousels with no
  Claude subscription, no ChatGPT, no credits, nothing. Claude does the setup; the user only approves.
  Use when the user says "$0 carousel", "zero dollar carousel", "free carousel without a subscription",
  "set up OpenCode", "install opencode", "GLM 5.3", or picks the $0 option in the carousel skill.
---

# The $0 carousel (OpenCode + GLM 5.3 Flash)

You (Claude) set everything up so the user can later make carousels in **OpenCode** with a **free
open model**, no subscription. The carousel itself is made by the `carousel` skill in this same folder
(the style-sheet carousels, Free path: freely-licensed photos + code-rendered text). OpenCode reads
`.claude/skills/` in the project, so nothing has to be copied.

The user may not be technical. Before each command that installs something, say in one plain line what
it does, then run it (they approve the command). Never ask for a password in chat.

## 1 · Check this folder has the kit
The project root is the folder that contains `.claude/`. It must have `.claude/skills/carousel/SKILL.md`
and `carousel/scripts/doctor.py`. If not, stop and tell them to run the kit's INSTALL PROMPT first.

## 2 · Install OpenCode (skip if it's already there)
- Check: `opencode --version || ~/.opencode/bin/opencode --version`.
- Missing on macOS / Linux → the official installer: `curl -fsSL https://opencode.ai/install | bash`
  (installs to `~/.opencode/bin` and adds it to the shell PATH). Then use `~/.opencode/bin/opencode`
  for the rest of this session.
- Windows → OpenCode runs in WSL: tell them to open WSL (Ubuntu) and run the same installer there.

## 3 · Pick the free model
- Confirm it exists: `opencode models opencode | grep glm-5.3-flash-free`
  (free models in OpenCode need no account and no API key).
- If it's gone (free models rotate), run `opencode models opencode | grep free`, pick the strongest
  free one, and tell the user which one you picked and why.
- Write `opencode.json` in the project root so OpenCode opens on that model in this folder. If the file
  exists, keep its other keys and only set `model`:
  ```json
  {
    "$schema": "https://opencode.ai/config.json",
    "model": "opencode/glm-5.3-flash-free"
  }
  ```
- Copy `AGENTS.md` from this skill folder to the project root (OpenCode reads it as standing
  instructions; Claude Code ignores it). If an `AGENTS.md` already exists, append this one's text under
  it instead of replacing it.

## 4 · Get the carousel tools ready
Run `python3 carousel/scripts/doctor.py --fix` until it prints **READY**, so OpenCode's first carousel
doesn't stall on setup. If Python 3 is missing, tell them to install it from python.org and stop.

## 5 · Smoke test (free)
From the project root: `opencode run -m opencode/glm-5.3-flash-free "Reply with exactly: READY"`.
It should print READY. If it errors, show the error in plain words (no internet, model renamed → step 3).

## 6 · Tell the user how to use it (short, plain)
1. Open a Terminal in this folder (Finder → right-click the folder → **New Terminal at Folder**).
2. Type `opencode` and press Enter. The bottom bar should say **GLM 5.3 Flash** (if not, type `/models`
   and pick it).
3. Type: **generate me a carousel with style sheet references and let me pick which one**
4. It opens the style gallery, asks which style, gives you 3 topic ideas, researches the facts, and
   builds the slides into `carousel/output/<name>/`.
5. If it stops halfway, type **keep going** (or **open it for me** to see the slides).

Be honest about the trade-offs: it's slower than Claude, a few photos can come out softer (Wikimedia
limits big downloads, so it grabs smaller versions), and it sometimes pauses and waits for you. The $0
route is for the **style-sheet carousels**. The engaging (talking) and seamless carousels are built and
tested for Claude Code.
