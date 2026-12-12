#!/usr/bin/env node

import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PSTACK = join(ROOT, "pstack");
const SKILLS = join(PSTACK, "skills");
// Outside pstack/ so Cursor, which copies the whole plugin folder, does not install this tree too.
const OUT = join(ROOT, "harness", "pstack");
const GUIDE = "docs/guide";
const COMMAND = "node scripts/generate-pstack-harness-trees.mjs";
const GITHUB = "https://github.com/cursor/plugins";
const LINK = /\]\(([^)\s]+)\)/g;

const SOURCE_MANIFEST = JSON.parse(readFileSync(join(PSTACK, "plugin.json"), "utf8"));

function splitFrontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n*([\s\S]*)$/);
  if (!match) return { frontmatter: "", body: text };
  return { frontmatter: match[1], body: match[2] };
}

function getFrontmatterLine(frontmatter, key) {
  const match = frontmatter.match(new RegExp(`^${key}:(.*)$`, "m"));
  return match ? `${key}:${match[1]}` : undefined;
}

function makeAntigravityManifest(source) {
  return `${JSON.stringify(
    {
      $schema: "https://antigravity.google/schemas/v1/plugin.json",
      name: source.name,
      displayName: "pstack",
      version: source.version,
      description: source.description,
      logo: "assets/logo.png",
      suggestedPrompts: [
        "/poteto-mode inspect this repo and explain how the core flow works",
        "/interrogate review the current branch diff for real bugs",
        "/poteto-help which skill or playbook fits my current task?",
      ],
      author: source.author,
      homepage: source.homepage,
      repository: source.repository,
      license: source.license,
      keywords: source.keywords,
    },
    null,
    2,
  )}\n`;
}

function makeDevinManifest(source) {
  return `${JSON.stringify(
    {
      $schema: source.$schema,
      name: source.name,
      version: source.version,
      description: source.description,
      logo: "assets/logo.png",
      author: source.author,
      homepage: source.homepage,
      repository: source.repository,
      license: source.license,
      keywords: source.keywords,
    },
    null,
    2,
  )}\n`;
}

function makePiManifest(source) {
  const keywords = ["pi-package", ...(source.keywords ?? []).filter((k) => k !== "pi-package")];
  return `${JSON.stringify(
    {
      name: source.name,
      version: source.version,
      description: source.description,
      author: source.author,
      homepage: source.homepage,
      repository: source.repository,
      license: source.license,
      keywords,
      pi: {
        skills: ["./skills"],
      },
    },
    null,
    2,
  )}\n`;
}

function makeCodexManifest(source) {
  const keywords = ["codex-plugin", ...(source.keywords ?? []).filter((k) => k !== "codex-plugin")];
  return `${JSON.stringify(
    {
      name: source.name,
      version: source.version,
      description: source.description,
      author: source.author,
      homepage: source.homepage,
      repository: source.repository,
      license: source.license,
      keywords,
      skills: "./skills/",
      interface: {
        displayName: "pstack",
        shortDescription: "Rigorous agent workflows you can parallelize with confidence.",
        longDescription: source.description,
        developerName: source.author.name,
        category: "Developer Tools",
        capabilities: ["Interactive", "Read", "Write"],
        defaultPrompt: [
          "$pstack:poteto-mode inspect this repo and explain how the core flow works",
          "$pstack:interrogate review the current branch diff for real bugs",
          "$pstack:poteto-help which skill or playbook fits my current task?",
        ],
        websiteURL: source.homepage,
        logo: "./assets/logo.png",
      },
    },
    null,
    2,
  )}\n`;
}

function makeCodexMarketplace(source) {
  return `${JSON.stringify(
    {
      name: source.name,
      interface: {
        displayName: "pstack",
      },
      plugins: [
        {
          name: source.name,
          source: {
            source: "local",
            path: ".",
          },
          policy: {
            installation: "AVAILABLE",
            authentication: "ON_INSTALL",
          },
          category: "Developer Tools",
        },
      ],
    },
    null,
    2,
  )}\n`;
}

