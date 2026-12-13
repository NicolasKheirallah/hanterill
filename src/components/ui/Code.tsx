import { codeToHtml } from "shiki";
import { CopyButton } from "./CopyButton";
import { cn } from "@/lib/cn";

const LANG_LABEL: Record<string, string> = {
  rust: "Rust",
  ts: "TypeScript",
  tsx: "TypeScript",
  typescript: "TypeScript",
  js: "JavaScript",
  json: "JSON",
  bash: "Shell",
  sh: "Shell",
  shell: "Shell",
  text: "Text",
};

type Props = {
  code: string;
  lang?: string;
  className?: string;
  filename?: string;
};

/**
 * Build-time syntax highlighting. Shiki emits both light and dark colours;
 * globals.css swaps to the dark set under the dark theme. Flat, not a rounded
 * terminal card: a hairline border and a thin header with a copy button.
 */
export async function Code({ code, lang = "text", className, filename }: Props) {
  const trimmed = code.trim();
  const supported = new Set(["rust", "ts", "tsx", "typescript", "js", "javascript", "json", "bash", "sh", "shell", "text", "toml", "yaml", "diff"]);
  const safeLang = supported.has(lang) ? lang : "text";
  const html = await codeToHtml(trimmed, {
    lang: safeLang,
    themes: { light: "github-light", dark: "github-dark" },
    defaultColor: false,
  });

  return (
    <div className={cn("code-hx", className)}>
      <div className="code-hx-head">
        <span>{filename ?? LANG_LABEL[safeLang] ?? safeLang}</span>
        <CopyButton text={trimmed} />
      </div>
      <div className="shiki-block code-hx-body" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
