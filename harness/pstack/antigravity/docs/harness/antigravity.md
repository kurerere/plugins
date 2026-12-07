# pstack in Antigravity

pstack skills use Cursor names. In Antigravity, read this file once per session, then map each Cursor name in a skill with the tables below. `<pstack>` means the folder that holds `skills/` and `docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Tools

| Cursor | Antigravity |
| --- | --- |
| `Task` | `invoke_subagent` (`TypeName`, `Role`, `Prompt`, `Model`, `Workspace`). Collect results via reactive wakeup: subagents run asynchronously and send a message back when done. |
| `AskQuestion` | `ask_question` when the session offers it; otherwise ask in chat with numbered options. |
| Open a todolist, or copy steps into the todolist tool | `update_steps` when the session offers it. Otherwise keep the list in your reply and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | Load `<pstack>/skills/<name>/SKILL.md` via `read_file` and follow it. When you tell the user to type it, write `/<name>`. |
| `Grep`, `Glob` | `mcp_fast-tools_fast_batch_search` (when enabled) or `run_command` with `rg`. |
| `/swarm` typed by the user | Antigravity ships a built-in `/swarm` orchestrator and `swarm` tool. Inside a pstack flow, "the **swarm** skill" means `<pstack>/skills/swarm/SKILL.md` (implemented with `invoke_subagent` or `run_workflow`); invoke Antigravity's built-in `swarm` tool only when the user explicitly invoked `/swarm` or a skill instructs you to. |

## Subagent fields

| Cursor | Antigravity |
| --- | --- |
| `subagent_type: generalPurpose` | Built-in `TypeName: "self"` for write-capable tasks, or `"research"` for read-only exploration. |
| `poteto-agent` | Plugin subagent `TypeName: "poteto-agent"` with `Model: "inherit"`. Quota note: Antigravity may bill custom/plugin agents at a higher quota rate; if avoiding custom-agent quota overhead, spawn `TypeName: "self"` and open `Prompt` with `Read <pstack>/skills/poteto-mode/worker.md before anything else.` followed by the absolute path to `<pstack>/skills/poteto-mode/SKILL.md` to read in full (including Principles). |
| `comment-sicko` | Plugin subagent `TypeName: "comment-sicko"` with `Model: "inherit"` (or `TypeName: "self"` with the full `<pstack>/agents/comment-sicko.md` prompt and scope if avoiding custom-agent overhead). |
| `readonly: true` | `TypeName: "research"` (runs in a read-only sandbox with no network access). |
| `readonly: false` | `TypeName: "self"` or `TypeName: "poteto-agent"`. |
| `environment: "cloud"` | No remote Cursor cloud workers. Use `Workspace: "branch"` for an isolated Git worktree, or `Workspace: "share"` for shared directory storage. |
| `environment: "local"` | `Workspace: "inherit"` (default, shares parent workspace). |
| `cloud_base_branch: <b>` | Use `Workspace: "branch"` and name the base branch or commit `<b>` in `Prompt`. |
| `run_in_background: true` | Omit. `invoke_subagent` always launches in the background and notifies the parent on completion. |
| `resume` | Call `send_message` with the idle subagent's `conversationId` to re-awaken it with its prior context retained. |
| `file_attachments` | List the file paths in `Prompt`. |

## Models

| Cursor | Antigravity |
| --- | --- |
| `claude-*`, `grok-*`, `gpt-*`, `gemini-*`, or other Cursor model slug | `invoke_subagent` `Model` only accepts `"inherit"`, `"flash_lite"`, `"flash"`, or `"pro"`. Never pass a Cursor slug; use `Model: "inherit"` for pstack roles. |
| `auto` or `inherit-parent` | `Model: "inherit"` (the default), running on the parent conversation's selected model. |
| `pstack-models.mdc` (`~/.cursor/rules/pstack-models.mdc`) | Antigravity does not load `pstack-models.mdc`. Per-role model lines have no effect; all workers inherit the parent session model. |
| Diverse-vendor panels (`arena`, `interrogate`) | Keep the requested concurrent seat count (three by default) using `Model: "inherit"`. Skip the cross-vendor judge step and report the panel as single-model. |

## setup-pstack

In Antigravity, `/setup-pstack` explains that pstack workers inherit the model selected in the parent conversation. Finish without enumerating models or writing `pstack-models.mdc`.

## Paths

| Cursor | Antigravity |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.agents/skills/` (project) and `~/.gemini/config/skills/` (global). |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `~/.gemini/config/plugins/` (global) or `.agents/plugins/` (project); manifest is `.antigravity-plugin/plugin.json` or root `plugin.json`. |
| `.cursor/rules/`, always-applied rule | Project `AGENTS.md`, `GEMINI.md`, or `.agents/rules/*.md`; plugin `rules/AGENTS.md`. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when present locally. Read the local file rather than fetching. |
| `agent-transcripts` (`~/.cursor/projects/<slug>/agent-transcripts/`) | `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` (macOS default `~/.gemini/antigravity/brain/<conversation-id>/.system_generated/logs/transcript.jsonl`). |

## Cursor-only features

Antigravity has no Cursor Automations, Bugbot, Cursor cloud agents, `/loop`, or `cursor-team-kit`. When a step needs one, write `Skipped in Antigravity: <step>. <reason>.` in your reply and proceed to the next step without stopping or retrying. Leave a placeholder and name it if a later step expects an artifact from the skipped step.

| Cursor | Antigravity |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, `SendToUser` | Skip with the line. For recurring or delayed tasks requested by the user, use Antigravity's `schedule` tool (`/schedule`). |
| Bugbot | GitHub PR Bugbot comments are regular review threads; handle them with `gh`. Skip any step that starts, waits for, or configures Bugbot when the PR has no Bugbot check or comment. |
| Cursor cloud agents | `Workspace: "branch"` covers isolated local workers; skip any step requiring the Cursor cloud dashboard or remote VM. |
| `/loop` | Use `/goal` or the `schedule` tool (`/schedule`) when appropriate, or skip with the line. |
| `deslop`, `control-cli`, `control-ui` (`cursor-team-kit`) | Not bundled in pstack. Use Antigravity's built-in `browser` subagent (or configured browser MCP) for UI verification; skip `cursor-team-kit`-only commands if absent. |