function transformAgentMarkdown(rawText, { extraFrontmatterLines, bodyTransform }) {
  const { frontmatter, body } = splitFrontmatter(rawText);
  const nameLine = getFrontmatterLine(frontmatter, "name");
  const descLine = getFrontmatterLine(frontmatter, "description");
  const headerLines = [nameLine, descLine, ...extraFrontmatterLines].filter(Boolean);
  const nextBody = bodyTransform ? bodyTransform(body) : body;
  return `---\n${headerLines.join("\n")}\n---\n\n${nextBody}`;
}

const TARGETS = [
  {
    name: "Claude Code",
    tree: "claude-code",
    adapter: "docs/harness/claude-code.md",
    manifests: ["plugin.json", ".claude-plugin/plugin.json"],
    includeAssets: false,
    renderManifest: () => readFileSync(join(PSTACK, "plugin.json")),
    renderAgent: (_path, entry) => entry,
    adapterLine:
      "In Claude Code, read [the Claude Code adapter](../../docs/harness/claude-code.md) once per session before you follow this skill. " +
      "It maps the Cursor names in pstack skills to Claude Code.",
  },
  {
    name: "Antigravity",
    tree: "antigravity",
    adapter: "docs/harness/antigravity.md",
    manifests: ["plugin.json", ".antigravity-plugin/plugin.json"],
    includeAssets: true,
    renderManifest: () => Buffer.from(makeAntigravityManifest(SOURCE_MANIFEST)),
    renderAgent: (relPath, entry) => {
      const raw = entry.bytes.toString("utf8");
      if (relPath === "agents/poteto-agent.md") {
        const transformed = transformAgentMarkdown(raw, {
          extraFrontmatterLines: [
            "model: inherit",
            "subagent: true",
            "mainAgent: false",
            "inheritMcp: true",
            "inheritCustomizations: true",
          ],
          bodyTransform: (body) =>
            body
              .replaceAll("~/.cursor/plugins/", "~/.gemini/config/plugins/")
              .replaceAll(".cursor-plugin/plugin.json", "plugin.json"),
        });
        return { bytes: Buffer.from(transformed), executable: entry.executable };
      }
      if (relPath === "agents/comment-sicko.md") {
        const transformed = transformAgentMarkdown(raw, {
          extraFrontmatterLines: [
            "model: inherit",
            "subagent: true",
            "mainAgent: false",
            "inheritMcp: false",
            "inheritCustomizations: true",
          ],
        });
        return { bytes: Buffer.from(transformed), executable: entry.executable };
      }
      return entry;
    },
    adapterLine:
      "In Antigravity, read [the Antigravity adapter](../../docs/harness/antigravity.md) once per session before you follow this skill. " +
      "It maps the Cursor names in pstack skills to Antigravity.",
  },
  {
    name: "Devin",
    tree: "devin",
    adapter: "docs/harness/devin.md",
    manifests: ["plugin.json", ".devin-plugin/plugin.json"],
    includeAssets: true,
    renderManifest: () => Buffer.from(makeDevinManifest(SOURCE_MANIFEST)),
    renderAgent: (relPath, entry) => {
      const raw = entry.bytes.toString("utf8");
      if (relPath === "agents/poteto-agent.md") {
        const transformed = transformAgentMarkdown(raw, {
          extraFrontmatterLines: [],
          bodyTransform: (body) =>
            body
              .replace("`~/.cursor/plugins/`", "the current plugin directory or `~/.config/devin/plugins/`")
              .replaceAll(".cursor-plugin/plugin.json", "plugin.json"),
        });
        return { bytes: Buffer.from(transformed), executable: entry.executable };
      }
      return entry;
    },
    adapterLine:
      "In Devin, read [the Devin adapter](../../docs/harness/devin.md) once per session before you follow this skill. " +
      "It maps the Cursor names in pstack skills to Devin.",
  },
  {
    name: "Pi",
    tree: "pi",
    adapter: "docs/harness/pi.md",
    manifests: ["package.json"],
    includeAssets: false,
    renderManifest: () => Buffer.from(makePiManifest(SOURCE_MANIFEST)),
    renderAgent: (relPath, entry) => {
      const raw = entry.bytes.toString("utf8");
      if (relPath === "agents/poteto-agent.md") {
        const transformed = transformAgentMarkdown(raw, {
          extraFrontmatterLines: [],
          bodyTransform: (body) =>
            body
              .replace("`~/.cursor/plugins/`", "the installed Pi package root (declared in `~/.pi/agent/settings.json` or `.pi/settings.json`)")
              .replaceAll(".cursor-plugin/plugin.json", "package.json"),
        });
        return { bytes: Buffer.from(transformed), executable: entry.executable };
      }
      return entry;
    },
    adapterLine:
      "In Pi, read [the Pi adapter](../../docs/harness/pi.md) once per session before you follow this skill. " +
      "It maps the Cursor names in pstack skills to Pi.",
  },
  {
    name: "Codex",
    tree: "codex",
    adapter: "docs/harness/codex.md",
    manifests: [".codex-plugin/plugin.json"],
    includeAssets: true,
    renderManifest: () => Buffer.from(makeCodexManifest(SOURCE_MANIFEST)),
    renderExtras: () => ({
      ".agents/plugins/marketplace.json": Buffer.from(makeCodexMarketplace(SOURCE_MANIFEST)),
    }),
    renderAgent: (relPath, entry) => {
      const raw = entry.bytes.toString("utf8");
      if (relPath === "agents/poteto-agent.md") {
        const transformed = transformAgentMarkdown(raw, {
          extraFrontmatterLines: [],
          bodyTransform: (body) =>
            body
              .replace(
                "`~/.cursor/plugins/`",
                "`$CODEX_HOME/plugins/cache/` or the local pstack plugin root",
              )
              .replaceAll(".cursor-plugin/plugin.json", ".codex-plugin/plugin.json"),
        });
        return { bytes: Buffer.from(transformed), executable: entry.executable };
      }
      return entry;
    },
    adapterLine:
      "In Codex, read [the Codex adapter](../../docs/harness/codex.md) once per session before you follow this skill. " +
      "It maps the Cursor names in pstack skills to Codex.",
  },
];

