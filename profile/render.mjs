// Generates the profile README cards (SVG, dark + light) and README.md.
// Pure Node, no dependencies. Edit profile/config.json, then run:
//   node profile/render.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const config = JSON.parse(readFileSync(join(here, "config.json"), "utf8"));
const data = existsSync(join(here, "data.json"))
  ? JSON.parse(readFileSync(join(here, "data.json"), "utf8"))
  : null;

const THEMES = {
  dark: {
    bg: "#111111", panel: "#161616", text: "#F1F0ED", muted: "#BCB9B1",
    faint: "#8C8A83", line: "#2A2A2A", green: "#00CC00", cream: "#D9D7CC",
    chip: "#1C1C1C", bar: "#2A2A2A",
  },
  light: {
    bg: "#F4F2EC", panel: "#FBFAF6", text: "#141414", muted: "#55534D",
    faint: "#8C8A83", line: "#DDDAD0", green: "#00A300", cream: "#111111",
    chip: "#ECE9E0", bar: "#DDDAD0",
  },
};

const SANS = "-apple-system, 'Segoe UI', Inter, Helvetica, Arial, sans-serif";
const MONO = "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const W = 880;

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function wrap(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    if ((line + " " + word).trim().length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = (line + " " + word).trim();
    }
  }
  if (line) lines.push(line);
  return lines;
}

function svg(width, height, body, t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
<rect width="${width}" height="${height}" fill="${t.bg}"/>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" fill="none" stroke="${t.line}"/>
${body}
</svg>
`;
}

const label = (x, y, text, t, size = 13) =>
  `<circle cx="${x + 4}" cy="${y - 4}" r="4" fill="${t.green}"/>
<text x="${x + 18}" y="${y}" font-family="${MONO}" font-size="${size}" letter-spacing="3" fill="${t.muted}">${esc(text)}</text>`;

const asterisk = (cx, cy, r, t) => {
  let spokes = "";
  for (const deg of [90, 30, 150, 210, 270, 330]) {
    const a = (deg * Math.PI) / 180;
    spokes += `<line x1="${cx}" y1="${cy}" x2="${(cx + (r - 9) * Math.cos(a)).toFixed(1)}" y2="${(cy + (r - 9) * Math.sin(a)).toFixed(1)}" stroke="${t.bg}" stroke-width="5" stroke-linecap="round"/>`;
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${t.text}"/>${spokes}`;
};

function header(t) {
  const orbit = `<ellipse cx="730" cy="118" rx="190" ry="58" fill="none" stroke="${t.muted}" stroke-opacity="0.45" transform="rotate(-16 730 118)"/>`;
  const sparkles = [[640, 52], [812, 176], [700, 196]]
    .map(([x, y]) => `<path d="M${x - 6} ${y}H${x + 6}M${x} ${y - 6}V${y + 6}" stroke="${t.muted}" stroke-width="1.6"/>`)
    .join("");
  return svg(W, 248, `
${orbit}${sparkles}${asterisk(800, 56, 26, t)}
${label(48, 58, config.role, t)}
<text x="46" y="138" font-family="${SANS}" font-size="72" font-weight="800" letter-spacing="-2"><tspan fill="${t.text}">${esc(config.firstName)} </tspan><tspan fill="${t.muted}">${esc(config.lastName)}</tspan></text>
<rect x="578" y="122" width="15" height="15" fill="${t.green}"/>
<text x="48" y="182" font-family="${SANS}" font-size="25" fill="${t.text}">${esc(config.tagline)}</text>
<text x="48" y="220" font-family="${MONO}" font-size="13" letter-spacing="3" fill="${t.faint}">● ${esc(config.location)}   ·   ${esc(config.availability)}</text>
<rect x="0" y="240" width="${W}" height="8" fill="${t.cream}"/>`, t);
}

