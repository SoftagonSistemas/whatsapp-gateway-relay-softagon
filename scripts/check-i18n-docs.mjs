#!/usr/bin/env node
/**
 * Automated validation for Softagon Relay i18n catalogs, version consistency,
 * PII hygiene, and localized documentation screenshots.
 * Executed automatically by `.githooks/pre-push`.
 */
import fs from 'node:fs';
import path from 'node:path';

const LOCALES = ['pt-BR', 'en', 'es', 'fr', 'id', 'bew', 'su', 'jv', 'bbc', 'ms'];
const PII_DENYLIST = ['HermesPessoal', '558791508478', '87 99200-5656'];

let errors = 0;
function fail(msg) {
  console.error(`[check-i18n-docs] FAIL: ${msg}`);
  errors++;
}

function shapeKeys(obj, prefix = '') {
  if (Array.isArray(obj)) {
    return obj.flatMap((item, i) => shapeKeys(item, `${prefix}[${i}]`));
  }
  if (obj && typeof obj === 'object') {
    return Object.keys(obj)
      .sort()
      .flatMap((k) => shapeKeys(obj[k], prefix ? `${prefix}.${k}` : k));
  }
  return [prefix];
}

// 1. Version parity across Cargo.toml, console/package.json, openapi/openapi.yaml, and Dockerfile
const cargoToml = fs.readFileSync('Cargo.toml', 'utf8');
const cargoVersion = cargoToml.match(/^version\s*=\s*"([^"]+)"/m)?.[1];
const pkgVersion = JSON.parse(fs.readFileSync('console/package.json', 'utf8')).version;
const openapiVersion = fs
  .readFileSync('openapi/openapi.yaml', 'utf8')
  .match(/^\s*version:\s*([^\s#]+)/m)?.[1];
const dockerfileVersion = fs
  .readFileSync('Dockerfile', 'utf8')
  .match(/^ARG\s+VERSION=([^\s]+)/m)?.[1];
if (
  !cargoVersion ||
  cargoVersion !== pkgVersion ||
  cargoVersion !== openapiVersion ||
  cargoVersion !== dockerfileVersion
) {
  fail(
    `Version mismatch: Cargo.toml=${cargoVersion}, console/package.json=${pkgVersion}, openapi.yaml=${openapiVersion}, Dockerfile=${dockerfileVersion}`,
  );
}

// 2. i18n JSON key parity, placeholders, Intl.NumberFormat, and PII checks
const base = JSON.parse(fs.readFileSync('console/src/i18n/en.json', 'utf8'));
const baseKeys = shapeKeys(base);

for (const code of LOCALES) {
  const file = `console/src/i18n/${code}.json`;
  if (!fs.existsSync(file)) {
    fail(`Missing locale file ${file}`);
    continue;
  }
  const raw = fs.readFileSync(file, 'utf8');
  for (const forbidden of PII_DENYLIST) {
    if (raw.includes(forbidden)) {
      fail(`${file} contains disallowed PII/personal sample string "${forbidden}"`);
    }
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    fail(`${file} is not valid JSON: ${err.message}`);
    continue;
  }

  const keys = shapeKeys(data);
  const missing = baseKeys.filter((k) => !keys.includes(k));
  const extra = keys.filter((k) => !baseKeys.includes(k));
  if (missing.length || extra.length) {
    fail(`${file} key mismatch: missing=[${missing.join(', ')}] extra=[${extra.join(', ')}]`);
  }

  if (!/\b3\b/.test(data.common?.health ?? '')) {
    fail(`${file}: common.health must contain standalone "3" for dynamic session count replacement`);
  }
  if (!(data.home?.eyebrow ?? '').includes('{version}')) {
    fail(`${file}: home.eyebrow must include "{version}" interpolation placeholder`);
  }
  if (
    !(data.apiReference?.yourUrl ?? '').includes("{'{'}") ||
    !(data.apiReference?.yourUrl ?? '').includes("{'}'}")
  ) {
    fail(`${file}: apiReference.yourUrl must escape braces for vue-i18n v11`);
  }

  try {
    const formatted = new Intl.NumberFormat(code).format(3);
    if (!formatted) fail(`${file}: Intl.NumberFormat("${code}") returned empty string`);
  } catch (err) {
    fail(`${file}: Intl.NumberFormat("${code}") threw: ${err.message}`);
  }
}

// 3. Documentation & localized screenshot verification
if (!fs.existsSync('docs/images/demo.gif')) {
  fail('Missing docs/images/demo.gif');
}

for (const code of LOCALES) {
  const docPath = `docs/${code}/README.md`;
  if (!fs.existsSync(docPath)) {
    fail(`Missing documentation guide ${docPath}`);
    continue;
  }
  const doc = fs.readFileSync(docPath, 'utf8');
  const imgs = [...doc.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1]);
  if (imgs.length < 7) {
    fail(`${docPath} expected at least 7 screenshots, found ${imgs.length}`);
  }
  for (const img of imgs) {
    if (!img.startsWith(`../images/${code}/`)) {
      fail(`${docPath} image "${img}" does not point to localized "../images/${code}/"`);
    }
    const resolved = path.resolve(path.dirname(docPath), img);
    if (!fs.existsSync(resolved)) {
      fail(`${docPath} broken image link: ${img}`);
    }
  }
}

// 4. Source-of-truth parity: MCP tool count & webhook event types across Console, OpenAPI, e2e, and docs
const mcpServerRs = fs.readFileSync('src/mcp/server.rs', 'utf8');
const mcpToolNames = [...mcpServerRs.matchAll(/#\[tool\([\s\S]*?\)\]\s*async fn\s+([a-z0-9_]+)/g)].map(
  (m) => m[1],
);
const mcpCount = mcpToolNames.length;
if (mcpCount === 0) {
  fail('Could not extract #[tool(...)] definitions from src/mcp/server.rs');
} else {
  const mcpView = fs.readFileSync('console/src/views/McpReferenceView.vue', 'utf8');
  for (const toolName of mcpToolNames) {
    if (!mcpView.includes(`name: '${toolName}'`)) {
      fail(`console/src/views/McpReferenceView.vue is missing MCP tool "${toolName}"`);
    }
  }
  const apiView = fs.readFileSync('console/src/views/ApiReferenceView.vue', 'utf8');
  if (!apiView.includes(`MCP (${mcpCount})`)) {
    fail(`console/src/views/ApiReferenceView.vue must display "MCP (${mcpCount})"`);
  }
  for (const code of LOCALES) {
    const data = JSON.parse(fs.readFileSync(`console/src/i18n/${code}.json`, 'utf8'));
    const countRe = new RegExp(`\\b${mcpCount}\\b`);
    for (const [label, val] of [
      ['home.mcpSub', data.home?.mcpSub],
      ['session.mcpSub', data.session?.mcpSub],
      ['mcpReference.subtitle', data.mcpReference?.subtitle],
      ['mcpReference.badge', data.mcpReference?.badge],
    ]) {
      if (!countRe.test(String(val ?? ''))) {
        fail(`console/src/i18n/${code}.json: ${label} must reflect ${mcpCount} MCP tools`);
      }
    }
  }
  for (const docFile of [
    'README.md',
    'llms.txt',
    'docs/native-and-sandboxes.md',
    'docs/dockerhub.md',
    ...LOCALES.map((c) => `docs/${c}/README.md`),
  ]) {
    const content = fs.readFileSync(docFile, 'utf8');
    if (!new RegExp(`\\b${mcpCount}\\b`).test(content)) {
      fail(`${docFile} does not mention the current ${mcpCount} MCP tool count`);
    }
  }
  const e2ePy = fs.readFileSync('scripts/e2e-live.py', 'utf8');
  if (!e2ePy.includes(`len(tools) == ${mcpCount}`)) {
    fail(`scripts/e2e-live.py must assert "len(tools) == ${mcpCount}"`);
  }
}

const eventsModRs = fs.readFileSync('src/core/events/mod.rs', 'utf8');
const allEventsBlock = eventsModRs.match(/ALL_EVENT_TYPES:\s*&\[&str\]\s*=\s*&\[([\s\S]*?)\];/)?.[1] ?? '';
const eventTypes = [...allEventsBlock.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
if (eventTypes.length === 0) {
  fail('Could not extract ALL_EVENT_TYPES from src/core/events/mod.rs');
} else {
  const eventsView = fs.readFileSync('console/src/views/EventsView.vue', 'utf8');
  const openapiYaml = fs.readFileSync('openapi/openapi.yaml', 'utf8');
  for (const ev of eventTypes) {
    if (!eventsView.includes(`'${ev}'`)) {
      fail(`console/src/views/EventsView.vue is missing webhook event "${ev}"`);
    }
    if (!openapiYaml.includes(`- ${ev}`)) {
      fail(`openapi/openapi.yaml is missing webhook event "${ev}"`);
    }
    const i18nKey = ev.replace(/\./g, '_');
    for (const code of LOCALES) {
      const data = JSON.parse(fs.readFileSync(`console/src/i18n/${code}.json`, 'utf8'));
      if (!data.events?.evDesc?.[i18nKey]) {
        fail(`console/src/i18n/${code}.json is missing events.evDesc.${i18nKey}`);
      }
      const doc = fs.readFileSync(`docs/${code}/README.md`, 'utf8');
      if (!doc.includes(`\`${ev}\``)) {
        fail(`docs/${code}/README.md is missing webhook event \`${ev}\``);
      }
    }
  }
}

// 5. Bidirectional Axum <-> OpenAPI /v1 route & HTTP method contract parity
const apiModRs = fs.readFileSync('src/api/mod.rs', 'utf8');
const openapiFull = fs.readFileSync('openapi/openapi.yaml', 'utf8');
const axumOps = new Set();
const routeRe = /\.route\(\s*"(\/v1\/[^"]+)"\s*,([\s\S]*?)\)\s*(?=\.route\(|\.layer\(|;)/g;
for (const m of apiModRs.matchAll(routeRe)) {
  for (const hm of m[2].matchAll(/\b(get|post|put|patch|delete)\s*\(/g)) {
    axumOps.add(`${hm[1].toUpperCase()} ${m[1]}`);
  }
}
const openapiPathsBlock = openapiFull.match(/^paths:\n([\s\S]*?)(?=^\S)/m)?.[1] ?? '';
const openapiOps = new Set();
let curPath = null;
for (const line of openapiPathsBlock.split('\n')) {
  const pm = line.match(/^  (\/v1\/[^:]+):/);
  if (pm) {
    curPath = pm[1];
    continue;
  }
  if (/^  \//.test(line)) {
    curPath = null;
    continue;
  }
  const mm = curPath && line.match(/^    (get|post|put|patch|delete):/);
  if (mm) {
    openapiOps.add(`${mm[1].toUpperCase()} ${curPath}`);
  }
}
if (axumOps.size === 0) {
  fail('Could not extract /v1 routes from src/api/mod.rs');
} else {
  for (const op of axumOps) {
    if (!openapiOps.has(op)) {
      fail(`openapi/openapi.yaml is missing Axum route: ${op}`);
    }
  }
  for (const op of openapiOps) {
    if (!axumOps.has(op)) {
      fail(`openapi/openapi.yaml documents nonexistent Axum route: ${op}`);
    }
  }
}

if (errors > 0) {
  console.error(`[check-i18n-docs] Failed with ${errors} error(s).`);
  process.exit(1);
}

console.log(
  `[check-i18n-docs] OK: v${cargoVersion}, ${LOCALES.length} locales (${baseKeys.length} leaf keys), ${axumOps.size} /v1 ops, ${mcpCount} MCP tools, ${eventTypes.length} webhook events, 0 PII hits, ${LOCALES.length * 7} localized screenshots + demo.gif verified.`,
);