const README = `# pstack harness trees

This folder is generated from \`pstack/skills\`, \`pstack/agents\`, \`pstack/${GUIDE}\`, \`pstack/docs/harness/\`, \`pstack/README.md\`, \`pstack/LICENSE\`, and \`pstack/plugin.json\`. Do not edit it by hand.

Cursor uses \`pstack/\` directly. Generated trees live under \`harness/pstack/\`:

- \`claude-code/\` — Claude Code plugin tree (leaves out \`pstack/automations\` and \`pstack/assets\`).
- \`antigravity/\` — Antigravity native plugin tree (includes \`assets/logo.png\`, adapted \`agents/\`, and \`.antigravity-plugin/plugin.json\`).
- \`devin/\` — Devin native plugin tree (includes \`assets/logo.png\`, adapted \`agents/\`, and \`.devin-plugin/plugin.json\`).
- \`pi/\` — Pi native package tree (leaves out \`pstack/automations\` and \`pstack/assets\`, includes adapted \`agents/\` and \`package.json\` with \`pi.skills\`).
- \`codex/\` — Codex native plugin tree (includes \`assets/logo.png\`, adapted \`agents/\`, \`.codex-plugin/plugin.json\`, and a local \`.agents/plugins/marketplace.json\`).

A relative link to a pstack file that a generated tree leaves out points at that file on GitHub \`main\` instead.

After editing those sources, run \`${COMMAND}\` from the repository root and commit the result.
`;