function about(t) {
  let y = 92;
  let rows = "";
  for (const e of config.about) {
    const lines = wrap(e.text, 78);
    rows += `<circle cx="66" cy="${y - 5}" r="5" fill="${t.green}"/>
<text x="88" y="${y}" font-family="${MONO}" font-size="14" fill="${t.green}">${esc(e.hash)}</text>
<text x="188" y="${y}" font-family="${MONO}" font-size="13" letter-spacing="1" fill="${t.faint}">${esc(e.date)}</text>`;
    lines.forEach((ln, i) => {
      rows += `<text x="88" y="${y + 26 + i * 23}" font-family="${SANS}" font-size="17" fill="${t.text}">${esc(ln)}</text>`;
    });
    y += 34 + lines.length * 23 + 22;
  }
  const h = y - 6;
  return svg(W, h, `
${label(48, 48, "ABOUT — GIT LOG", t)}
<line x1="66" y1="86" x2="66" y2="${h - 42}" stroke="${t.line}" stroke-width="2"/>
${rows}`, t);
}

function stack(t) {
  const chips = [];
  let x = 48, y = 84;
  for (const item of config.stack) {
    const w = item.length * 10.5 + 34;
    if (x + w > W - 48) { x = 48; y += 52; }
    chips.push(`<rect x="${x}" y="${y}" width="${w}" height="38" fill="${t.chip}" stroke="${t.line}"/>
<circle cx="${x + 17}" cy="${y + 19}" r="3.5" fill="${t.green}"/>
<text x="${x + 29}" y="${y + 25}" font-family="${MONO}" font-size="15" fill="${t.text}">${esc(item)}</text>`);
    x += w + 12;
  }
  return svg(W, y + 72, `
${label(48, 48, "STACK", t)}
${chips.join("\n")}`, t);
}

function stats(t) {
  const w = 432, h = 208;
  if (!data) return svg(w, h, label(32, 48, "GITHUB", t), t);
  const cells = [
    [data.repositories, "REPOSITORIES"],
    [data.stars, "STARS EARNED"],
    [data.followers, "FOLLOWERS"],
    [data.following, "FOLLOWING"],
  ];
  let body = label(32, 48, "GITHUB", t);
  cells.forEach(([num, name], i) => {
    const cx = 32 + (i % 2) * 196;
    const cy = 96 + Math.floor(i / 2) * 72;
    body += `<text x="${cx}" y="${cy}" font-family="${SANS}" font-size="38" font-weight="800" fill="${t.text}">${num}</text>
<text x="${cx}" y="${cy + 24}" font-family="${MONO}" font-size="11" letter-spacing="2" fill="${t.faint}">${name}</text>`;
  });
  return svg(w, h, body, t);
}

function languages(t) {
  const w = 432, h = 208;
  if (!data) return svg(w, h, label(32, 48, "LANGUAGES", t), t);
  let y = 88;
  let body = label(32, 48, "LANGUAGES BY REPO", t);
  for (const lang of data.languages) {
    const pct = Math.round((lang.repos / data.classifiedRepos) * 100);
    const bw = Math.max(14, (lang.repos / data.languages[0].repos) * 210);
    body += `<text x="32" y="${y}" font-family="${MONO}" font-size="14" fill="${t.text}">${esc(lang.name)}</text>
<rect x="150" y="${y - 12}" width="210" height="10" fill="${t.bar}"/>
<rect x="150" y="${y - 12}" width="${bw.toFixed(0)}" height="10" fill="${t.green}"/>
<text x="372" y="${y}" font-family="${MONO}" font-size="13" fill="${t.muted}">${pct}%</text>`;
    y += 27;
  }
  return svg(w, h, body, t);
}

function projectsHeading(t) {
  return svg(W, 108, `
${label(48, 46, "SELECTED WORK", t)}
<text x="46" y="92" font-family="${SANS}" font-size="42" font-weight="800" letter-spacing="-1" fill="${t.text}">Projects</text>
<rect x="238" y="80" width="11" height="11" fill="${t.green}"/>`, t);
}

function project(p, t) {
  const w = 432, h = 218;
  const lines = wrap(p.description, 46).slice(0, 3);
  let body = `
${label(28, 42, p.label, t, 11)}
<text x="26" y="92" font-family="${SANS}" font-size="36" font-weight="800" letter-spacing="-1" fill="${t.text}">${esc(p.name)}</text>
<text x="${w - 40}" y="50" font-family="${SANS}" font-size="22" fill="${t.muted}">↗</text>`;
  lines.forEach((ln, i) => {
    body += `<text x="28" y="${122 + i * 22}" font-family="${SANS}" font-size="15.5" fill="${t.muted}">${esc(ln)}</text>`;
  });
  body += `<line x1="28" y1="${h - 34}" x2="${w - 28}" y2="${h - 34}" stroke="${t.line}"/>
<text x="28" y="${h - 12}" font-family="${MONO}" font-size="12" letter-spacing="1" fill="${t.faint}">${esc(p.tech.toUpperCase())}</text>`;
  return svg(w, h, body, t);
}

