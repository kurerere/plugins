#!/usr/bin/env node

import { readFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import Ajv from "ajv";
import addFormats from "ajv-formats";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadJSON(path) {
  return JSON.parse(readFileSync(path, "utf-8"));
}

const marketplaceSchema = loadJSON(
  resolve(root, "schemas/marketplace.schema.json")
);
const pluginSchema = loadJSON(resolve(root, "schemas/plugin.schema.json"));

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);

const validateMarketplace = ajv.compile(marketplaceSchema);
const validatePlugin = ajv.compile(pluginSchema);

let errors = 0;

function fail(message) {
  console.error(`ERROR: ${message}`);
  errors++;
}

// 1. Validate marketplace.json
const marketplacePath = resolve(root, ".cursor-plugin/marketplace.json");

if (!existsSync(marketplacePath)) {
  fail(".cursor-plugin/marketplace.json not found");
  process.exit(1);
}

const marketplace = loadJSON(marketplacePath);

if (!validateMarketplace(marketplace)) {
  fail("marketplace.json schema validation failed:");
  for (const err of validateMarketplace.errors) {
    console.error(`  ${err.instancePath || "/"}: ${err.message}`);
  }
}

// 2. Validate each plugin
for (const entry of marketplace.plugins ?? []) {
  const pluginDir = resolve(root, entry.source);
  const pluginJsonPath = resolve(pluginDir, ".cursor-plugin/plugin.json");

  // Check source directory exists
  if (!existsSync(pluginDir)) {
    fail(
      `Plugin "${entry.name}": source directory "${entry.source}" does not exist`
    );
    continue;
  }

  // Check plugin.json exists
  if (!existsSync(pluginJsonPath)) {
    fail(
      `Plugin "${entry.name}": missing .cursor-plugin/plugin.json in "${entry.source}"`
    );
    continue;
  }

  const pluginJson = loadJSON(pluginJsonPath);

  if (!validatePlugin(pluginJson)) {
    fail(
      `Plugin "${entry.name}": plugin.json schema validation failed (${entry.source}/.cursor-plugin/plugin.json):`
    );
    for (const err of validatePlugin.errors) {
      const detail =
        err.keyword === "additionalProperties"
          ? `${err.message}: "${err.params.additionalProperty}"`
          : err.message;
      console.error(`  ${err.instancePath || "/"}: ${detail}`);
    }
  }

  // Check that marketplace name matches plugin name
  if (pluginJson.name && pluginJson.name !== entry.name) {
    fail(
      `Plugin "${entry.name}": marketplace name does not match plugin.json name "${pluginJson.name}"`
    );
  }
}

const claudeMarketplacePath = resolve(root, ".claude-plugin/marketplace.json");
const claudeMarketplace = existsSync(claudeMarketplacePath)
  ? loadJSON(claudeMarketplacePath)
  : { plugins: [] };

for (const entry of claudeMarketplace.plugins ?? []) {
  const pluginDir = resolve(root, entry.source);
  const pluginJsonPath = resolve(pluginDir, ".claude-plugin/plugin.json");

  if (!existsSync(pluginJsonPath)) {
    fail(
      `Plugin "${entry.name}": missing .claude-plugin/plugin.json in "${entry.source}"`
    );
    continue;
  }

  const pluginJson = loadJSON(pluginJsonPath);
  if (pluginJson.name && pluginJson.name !== entry.name) {
    fail(
      `Plugin "${entry.name}": Claude marketplace name does not match .claude-plugin/plugin.json name "${pluginJson.name}"`
    );
  }
}

const manifestPaths = [
  ".cursor-plugin/plugin.json",
  ".claude-plugin/plugin.json",
  ".antigravity-plugin/plugin.json",
  ".devin-plugin/plugin.json",
  ".codex-plugin/plugin.json",
  "plugin.json",
  "package.json",
];
const sources = new Map();
for (const entry of [
  ...(marketplace.plugins ?? []),
  ...(claudeMarketplace.plugins ?? []),
  { name: "pstack (antigravity)", source: "./harness/pstack/antigravity" },
  { name: "pstack (devin)", source: "./harness/pstack/devin" },
  { name: "pstack (pi)", source: "./harness/pstack/pi" },
  { name: "pstack (codex)", source: "./harness/pstack/codex" },
]) {
  sources.set(resolve(root, entry.source), entry.name);
}

const piPackagePath = resolve(root, "harness/pstack/pi/package.json");
const pstackSourcePluginPath = resolve(root, "pstack/plugin.json");
if (!existsSync(piPackagePath)) {
  fail('Plugin "pstack (pi)": missing harness/pstack/pi/package.json');
} else {
  const piPackage = loadJSON(piPackagePath);
  const pstackSource = loadJSON(pstackSourcePluginPath);
  if (!Array.isArray(piPackage.pi?.skills) || piPackage.pi.skills.length === 0) {
    fail('Plugin "pstack (pi)": harness/pstack/pi/package.json must declare non-empty pi.skills');
  }
  if (piPackage.version !== pstackSource.version) {
    fail(
      `Plugin "pstack (pi)": package.json version "${piPackage.version}" does not match pstack/plugin.json version "${pstackSource.version}"`
    );
  }
}

const codexPackagePath = resolve(root, "harness/pstack/codex/.codex-plugin/plugin.json");
if (!existsSync(codexPackagePath)) {
  fail('Plugin "pstack (codex)": missing harness/pstack/codex/.codex-plugin/plugin.json');
} else {
  const codexPackage = loadJSON(codexPackagePath);
  const pstackSource = loadJSON(pstackSourcePluginPath);
  if (typeof codexPackage.skills !== "string" || codexPackage.skills.length === 0) {
    fail('Plugin "pstack (codex)": .codex-plugin/plugin.json must declare non-empty skills');
  }
  if (codexPackage.version !== pstackSource.version) {
    fail(
      `Plugin "pstack (codex)": version "${codexPackage.version}" does not match pstack/plugin.json version "${pstackSource.version}"`
    );
  }
}

for (const [pluginDir, name] of sources) {
  const versions = manifestPaths
    .map((path) => resolve(pluginDir, path))
    .filter((path) => existsSync(path))
    .map((path) => ({ path, version: loadJSON(path).version }))
    .filter(({ version }) => version !== undefined);

  if (new Set(versions.map(({ version }) => version)).size > 1) {
    fail(`Plugin "${name}": manifest versions differ:`);
    for (const { path, version } of versions) {
      console.error(`  ${path.slice(root.length + 1)}: ${version}`);
    }
  }
}

// 3. Report results
if (errors > 0) {
  console.error(`\nValidation failed with ${errors} error(s).`);
  process.exit(1);
} else {
  console.log("All plugins validated successfully.");
  process.exit(0);
}