const TERMS = [
  { key: "`Task`", re: /`Task`|\bTask (tool|subagent|call)/ },
  { key: "`AskQuestion`", re: /AskQuestion/ },
  { key: "todolist", re: /\btodo ?list\b/i },
  { key: "generalPurpose", re: /generalPurpose/ },
  { key: "poteto-agent", re: /poteto-agent/ },
  { key: "comment-sicko", re: /comment-sicko/ },
  { key: "`readonly: true`", re: /readonly: (true|false)|readonly\/Ask/ },
  { key: "`environment: \"cloud\"`", re: /environment: "(cloud|local)"/ },
  { key: "cloud_base_branch", re: /cloud_base_branch/ },
  { key: "`run_in_background: true`", re: /run_in_background/ },
  { key: "`resume`", re: /`resume`/ },
  { key: "`file_attachments`", re: /file_attachments/ },
  { key: "claude-", re: /\bclaude-[a-z]+-\d/ },
  { key: "grok-", re: /\bgrok-\d/ },
  { key: "gpt-", re: /\bgpt-\d/ },
  { key: "inherit-parent", re: /inherit-parent/ },
  { key: "pstack-models.mdc", re: /pstack-models\.mdc/ },
  { key: ".cursor/skills/", re: /\.cursor\/skills/ },
  { key: "~/.cursor/plugins/", re: /\.cursor\/plugins|\.cursor-plugin/ },
  { key: ".cursor/rules/", re: /\.cursor\/rules|always-applied rule/ },
  { key: "agent-transcripts", re: /agent-transcripts|\.cursor\/projects/ },
  { key: "Cursor-only features", re: /Bugbot|Cursor [Aa]utomation|cursor\.(sh|com)\/automations|[Cc]loud [Aa]gent|built-in PR tool/ },
];
const ROUTE_KEY = "Run another pstack skill";
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function file(path) {
  return { bytes: readFileSync(path), executable: (statSync(path).mode & 0o111) !== 0 };
}

const skills = readdirSync(SKILLS).filter((name) => existsSync(join(SKILLS, name, "SKILL.md")));

function classify(skill) {
  const dir = join(SKILLS, skill);
  const others = skills.filter((name) => name !== skill).join("|");
  const route = new RegExp(`the \\*\\*(?<bold>${others})\\*\\* skill|\`/(?<command>${others})\``, "g");
  const linksToSkill = (line, name) => line.includes(`(../${name}/`);
  const namesBareSkill = (line) =>
    [...line.matchAll(route)].some(({ groups }) => !linksToSkill(line, groups.bold ?? groups.command));
  const usesCursorNames = new Set();
  for (const path of walk(dir).filter((path) => path.endsWith(".md"))) {
    const text = readFileSync(path, "utf8");
    for (const term of TERMS) if (term.re.test(text)) usesCursorNames.add(term.key);
    if (text.split("\n").some(namesBareSkill)) usesCursorNames.add(ROUTE_KEY);
  }
  const text = readFileSync(join(dir, "SKILL.md"), "utf8");
  const wrap = usesCursorNames.size > 0 && /^# /m.test(text);
  return { usesCursorNames, wrap };
}

const classes = new Map(skills.map((skill) => [skill, classify(skill)]));
const problems = [];
const users = new Map();
for (const [skill, { usesCursorNames, wrap }] of classes) {
  if (usesCursorNames.size > 0 && !wrap) problems.push(`skills/${skill}/SKILL.md uses Cursor names but has no H1`);
  for (const key of usesCursorNames) users.set(key, [...(users.get(key) ?? []), skill]);
  // Cursor runs a skill by its folder name and Claude Code lists it by its frontmatter `name`, so the two must match. The Agent Skills spec limits both to SKILL_NAME.
  const frontmatter = readFileSync(join(SKILLS, skill, "SKILL.md"), "utf8").match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const name = frontmatter.match(/^name:(.*)$/m)?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
  if (name !== skill) problems.push(`skills/${skill}/SKILL.md has name ${JSON.stringify(name ?? "")}, not its folder name ${skill}`);
  if (!SKILL_NAME.test(skill) || skill.length > 64) problems.push(`skills/${skill} is not lowercase words joined by hyphens, at most 64 characters`);
}

for (const target of TARGETS) {
  const adapterText = readFileSync(join(PSTACK, target.adapter), "utf8");
  for (const [key, using] of users) {
    if (!adapterText.includes(key)) {
      problems.push(`${target.name} adapter (${target.adapter}) has no row for ${key}, used by ${using.join(", ")}`);
    }
  }
}
for (const problem of problems) console.log(`FAIL ${problem}`);
if (problems.length > 0) process.exit(1);

