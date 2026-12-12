# pstack in Codex

pstack skills use Cursor names. In Codex, read this file once per session, then map each Cursor name in a skill with the tables below. `<pstack>` means the folder that holds `skills/` and `docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Tools

| Cursor | Codex |
| --- | --- |
| `Task` | Use `spawn_agent` when the session provides it. Spawning is asynchronous; the child's final answer arrives as a message. Use `wait_agent` only when the next step blocks on an agent update, and do not poll; it reports mailbox activity, not the result body. Use `followup_task` for a new turn on an existing agent and `send_message` for context that does not need a turn. If the session has no subagent tool, execute the step inline and note that no subagent is available. |
| `AskQuestion` | Ask in plain text with numbered options. In `codex exec` or another non-interactive run, state the assumption and proceed. |
| Open a todolist, or copy steps into the todolist tool | Use `update_plan` when the session offers it. Otherwise keep the step list in your reply and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | Read `<pstack>/skills/<name>/SKILL.md` with `exec_command` and follow it. When telling the user to invoke a skill manually, write `$pstack:<name>` (for example `$pstack:poteto-mode`). |
| `Grep`, `Glob` | `exec_command` with `rg`, `find`, or `git grep`. |
| Read, edit, write, shell | Use `exec_command` to inspect files and run commands, and `apply_patch` for every file edit. |

## Subagent fields

| Cursor | Codex |
| --- | --- |
| `subagent_type: generalPurpose` | `spawn_agent` when available. Codex has no Cursor `subagent_type` field on the call. If the session has no subagent tool, execute the step inline and note the fallback. |
| `poteto-agent` | Spawn a fresh agent. Open its task with `Read <pstack>/skills/poteto-mode/worker.md before anything else.` and give the absolute path to `<pstack>/skills/poteto-mode/SKILL.md`, instructing it to read the file in full, including Principles, before any work. The generated `agents/poteto-agent.md` carries the same wrapper when the Codex surface lists plugin agents. |
| `comment-sicko` | Spawn a fresh agent and tell it to read `<pstack>/agents/comment-sicko.md` in full and apply those rules to the named files or diff. |
| `readonly: true` | Codex subagents inherit the parent permissions and have no read-only selector. Put `Do not edit files, create commits, or change repository state` in the brief, prefer read-only commands, and run `git status --short` after the agent returns. |
| `readonly: false` | `spawn_agent` with normal workspace permissions. |
| `environment: "cloud"` | Codex runs local agents, not Cursor cloud workers. Spawn local agents and partition file ownership so concurrent writers do not touch the same files. Create a separate Git worktree only when the user explicitly asks for one. |
| `environment: "local"` | Omit. `spawn_agent` runs in the current workspace. |
| `cloud_base_branch: <b>` | Name branch or commit `<b>` in the task for context. Do not switch branches or create a worktree without explicit user approval. |
| `run_in_background: true` | Omit. `spawn_agent` runs asynchronously and reports a final answer when it finishes. Do not poll; call `wait_agent` only when blocked on the result. |
| `resume` | Use `followup_task` on the existing agent only when the work needs state that lives there, such as its checkout or running process. Otherwise spawn a fresh agent with the original brief, later directives, and the prior report. |
| `file_attachments` | List the file paths in the task so the agent opens them with `exec_command`. |

## Models

| Cursor | Codex |
| --- | --- |
| `claude-*`, `grok-*`, `gpt-*`, `gemini-*`, or another Cursor model slug | Never pass Cursor slugs to Codex. Omit `model` and `reasoning_effort` so the agent inherits the parent session. Pass them only when the user names a model or effort that the active Codex session exposes. |
| `auto` or `inherit-parent` | Omit `model` and `reasoning_effort` so the agent inherits the parent session. |
| `pstack-models.mdc` (`~/.cursor/rules/pstack-models.mdc`) | Codex does not load `.mdc` files and does not use a separate pstack model config. The active session's model and reasoning effort come from its model picker or `~/.codex/config.toml` (`model`, `model_reasoning_effort`). |
| Diverse-vendor panels (`arena`, `interrogate`) | Keep the requested concurrent seat count (three by default). If distinct vendor models are not configured for the session, run all seats inheriting the parent model, skip the cross-vendor judge step, and report the panel as single-model. |

## setup-pstack

In Codex, `$pstack:setup-pstack` explains that agents inherit the active session's model and reasoning effort, set through Codex's model picker or `~/.codex/config.toml`. Finish without enumerating Cursor slugs or writing `pstack-models.mdc`. The verification-skill offers in the rest of the skill still apply.

## Paths

| Cursor | Codex |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.agents/skills/` (project); `$CODEX_HOME/skills/` (user, default `~/.codex/skills/`); plus the installed pstack plugin's `skills/` directory. |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | Installed plugin cache under `$CODEX_HOME/plugins/cache/<marketplace>/<plugin>/<version>/`, or the local marketplace checkout. Manifest is `.codex-plugin/plugin.json` or a root Agent Plugins `plugin.json`. |
| `.cursor/rules/`, always-applied rule | `AGENTS.md` in the repository and its ancestors, plus `~/.codex/AGENTS.md`. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when present locally. Read the local copy rather than fetching. |
| `agent-transcripts` (`~/.cursor/projects/<slug>/agent-transcripts/`) | Session JSONL files under `$CODEX_HOME/sessions/YYYY/MM/DD/rollout-*.jsonl`, indexed by `$CODEX_HOME/session_index.jsonl`. Read files whose `session_meta` has the current workspace `cwd`; do not read other workspaces. |

## Cursor-only features

Codex has no Cursor Automations, Bugbot, Cursor cloud agents, built-in PR tool, `/loop`, or `cursor-team-kit`. When a step needs one, write `Skipped in Codex: <step>. <reason>.` in your reply and continue to the next step without stopping or retrying. Leave a placeholder and name it if a later step expects an artifact from the skipped step.

| Cursor | Codex |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, `SendToUser` | Skip with the line. Use an external scheduler running `codex exec` when the user asks for recurring work. |
| Bugbot | GitHub PR Bugbot comments are regular review threads; handle them with `gh`. Skip any step that starts, waits for, or configures Bugbot when the PR has no Bugbot check or comment. |
| Cursor cloud agents | Run local Codex agents with non-overlapping file scopes. Skip any step requiring the Cursor cloud dashboard or remote VM. |
| A built-in PR tool | Use the forge command that the step gives, such as `gh pr create`. That is not a skip, so write no line. |
| `/loop` | Skip with the line, use a bounded shell loop while waiting on CI or a build, or run the repeated task through external `codex exec` automation. |
| `deslop`, `control-cli`, `control-ui` (`cursor-team-kit`) | Not bundled in pstack. Use an installed equivalent skill or configured browser/GUI tools when available; otherwise skip with the line. |