function linkCard(l, t) {
  const w = 432, h = 92;
  return svg(w, h, `
${label(28, 40, l.label, t, 11)}
<text x="28" y="72" font-family="${SANS}" font-size="19" font-weight="700" fill="${t.text}">${esc(l.value)}</text>
<text x="${w - 40}" y="44" font-family="${SANS}" font-size="20" fill="${t.muted}">↗</text>`, t);
}

function footer(t) {
  return svg(W, 116, `
<rect x="0" y="0" width="${W}" height="8" fill="${t.cream}"/>
<text x="${W / 2}" y="62" text-anchor="middle" font-family="${SANS}" font-size="24" font-weight="700" fill="${t.text}">${esc(config.footer)}</text>
<text x="${W / 2}" y="92" text-anchor="middle" font-family="${MONO}" font-size="12" letter-spacing="3" fill="${t.faint}">${esc(config.name.toUpperCase())} · ${esc(config.location)} · ${esc(config.availability)}</text>`, t);
}

const cards = {
  header,
  about,
  stack,
  stats,
  languages,
  "projects-heading": projectsHeading,
  footer,
};
for (const p of config.projects) cards[`project-${p.slug}`] = (t) => project(p, t);
for (const l of config.links) cards[`link-${l.slug}`] = (t) => linkCard(l, t);

mkdirSync(join(here, "cards"), { recursive: true });
for (const [name, fn] of Object.entries(cards)) {
  for (const [themeName, t] of Object.entries(THEMES)) {
    writeFileSync(join(here, "cards", `${name}-${themeName}.svg`), fn(t));
  }
}

const pic = (name, alt, width = "100%") => `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg" />
  <img alt="${esc(alt)}" src="./profile/cards/${name}-dark.svg" width="${width}" />
</picture>`;

const half = (name, alt) => pic(name, alt, "49%");

const projectRows = [];
for (let i = 0; i < config.projects.length; i += 2) {
  const pair = config.projects.slice(i, i + 2)
    .map((p) => `<a href="${p.repo}">${half(`project-${p.slug}`, `${p.name} — ${p.label}`)}</a>`)
    .join("\n");
  projectRows.push(pair);
}
const liveLine = config.projects
  .filter((p) => p.live)
  .map((p) => `[${p.name} live demo ↗](${p.live})`)
  .join(" · ");

const linkRows = [];
for (let i = 0; i < config.links.length; i += 2) {
  linkRows.push(config.links.slice(i, i + 2)
    .map((l) => `<a href="${l.url}">${half(`link-${l.slug}`, `${l.label}: ${l.value}`)}</a>`)
    .join("\n"));
}

const readme = `<!-- Generated by profile/render.mjs — edit profile/config.json, then run: node profile/render.mjs -->

<div align="center">

${pic("header", `${config.name} — ${config.role}. ${config.tagline}`)}

${pic("about", "About Mohamed Bakr, as a git log")}

${pic("stack", `Tech stack: ${config.stack.join(", ")}`)}

${half("stats", "GitHub statistics")}
${half("languages", "Languages by repository")}

${pic("projects-heading", "Selected work — Projects")}

${projectRows.join("\n\n")}

${liveLine}

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/MohamedBakrr/MohamedBakrr/output/github-contribution-grid-snake-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/MohamedBakrr/MohamedBakrr/output/github-contribution-grid-snake.svg" />
  <img alt="GitHub contribution snake animation" src="https://raw.githubusercontent.com/MohamedBakrr/MohamedBakrr/output/github-contribution-grid-snake.svg" width="100%" />
</picture>

${linkRows.join("\n\n")}

${pic("footer", config.footer)}

</div>
`;

writeFileSync(join(root, "README.md"), readme);
console.log(`Wrote ${Object.keys(cards).length * 2} cards and README.md`);
