/**
 * Central site configuration. Every release / source link and the GitHub
 * API calls follow `repo`.
 */
export const site = {
  name: "Hanterill",
  tagline: "Vehicle diagnostics for Volvo and Polestar",
  description:
    "Vehicle diagnostics, battery health and live telemetry for supported Volvo and Polestar vehicles over DoIP and UDS. Local, private and cross-platform. Free for private use.",
  url: "https://hanterill.com",
  repo: "NicolasKheirallah/hanterill",
  /**
   * License summary. The LICENSE file is the source of truth; this is the
   * plain-language summary shown on the site. Hanterill is free for personal,
   * non-commercial use; its source code is shared with invited contributors
   * (owner, 2026-12-13). It is not an OSI open-source licence, so the site
   * never calls it "open source" or "source-available".
   */
  license: {
    short: "CC BY-NC-ND 4.0",
    line: "Hanterill is licensed CC BY-NC-ND 4.0: read, run and share it for personal, non-commercial use. No commercial use, and no distributing modified versions.",
  },
  get repoUrl() {
    return `https://github.com/${this.repo}`;
  },
  get releasesUrl() {
    return `https://github.com/${this.repo}/releases`;
  },
  /**
   * This website's own repository, for "edit this page" links. Same slug as
   * `repo`: the app is released from `hanterill`, and its docs are the source
   * for this site's docs pages.
   */
  websiteRepo: "NicolasKheirallah/hanterill",
  websiteBranch: "master",
  /** Edit link for a docs source file. Swedish docs live under `sv/`. */
  docEditUrl(slug: string, locale = "en") {
    const dir = locale === "en" ? "src/content/docs" : `src/content/docs/${locale}`;
    return `https://github.com/${this.websiteRepo}/edit/${this.websiteBranch}/${dir}/${slug}.mdx`;
  },
} as const;

/** Other projects by the same author, shown on /projects. URLs derive from the repo slug. Copy lives in the `projects.<slug>` message namespace. */
export const otherProjects = [
  {
    slug: "hisingen",
    name: "Hisingen",
    repo: "NicolasKheirallah/Hisingen",
    get repoUrl() {
      return `https://github.com/${this.repo}`;
    },
    platform: "macOS",
    license: "MIT",
    image: "/assets/hisingen/menubar-dashboard.png",
    imageRatio: 591 / 757,
  },
  {
    slug: "polestar-mcp",
    name: "polestar-mcp",
    repo: "NicolasKheirallah/polestar-mcp",
    get repoUrl() {
      return `https://github.com/${this.repo}`;
    },
    platform: "Node.js",
    license: "MIT",
    image: "/assets/polestar-mcp/demo-dump.png",
    imageRatio: 591 / 757,
  },
] as const;

/**
 * Primary nav: the five header tabs (design.md, Web shell). `key` resolves
 * against the `nav` message namespace. Every other route is in `footerNav`
 * and the command palette.
 */
export const nav = [
  { key: "features", href: "/features" },
  { key: "vehicles", href: "/vehicles" },
  { key: "network", href: "/network" },
  { key: "docs", href: "/docs" },
  { key: "projects", href: "/projects" },
  { key: "contributors", href: "/contributors" },
  { key: "changelog", href: "/changelog" },
  { key: "download", href: "/download" },
] as const;

/** Footer columns. `heading` and `key` resolve against `footer` / `footer.links`. */
export const footerNav = [
  {
    heading: "diagnostics",
    links: [
      { key: "batteryHealth", href: "/features/battery-health" },
      { key: "vehicleDiagnostics", href: "/features/vehicle-diagnostics" },
      { key: "liveData", href: "/features/live-data" },
      { key: "serviceFunctions", href: "/features/service-functions" },
      { key: "sandbox", href: "/sandbox" },
      { key: "inspect", href: "/inspect" },
      { key: "dtc", href: "/dtc" },
      { key: "adapters", href: "/adapters" },
      { key: "download", href: "/download" },
    ],
  },
  {
    heading: "developers",
    links: [
      { key: "documentation", href: "/docs" },
      { key: "troubleshooting", href: "/troubleshooting" },
      { key: "architecture", href: "/docs/architecture" },
      { key: "network", href: "/network" },
      { key: "compare", href: "/compare" },
      { key: "roadmap", href: "/roadmap" },
      { key: "screenshots", href: "/screenshots" },
      { key: "changelog", href: "/changelog" },
      { key: "releases", href: site.releasesUrl, external: true },
    ],
  },
  {
    heading: "project",
    links: [
      { key: "privacy", href: "/privacy" },
      { key: "safety", href: "/safety" },
      { key: "about", href: "/about" },
      { key: "contributors", href: "/contributors" },
      { key: "projects", href: "/projects" },
      { key: "license", href: "/docs/license" },
    ],
  },
] as const;

/**
 * The download panel's three OS rows. No artifact filenames here: which builds
 * exist is a fact of the current release, and DownloadPanel derives that from
 * the actual release assets so the panel cannot advertise a file that is not
 * there.
 */
export const platforms = [
  { id: "windows", label: "Windows", note: "Windows 10 and 11" },
  { id: "macos", label: "macOS", note: "Apple silicon Macs" },
  { id: "linux", label: "Linux", note: "Ubuntu, Debian, Fedora, Arch" },
] as const;

export type PlatformId = (typeof platforms)[number]["id"];
