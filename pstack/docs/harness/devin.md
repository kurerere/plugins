# pstack in Devin

pstack skills use Cursor names. In Devin (CLI, Desktop, and Cloud), read this file once per session, then map each Cursor name in a skill with the tables below. `<pstack>` means the folder that holds `skills/` and `docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Tools

| Cursor | Devin |
| --- | --- |
| `Task` | `run_subagent` (collect background worker results with `read_subagent` and `block: true`). |
| `AskQuestion` | `ask_user_question` when the session offers it; otherwise ask in chat with numbered options. |
| Open a todolist, or copy steps into the todolist tool | `todo_write` when the session offers it. Otherwise keep the list in your reply and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | `Read` `<pstack>/skills/<name>/SKILL.md` and follow it (the `skill` tool may refuse `disable-model-invocation: true` skills). When telling the user to type a command, write `/pstack:<name>`. |
| `Grep`, `Glob` | `grep` / `glob` tools when available, or `exec` with `rg`. |

## Subagent fields

| Cursor | Devin |
| --- | --- |
| `subagent_type: generalPurpose` | `profile: "subagent_general"` |
| `poteto-agent` | Only `subagent_general` inherits the parent's model; custom plugin profiles without `model:` (`pstack:poteto-agent`) use Devin's default subagent router (`agent.subagent_model`), and plugin `agents/` do not load in **Devin Cloud** sessions. When inheriting the parent model or running in Devin Cloud, spawn `profile: "subagent_general"` and instruct it to read `<pstack>/skills/poteto-mode/worker.md` and `<pstack>/skills/poteto-mode/SKILL.md` in full (including Principles) before any work. In local CLI/Desktop sessions where the default subagent router is acceptable, `profile: "pstack:poteto-agent"` is also available. |
| `comment-sicko` | When inheriting the parent model or running in Devin Cloud, spawn `profile: "subagent_general"` with the full `<pstack>/agents/comment-sicko.md` instructions in the prompt. In local CLI/Desktop sessions where the default subagent router is acceptable, `profile: "pstack:comment-sicko"` is also available. |
| `readonly: true` | `profile: "subagent_explore"` (read-only tools, uses Devin's default subagent model). If user rules require every subagent to strictly inherit the parent model, use `profile: "subagent_general"` instead and explicitly forbid editing files in the brief. |
| `readonly: false` | `profile: "subagent_general"`. |
| `environment: "cloud"` | A Devin session cannot spawn separate cloud VMs via `run_subagent`. Run workers locally with `is_background: true` and give concurrent writers separate Git worktrees or non-overlapping output paths. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Name branch `<b>` in the brief and tell the worker to check it out first. |
| `run_in_background: true` | `is_background: true`. Spawn all parallel workers in the same turn; background subagents only inherit already-approved tool permissions and auto-deny unapproved tools. |
| `resume` | `resume: <agent_id>` only when the work requires state retained inside that subagent (note: resumed subagents run in the foreground). Otherwise spawn a fresh subagent with the original brief and prior report per `poteto-mode`. |
| `file_attachments` | List the file paths in the brief. |

## Models

| Cursor | Devin |
| --- | --- |
| `claude-*`, `grok-*`, `gpt-*`, `gemini-*`, or other Cursor model slug | `run_subagent` accepts a `profile`, not a `model` parameter. Drop Cursor model slugs; never pass them. `subagent_general` inherits the parent's model; `subagent_explore` and custom profiles without `model:` use Devin's default subagent model (`agent.subagent_model` or the server-side router). |
| `auto` or `inherit-parent` | Omit `model` and use `profile: "subagent_general"` so the worker runs on the parent's model. |
| `pstack-models.mdc` (`~/.cursor/rules/pstack-models.mdc`) | Devin does not load `pstack-models.mdc`. Subagent models are controlled by `agent.subagent_model` in `~/.config/devin/config.json` or `model:` in custom agent files under `~/.config/devin/agents/`. |
| Diverse-vendor panels (`arena`, `interrogate`) | Keep the requested seat count running concurrently on `subagent_general`, skip the cross-vendor judge step, and report the panel as single-model (unless the user configured distinct custom model profiles in `~/.config/devin/agents/`). |

## setup-pstack

Devin selects subagent models via profiles and `agent.subagent_model` rather than per-call model slugs, so `/pstack:setup-pstack` cannot write effective per-role settings. Explain this limitation, suggest `devin models` and `agent.subagent_model` in `~/.config/devin/config.json`, and finish without writing `pstack-models.mdc`.

## Paths

| Cursor | Devin |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.devin/skills/` or `.agents/skills/` (project); `~/.config/devin/skills/` or `~/.agents/skills/` (user). |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | Devin plugin install cache (`devin plugins install`), manifest `.devin-plugin/plugin.json` or root `plugin.json`. |
| `.cursor/rules/`, always-applied rule | Project/plugin `AGENTS.md` (always-on) or `rules/*.md`. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when present locally. Read the local copy rather than fetching. |
| `agent-transcripts` (`~/.cursor/projects/<slug>/agent-transcripts/`) | No documented per-workspace transcript directory in Devin. Skip steps that require reading past session transcripts and say why. |

## Cursor-only features

Devin has no Cursor Automations, Bugbot, Cursor cloud agents, `/loop`, or `cursor-team-kit`. When a step needs one, write `Skipped in Devin: <step>. <reason>.` in your reply and continue to the next step without stopping or retrying. Leave a placeholder and name it if a later step expects an artifact from the skipped step.

| Cursor | Devin |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, `SendToUser` | Skip with the line. |
| Bugbot | GitHub PR Bugbot comments are regular review threads; triage them with `gh`. Skip steps that start, wait for, or configure Bugbot when the PR has no Bugbot check or comment. |
| Cursor cloud agents | Run workers concurrently with `is_background: true` and separate Git worktrees; skip steps requiring Cursor cloud agent dashboards. |
| `/loop` | Skip with the line, or wait between checks with bounded polling in a shell command when appropriate. |
| `deslop`, `control-cli`, `control-ui` (`cursor-team-kit`) | Not bundled in pstack. Skip or substitute available local tools/MCPs (such as Playwright MCP if configured). |