// The pstack-relative path that a relative link in `from` points at, if that path exists.
function resolve(from, href) {
  const target = href.replace(/[#?].*/, "");
  if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) return undefined;
  const path = posix.join(posix.dirname(from), target).replace(/\/$/, "");
  return existsSync(join(PSTACK, path)) ? path : undefined;
}

function has(files, path) {
  return files.has(path) || [...files.keys()].some((key) => key.startsWith(`${path}/`));
}

function renderTarget(target) {
  const copies = [
    ...walk(SKILLS),
    ...walk(join(PSTACK, "agents")),
    ...walk(join(PSTACK, GUIDE)),
    ...(target.includeAssets ? walk(join(PSTACK, "assets")) : []),
    join(PSTACK, target.adapter),
    join(PSTACK, "README.md"),
  ];
  const files = new Map(
    copies.map((path) => {
      const rel = relative(PSTACK, path);
      const entry = file(path);
      return [rel, rel.startsWith("agents/") ? target.renderAgent(rel, entry) : entry];
    }),
  );
  for (const [skill, { wrap }] of classes) {
    const path = `skills/${skill}/SKILL.md`;
    const text = files.get(path).bytes.toString("utf8");
    if (wrap) files.get(path).bytes = Buffer.from(text.replace(/^(# .*)\n+/m, `$1\n\n${target.adapterLine}\n\n`));
  }
  files.set("LICENSE", file(join(PSTACK, "LICENSE")));
  const manifestBytes = target.renderManifest();
  for (const manifest of target.manifests) files.set(manifest, { bytes: manifestBytes, executable: false });
  for (const [path, bytes] of Object.entries(target.renderExtras?.() ?? {})) {
    files.set(path, { bytes, executable: false });
  }
  for (const [path, entry] of files) {
    if (!path.endsWith(".md")) continue;
    const text = entry.bytes.toString("utf8").replace(LINK, (link, href) => {
      const targetPath = resolve(path, href);
      if (!targetPath || targetPath.split("/")[0] === ".." || has(files, targetPath)) return link;
      const kind = statSync(join(PSTACK, targetPath)).isDirectory() ? "tree" : "blob";
      return `](${GITHUB}/${kind}/main/pstack/${targetPath}${href.slice(href.search(/[#?]|$/))})`;
    });
    entry.bytes = Buffer.from(text);
  }
  return files;
}

const rendered = new Map([["README.md", { bytes: Buffer.from(README), executable: false }]]);
const dangling = [];
for (const target of TARGETS) {
  const files = renderTarget(target);
  for (const [path, entry] of files) {
    rendered.set(`${target.tree}/${path}`, entry);
    if (!path.endsWith(".md")) continue;
    for (const [, href] of entry.bytes.toString("utf8").matchAll(LINK)) {
      const targetPath = resolve(path, href);
      if (targetPath && !has(files, targetPath)) {
        dangling.push(`harness/pstack/${target.tree}/${path} links to ${href}, which is not in the tree`);
      }
    }
  }
}
for (const link of dangling) console.log(`FAIL ${link}`);
if (dangling.length > 0) process.exit(1);

if (process.argv.includes("--check")) {
  const onDisk = new Map(existsSync(OUT) ? walk(OUT).map((path) => [relative(OUT, path), file(path)]) : []);
  const drifted = [...new Set([...rendered.keys(), ...onDisk.keys()])].sort().filter((path) => {
    const [want, have] = [rendered.get(path), onDisk.get(path)];
    return !want || !have || !want.bytes.equals(have.bytes) || want.executable !== have.executable;
  });
  for (const path of drifted.slice(0, 20)) console.log(`harness/pstack/${path}`);
  if (drifted.length > 0) {
    console.log(`harness/pstack is out of date. Run \`${COMMAND}\` and commit the result.`);
    process.exit(1);
  }
  console.log("harness/pstack is up to date.");
} else {
  rmSync(OUT, { recursive: true, force: true });
  for (const [path, { bytes, executable }] of rendered) {
    mkdirSync(dirname(join(OUT, path)), { recursive: true });
    writeFileSync(join(OUT, path), bytes);
    chmodSync(join(OUT, path), executable ? 0o755 : 0o644);
  }
  const wrapped = [...classes.values()].filter(({ wrap }) => wrap).length;
  console.log(`${skills.length} skills, ${wrapped} SKILL.md files with the adapter line across ${TARGETS.length} targets`);
}
