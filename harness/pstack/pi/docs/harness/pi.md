# pstack in Pi

pstack skills use Cursor names. In Pi, read this file once per session, then map each Cursor name in a skill with the tables below. `<pstack>` means the folder that holds `skills/` and `docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Tools

| Cursor | Pi |
| --- | --- |
| `Task` | Use `acp_delegate` when the session provides it (for example via `billion-context`); fetch a result once with `acp_delegate_wait({ runId })` or wait for the automatic completion notification, and never poll. If the session has no subagent tool, execute the step inline in the current session (or via `bash` with `pi --print`) and note that no subagent extension is loaded. |
| `AskQuestion` | Pi has no interactive question tool. Ask in plain text with numbered options. In `--print` / non-interactive runs, state your assumption and proceed. |
| Open a todolist, or copy steps into the todolist tool | Pi has no built-in todolist tool. Keep the step list in your reply and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | Use `read` on `<pstack>/skills/<name>/SKILL.md` and follow it. When telling the user to invoke a skill manually, write `/skill:<name>` (for example `/skill:poteto-mode`). |
| `Grep`, `Glob` | Use built-in `grep`, `find`, or `ls` when enabled; otherwise run `rg` or `find` via `bash`. |
| Read, edit, write, shell | Use Pi's built-in `read`, `edit`, `write`, and `bash` tools. |

## Subagent fields

| Cursor | Pi |
| --- | --- |
| `subagent_type: generalPurpose` | With `acp_delegate`: `agent: "worker"` for code changes, or `"researcher"` / `"reviewer"` / `"planner"` / `"oracle"` for read-only work. |
| `poteto-agent` | Pi does not auto-load `agents/*.md`. With `acp_delegate`, use `agent: "worker"` and open `task` with `Read <pstack>/skills/poteto-mode/worker.md before anything else.` plus the absolute path to `<pstack>/skills/poteto-mode/SKILL.md` (instructing the delegate to read it in full, including Principles, before any work). |
| `comment-sicko` | With `acp_delegate`, use `agent: "worker"` and instruct it to read `<pstack>/agents/comment-sicko.md` in full and apply those rules to the named files or diff. |
| `readonly: true` | With `acp_delegate`, pick a read-only agent matching the task: `reviewer` (code review), `researcher` (codebase exploration), `planner` (planning), or `oracle` (advice). |
| `readonly: false` | With `acp_delegate`, use `agent: "worker"` (`read`, `edit`, `write`, `bash`). |
| `environment: "cloud"` | Pi has no remote Cursor cloud workers. Run `acp_delegate` locally with `async: true`, and partition file ownership so concurrent writers do not touch the same files (only create a separate Git worktree if the user explicitly asks for one). |
| `environment: "local"` | Omit. `acp_delegate` defaults to the current `cwd`. |
| `cloud_base_branch: <b>` | Name branch or commit `<b>` in `task` for context; do not switch branches or create a worktree without explicit user approval. |
| `run_in_background: true` | Omit or pass `async: true` (the default for `acp_delegate`; auto-downgrades to sync in `--print` / JSON one-shot sessions). |
| `resume` | Pass `resumeFrom: "<runId>"` only to continue a failed or cancelled `acp_delegate` run. For follow-ups after a completed run, launch a fresh delegate with the original brief and the prior result file path. |
| `file_attachments` | List the file paths in `task` so the delegate opens them with `read`. |

## Models

| Cursor | Pi |
| --- | --- |
| `claude-*`, `grok-*`, `gpt-*`, `gemini-*`, or other Cursor model slug | Never pass Cursor slugs to Pi. Pi model IDs use `provider/id` and depend on configured providers. Omit `model` and `thinkingLevel` on `acp_delegate` so delegates inherit the parent session's model and thinking level, unless the user asks for a specific configured `provider/id`. |
| `auto` or `inherit-parent` | Omit `model` and `thinkingLevel` so the delegate inherits the parent session. |
| `pstack-models.mdc` (`~/.cursor/rules/pstack-models.mdc`) | Pi does not load `.mdc` files and does not use a separate pstack model config. Models come from the active Pi session (`/model`, `/thinking`) or `~/.pi/agent/settings.json` (`defaultProvider`, `defaultModel`, `defaultThinkingLevel`). |
| Diverse-vendor panels (`arena`, `interrogate`) | Keep the requested concurrent seat count (three by default). If distinct vendor models are not configured for the session, run all seats inheriting the parent model, skip the cross-vendor judge step, and report the panel as single-model. |

## setup-pstack

In Pi, `/skill:setup-pstack` explains that delegates inherit the active session's model and thinking level (configured via `/model`, `/thinking`, or `~/.pi/agent/settings.json`). Finish without enumerating Cursor slugs or writing `pstack-models.mdc`.

## Paths

| Cursor | Pi |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.pi/skills/` or `.agents/skills/` (project); `~/.pi/agent/skills/` or `~/.agents/skills/` (user); plus any local or installed Pi package declared in `settings.json`. |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | Installed Pi package root (declared under `packages` in `~/.pi/agent/settings.json` or `.pi/settings.json`); manifest is `package.json` with a `pi` field. |
| `.cursor/rules/`, always-applied rule | `AGENTS.md` (or `CLAUDE.md`) in the repository, its ancestors, and `~/.pi/agent/AGENTS.md`. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when present locally. Read the local copy rather than fetching. |
| `agent-transcripts` (`~/.cursor/projects/<slug>/agent-transcripts/`) | Session JSONL files under `~/.pi/agent/sessions/` (or `sessionDir` / `PI_CODING_AGENT_SESSION_DIR`), grouped by working directory. Read only the current workspace's directory. |

## Cursor-only features

Pi has no Cursor Automations, Bugbot, Cursor cloud agents, `/loop`, or `cursor-team-kit`. When a step needs one, write `Skipped in Pi: <step>. <reason>.` in your reply and continue to the next step without stopping or retrying. Leave a placeholder and name it if a later step expects an artifact from the skipped step.

| Cursor | Pi |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, `SendToUser` | Skip with the line. |
| Bugbot | GitHub PR Bugbot comments are regular review threads; handle them with `gh`. Skip any step that starts, waits for, or configures Bugbot when the PR has no Bugbot check or comment. |
| Cursor cloud agents | Run local `acp_delegate` workers with `async: true` and non-overlapping file scopes; skip any step requiring the Cursor cloud dashboard or remote VM. |
| `/loop` | Skip with the line, or use bounded polling inside a `bash` command when waiting on CI or a build. |
| `deslop`, `control-cli`, `control-ui` (`cursor-team-kit`) | Not bundled in pstack. Use an installed standalone `deslop` skill or configured browser/GUI MCPs (such as `use_browse`, `cua-driver`, or Playwright) when available; otherwise skip with the line. |
