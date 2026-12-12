# pstack harness trees

This folder is generated from `pstack/skills`, `pstack/agents`, `pstack/docs/guide`, `pstack/docs/harness/`, `pstack/README.md`, `pstack/LICENSE`, and `pstack/plugin.json`. Do not edit it by hand.

Cursor uses `pstack/` directly. Generated trees live under `harness/pstack/`:

- `claude-code/` — Claude Code plugin tree (leaves out `pstack/automations` and `pstack/assets`).
- `antigravity/` — Antigravity native plugin tree (includes `assets/logo.png`, adapted `agents/`, and `.antigravity-plugin/plugin.json`).
- `devin/` — Devin native plugin tree (includes `assets/logo.png`, adapted `agents/`, and `.devin-plugin/plugin.json`).
- `pi/` — Pi native package tree (leaves out `pstack/automations` and `pstack/assets`, includes adapted `agents/` and `package.json` with `pi.skills`).
- `codex/` — Codex native plugin tree (includes `assets/logo.png`, adapted `agents/`, `.codex-plugin/plugin.json`, and a local `.agents/plugins/marketplace.json`).

A relative link to a pstack file that a generated tree leaves out points at that file on GitHub `main` instead.

After editing those sources, run `node scripts/generate-pstack-harness-trees.mjs` from the repository root and commit the result.
