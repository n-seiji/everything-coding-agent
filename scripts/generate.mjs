#!/usr/bin/env node
// Generates per-tool trees from src/. Humans edit src/ only.
//   node scripts/generate.mjs           write plugins/ and skills/
//   node scripts/generate.mjs --check   fail if the committed output is stale
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
const PSTACK = join(SRC, "pstack");
const ECA = join(SRC, "eca");
const MANAGED = ["plugins", "skills"]; // output roots owned by this script
const UPSTREAM = "https://github.com/cursor/plugins";
const UPSTREAM_SHA = "aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb";
const LINK = /\]\(([^)\s]+)\)/g;

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).sort().flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}
const entry = (path) => ({ bytes: readFileSync(path), exec: (statSync(path).mode & 0o111) !== 0 });
const text = (s) => ({ bytes: Buffer.from(s), exec: false });
const skillNames = (dir) => readdirSync(join(dir, "skills")).filter((n) => existsSync(join(dir, "skills", n, "SKILL.md"))).sort();

const pstackSkills = skillNames(PSTACK);
const ecaSkills = skillNames(ECA);
for (const n of ecaSkills) if (pstackSkills.includes(n)) throw new Error(`skill name collision: ${n}`);

// A tool's vocab: regex rules, the pstack skills it does not ship (with the reason), and a short note appended to poteto-mode.
function loadVocab(tool) {
  const v = readJson(join(SRC, "vocab", `${tool}.json`));
  const exclude = new Set(Object.keys(v.excludeSkills ?? {}));
  const names = pstackSkills.filter((n) => !exclude.has(n)).sort((a, b) => b.length - a.length).join("|");
  const notesPath = join(SRC, "vocab", `${tool}.notes.md`);
  return {
    exclude,
    notes: existsSync(notesPath) ? readFileSync(notesPath, "utf8") : "",
    rules: v.rules.map((r) => ({ re: new RegExp(r.pattern.replaceAll("{{skills}}", names), r.flags), replace: r.replace })),
  };
}
const applyVocab = (vocab, s) => vocab.rules.reduce((acc, r) => acc.replace(r.re, r.replace), s);
const skillOf = (rel) => rel.match(/^skills\/([^/]+)\//)?.[1];

// A relative link that leaves the emitted tree points at the pinned upstream file instead.
function rewriteLinks(s, upstreamRel, emitted) {
  return s.replace(LINK, (link, href) => {
    const target = href.replace(/[#?].*/, "");
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) return link;
    const path = posix.join(posix.dirname(upstreamRel), target).replace(/\/$/, "");
    if (path.startsWith("..") || emitted.has(path) || [...emitted].some((p) => p.startsWith(`${path}/`))) return link;
    const abs = join(PSTACK, path);
    if (!existsSync(abs)) return link;
    const kind = statSync(abs).isDirectory() ? "tree" : "blob";
    return `](${UPSTREAM}/${kind}/${UPSTREAM_SHA}/pstack/${path}${href.slice(href.search(/[#?]|$/))})`;
  });
}

// Files of one source plugin dir (pstack/ or eca/) selected by `parts`, keyed by path relative to that dir.
function collect(base, parts, exclude = new Set()) {
  const out = new Map();
  for (const part of parts) {
    const abs = join(base, part);
    if (!existsSync(abs)) continue;
    for (const f of statSync(abs).isFile() ? [abs] : walk(abs)) {
      const rel = relative(base, f).split("\\").join("/");
      if (!exclude.has(skillOf(rel))) out.set(rel, f);
    }
  }
  return out;
}

function transform(files, vocab, { rewrite, emitted }) {
  const out = new Map();
  for (const [rel, abs] of files) {
    if (vocab?.exclude.has(skillOf(rel))) continue;
    const e = entry(abs);
    if (vocab && rel.endsWith(".md")) {
      let s = applyVocab(vocab, e.bytes.toString("utf8"));
      if (rewrite) s = rewriteLinks(s, rel, emitted);
      if (rel === "skills/poteto-mode/SKILL.md") s = `${s.trimEnd()}\n${vocab.notes}`;
      e.bytes = Buffer.from(s);
    }
    out.set(rel, e);
  }
  return out;
}

const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const json = (o) => text(`${JSON.stringify(o, null, 2)}\n`);

// pstack identity (name, version, author, ...) comes from the vendored Cursor manifest so a vendor bump flows through.
const VENDORED = join(PSTACK, ".cursor-plugin/plugin.json");
const IDENTITY = ["name", "version", "description", "author", "homepage", "repository", "license", "keywords"];

function manifest(tool, name) {
  if (tool === "cursor" && name === "pstack") return entry(VENDORED);
  const own = join(SRC, "manifests", tool, `${name}.json`);
  const extra = existsSync(own) ? readJson(own) : {};
  if (name === "eca") return json(extra);
  const v = readJson(VENDORED);
  const m = { ...Object.fromEntries(IDENTITY.map((k) => [k, v[k]])), ...extra };
  if (m.interface) m.interface = { ...m.interface, developerName: v.author.name };
  return json(m);
}

function render() {
  const out = new Map();
  const put = (prefix, files) => { for (const [rel, e] of files) out.set(prefix ? `${prefix}/${rel}` : rel, e); };
  const lic = { pstack: entry(join(PSTACK, "LICENSE")), eca: entry(join(ROOT, "LICENSE")) };

  const plugins = {
    pstack: { extra: { claude: ["README.md", "docs/guide"], cursor: ["README.md", "docs", "assets", "automations"] } },
    eca: { extra: { claude: [], cursor: [] } },
  };
  const srcOf = (name) => (name === "pstack" ? PSTACK : ECA);

  for (const [name, def] of Object.entries(plugins)) {
    const base = srcOf(name);

    // Cursor: source text unchanged.
    {
      const files = collect(base, ["skills", "agents", ...def.extra.cursor]);
      const t = transform(files, null, {});
      t.set("LICENSE", lic[name]);
      t.set(".cursor-plugin/plugin.json", manifest("cursor", name));
      put(`plugins/cursor/${name}`, t);
    }
    // Claude Code: vocab applied; agents shipped; links resolved against the emitted tree.
    {
      const vocab = loadVocab("claude");
      const files = collect(base, ["skills", "agents", ...def.extra.claude], vocab.exclude);
      const emitted = new Set([...files.keys(), "LICENSE", ".claude-plugin/plugin.json"]);
      const t = transform(files, vocab, { rewrite: name === "pstack", emitted });
      t.set("LICENSE", lic[name]);
      t.set(".claude-plugin/plugin.json", manifest("claude", name));
      put(`plugins/claude/${name}`, t);
    }
    // Codex: skills only (agents are not generated yet).
    {
      const vocab = loadVocab("codex");
      const files = collect(base, ["skills"], vocab.exclude);
      const emitted = new Set([...files.keys(), "LICENSE", ".codex-plugin/plugin.json"]);
      const t = transform(files, vocab, { rewrite: name === "pstack", emitted });
      t.set("LICENSE", lic[name]);
      t.set(".codex-plugin/plugin.json", manifest("codex", name));
      put(`plugins/codex/${name}`, t);
    }
  }

  // OpenCode via `npx skills`: one flat skills/<name>/ for both sources.
  {
    const vocab = loadVocab("opencode");
    const pFiles = collect(PSTACK, ["skills"], vocab.exclude);
    const eFiles = collect(ECA, ["skills"]);
    const emitted = new Set([...pFiles.keys(), ...eFiles.keys()]);
    put("", transform(pFiles, vocab, { rewrite: true, emitted }));
    put("", transform(eFiles, vocab, { rewrite: false, emitted }));
  }

  return new Map([...out].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

function onDisk() {
  const m = new Map();
  for (const root of MANAGED) for (const f of walk(join(ROOT, root))) m.set(relative(ROOT, f).split("\\").join("/"), entry(f));
  return m;
}

const rendered = render();
if (process.argv.includes("--check")) {
  const have = onDisk();
  const stale = [...new Set([...rendered.keys(), ...have.keys()])].sort().filter((p) => {
    const [w, h] = [rendered.get(p), have.get(p)];
    return !w || !h || !w.bytes.equals(h.bytes) || w.exec !== h.exec;
  });
  if (stale.length > 0) {
    for (const p of stale.slice(0, 50)) console.log(`stale: ${p}`);
    if (stale.length > 50) console.log(`... and ${stale.length - 50} more`);
    console.log("Generated output is out of date. Run `node scripts/generate.mjs` and commit the result.");
    process.exit(1);
  }
  console.log(`Generated output is up to date (${rendered.size} files).`);
} else {
  for (const root of MANAGED) rmSync(join(ROOT, root), { recursive: true, force: true });
  for (const [p, { bytes, exec }] of rendered) {
    const dest = join(ROOT, p);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, bytes);
    chmodSync(dest, exec ? 0o755 : 0o644);
  }
  console.log(`Wrote ${rendered.size} files under ${MANAGED.join(", ")}.`);
}
