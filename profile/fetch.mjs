// Refreshes profile/data.json from the GitHub API, then re-renders the cards.
// Usage: GITHUB_TOKEN=<token> node profile/fetch.mjs
// In GitHub Actions the built-in GITHUB_TOKEN is enough (public data).
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(
  (await import("node:fs")).readFileSync(join(here, "config.json"), "utf8"),
);
const username = config.username;
const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "profile-cards",
  ...(process.env.GITHUB_TOKEN
    ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
    : {}),
};

async function api(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${path} -> ${res.status}`);
  return res.json();
}

const user = await api(`/users/${username}`);
let repos = [];
for (let page = 1; ; page++) {
  const batch = await api(
    `/users/${username}/repos?per_page=100&page=${page}&type=owner`,
  );
  repos = repos.concat(batch);
  if (batch.length < 100) break;
}

const byLanguage = new Map();
for (const repo of repos) {
  if (repo.language) {
    byLanguage.set(repo.language, (byLanguage.get(repo.language) ?? 0) + 1);
  }
}
const languages = [...byLanguage.entries()]
  .map(([name, count]) => ({ name, repos: count }))
  .sort((a, b) => b.repos - a.repos)
  .slice(0, 5);

const data = {
  fetchedAt: new Date().toISOString().slice(0, 10),
  source: "GitHub REST API (profile/fetch.mjs)",
  repositories: repos.length,
  stars: repos.reduce((sum, r) => sum + r.stargazers_count, 0),
  forks: repos.reduce((sum, r) => sum + r.forks_count, 0),
  followers: user.followers,
  following: user.following,
  languages,
  classifiedRepos: [...byLanguage.values()].reduce((a, b) => a + b, 0),
};

writeFileSync(join(here, "data.json"), JSON.stringify(data, null, 2) + "\n");
console.log("Updated profile/data.json", data);
execFileSync(process.execPath, [join(here, "render.mjs")], { stdio: "inherit" });
