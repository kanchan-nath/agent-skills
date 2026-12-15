---
name: skill-matcher
description: "Intelligent Skill Router and Auto-Matcher for the installed Claude Skills library (425+ production skills). Use whenever the user gives a task, workflow request, or command that benefits from specialized domain expertise (engineering, architecture, security, TDD, code review, performance profiling, product management, marketing, finance, executive advisory, or compliance). Automatically finds, activates, and executes the most powerful skill for the task."
---

# Skill Matcher & Auto-Activator

Automated routing and execution engine connected to the installed **Claude Skills Library** (`~/.gemini/claude-skills/`).
It allows Antigravity to match any task, prompt, or command against 425+ specialized production skills, retrieve the exact workflow instructions, and execute the task with standard-library deterministic tools.

---

## When to Use

Use this skill whenever:
- The user asks to execute an engineering, architecture, review, testing, or debugging task.
- The user requests marketing, SEO, content, PRD, product strategy, or user story creation.
- The user asks for financial modeling, compliance (ISO/GDPR/SOC2/HIPAA), or executive decision support.
- The user issues a shortcut command (e.g. `tdd`, `retro`, `code-to-prd`, `rice`, `seo-audit`, `agent-forensics`).

---

## How It Works

```mermaid
flowchart TD
    UserQuery["User Task / Command"] --> Matcher["find-skill CLI / Semantic Matcher"]
    Matcher --> BestSkill["Identify Most Powerful Skill"]
    BestSkill --> LoadDoc["Read SKILL.md in ~/.gemini/claude-skills/.gemini/skills/<name>"]
    LoadDoc --> ExecTools["Discover deterministic scripts in scripts/"]
    ExecTools --> Execution["Execute task with expert methodology"]
```

---

## Autonomous Execution Protocol

### Step 1: Match the Task
Run the deterministic skill matcher script:
```bash
python3 ~/.gemini/claude-skills/scripts/find-skill.py "<task description or command>"
```
Or for JSON machine-readable output:
```bash
python3 ~/.gemini/claude-skills/scripts/find-skill.py "<task description or command>" --json
```

### Step 2: Read Skill Instructions
From the matched result, read the skill's instruction file:
`~/.gemini/claude-skills/.gemini/skills/<skill_name>/SKILL.md`

### Step 3: Run Helper Scripts (if present)
If the skill contains helper scripts in its `scripts/` folder (e.g., `bundle_analyzer.py`, `seo_checker.py`, `tdd_workflow.py`), run them to provide deterministic, verified results:
```bash
python3 ~/.gemini/claude-skills/.gemini/skills/<skill_name>/scripts/<tool>.py [args]
```

### Step 4: Execute & Deliver
Apply the methodology described in the skill's `SKILL.md` to complete the user's task. Mention concisely which skill was leveraged.

---

## Skill Categories Overview

| Category | Skills Count | Key Areas Covered |
|:---|:---:|:---|
| **Engineering (Core & Advanced)** | 148 | Architecture, TDD, code reviews, React/frontend, backend, security, DevOps, performance profiling, LLM cost optimization, agent memory, RAG |
| **Product Management** | 18 | PRD writing, user stories, RICE scoring, product strategy, roadmaps, Apple HIG |
| **Marketing & Growth** | 57 | SEO audit, AEO (Answer Engine Optimization), CRO, copywriting, email sequences, A/B test setup |
| **C-Level Advisory** | 62 | CEO, CTO, CFO, CMO, CRO strategic frameworks, board decks, executive decision-making |
| **Compliance & Regulatory** | 28 | ISO 13485, ISO 27001, SOC 2, HIPAA, GDPR, FDA QMSR, AI Act |
| **Finance** | 7 | DCF modeling, SaaS unit economics, month-end close, budgeting |
| **Project & Delivery** | 21 | Sprint health, flow metrics, Jira/Confluence alignment, retrospectives |
| **Automated Commands** | 35 | Direct slash/CLI workflows (`tdd`, `tech-debt`, `rice`, `a11y-audit`, etc.) |

---

## Quick Reference CLI Commands

```bash
# Search for skills matching a query
find-skill "reduce react bundle size"

# Inspect the full instructions of any skill
find-skill --info tdd-guide

# List all categories
find-skill --categories
```
