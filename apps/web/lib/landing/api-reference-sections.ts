import { renderMarkdownWithHeadings, type RenderedHeading } from "./markdown";

export type ApiReferencePackageName =
  | "runtime"
  | "ui"
  | "adapters-react"
  | "ai-sdk"
  | "mcp";

export type ApiReferenceSection = {
  slug: string;
  title: string;
  description: string;
  package: ApiReferencePackageName;
  kinds?: readonly string[];
};

export const API_REFERENCE_SECTIONS: readonly ApiReferenceSection[] = [
  {
    slug: "runtime-classes",
    title: "Runtime classes",
    description: "Runtime sessions, repositories, stores, and errors.",
    package: "runtime",
    kinds: ["Classes"],
  },
  {
    slug: "runtime-types",
    title: "Runtime types",
    description: "Interfaces and type aliases for workflows, runs, and artifacts.",
    package: "runtime",
    kinds: ["Interfaces", "Type Aliases"],
  },
  {
    slug: "runtime-variables",
    title: "Runtime variables",
    description: "Schemas, constants, and shared runtime values.",
    package: "runtime",
    kinds: ["Variables"],
  },
  {
    slug: "runtime-functions",
    title: "Runtime functions",
    description: "Functions for creating, validating, and operating runs.",
    package: "runtime",
    kinds: ["Functions"],
  },
  {
    slug: "ui",
    title: "UI",
    description: "React components for inspecting and operating a run.",
    package: "ui",
  },
  {
    slug: "adapters-react",
    title: "Adapters-React",
    description: "React hooks for subscribing to runtime state.",
    package: "adapters-react",
  },
  {
    slug: "ai-sdk",
    title: "AI SDK",
    description: "Vercel AI SDK integration types and helpers.",
    package: "ai-sdk",
  },
  {
    slug: "mcp",
    title: "MCP",
    description: "Model Context Protocol server types and factory.",
    package: "mcp",
  },
];

export const API_REFERENCE_NOT_GENERATED =
  "_API reference not yet generated for this build. Run `npm run docs:api` and reload._";

/** Track both fence styles without treating headings in examples as structure. */
function fenceState(line: string, fence: string | undefined): string | undefined {
  const match = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
  if (!match) return fence;
  const marker = match[1]!;
  if (!fence) return marker;
  return marker[0] === fence[0] && marker.length >= fence.length && !match[2]!.trim()
    ? undefined
    : fence;
}

export function normalizeApiReferenceMarkdown(markdown: string): string {
  let fence: string | undefined;
  return markdown
    .replace(/^# [^\n]+\n+/, "")
    .split("\n")
    .map((line) => {
      const wasFenced = fence !== undefined;
      fence = fenceState(line, fence);
      if (wasFenced || fence) return line;
      return line
        .replace(/^\*\*\*\s*$/, "")
        .replace(/\[([^\]]+)\]\(#[^)]+\)/g, "$1")
        .replace(/^#{4,6}(?=\s)/, "####");
    })
    .join("\n")
    .trim();
}

export type ApiReferenceSectionContent = {
  section: ApiReferenceSection;
  markdown: string;
  legacyHeadingSlugs: string[];
};

/** Preserve the old whole-package ids, including collisions with detail headings. */
function legacyHeadingSlugs(packageName: ApiReferencePackageName, rawMarkdown: string) {
  const legacyMarkdown = rawMarkdown
    .replace(/^# [^\n]+\n+/, "")
    .replace(/^\*\*\*\s*$/gm, "")
    .replace(/\[([^\]]+)\]\(#[^)]+\)/g, "$1")
    .replace(/^#{2,6}(?=\s)/gm, (heading) => "#".repeat(Math.min(4, heading.length + 1)))
    .trim();
  return renderMarkdownWithHeadings(legacyMarkdown, { idPrefix: packageName, compact: true })
    .headings.map((heading) => heading.id.slice(packageName.length + 1));
}

/** Split only at top-level kind headings; unknown runtime kinds remain visible. */
export function splitApiReferenceMarkdown(
  packageName: ApiReferencePackageName,
  rawMarkdown: string,
): ApiReferenceSectionContent[] {
  const sections = API_REFERENCE_SECTIONS.filter((s) => s.package === packageName);
  const markdown = normalizeApiReferenceMarkdown(rawMarkdown);
  const slugs = legacyHeadingSlugs(packageName, rawMarkdown);
  if (packageName !== "runtime") return [{ section: sections[0]!, markdown, legacyHeadingSlugs: slugs }];

  const content = new Map(sections.map((section) => [section.slug, [] as string[]]));
  const headingSlugs = new Map(sections.map((section) => [section.slug, [] as string[]]));
  let headingIndex = 0;
  let current = sections[0]!;
  let fence: string | undefined;
  for (const line of markdown.split("\n")) {
    const wasFenced = fence !== undefined;
    fence = fenceState(line, fence);
    const kind = !wasFenced && !fence ? /^## (.+)$/.exec(line)?.[1] : undefined;
    if (kind) {
      current = sections.find((section) => section.kinds?.includes(kind))
        ?? sections.find((section) => section.slug === "runtime-types")!;
    }
    content.get(current.slug)!.push(line);
    if (!wasFenced && !fence && /^#{1,4}\s+/.test(line)) {
      headingSlugs.get(current.slug)!.push(slugs[headingIndex++]!);
    }
  }
  return sections.map((section) => ({
    section,
    legacyHeadingSlugs: headingSlugs.get(section.slug)!,
    markdown: markdown === API_REFERENCE_NOT_GENERATED
      ? markdown
      : content.get(section.slug)!.join("\n").trim(),
  }));
}

/** Symbol headings and their ids come directly from the page renderer. */
export function getApiReferenceSymbols(headings: readonly RenderedHeading[]) {
  return headings
    .filter((heading) => heading.level === 3)
    .map(({ text, id }) => ({ name: text, id }));
}

/** Keep the renderer's heading levels while retaining the original anchor ids. */
export function renderApiReferenceSection(
  reference: ApiReferenceSectionContent,
  options: { idPrefix: string },
) {
  const rendered = renderMarkdownWithHeadings(reference.markdown, {
    ...options,
    compact: true,
  });
  if (rendered.headings.length !== reference.legacyHeadingSlugs.length) {
    throw new Error(`API reference heading mismatch: ${reference.section.slug}`);
  }
  const ids = new Map(rendered.headings.map((heading, index) => [
    heading.id, `${options.idPrefix}-${reference.legacyHeadingSlugs[index]}`,
  ]));
  return {
    headings: rendered.headings.map((heading) => ({ ...heading, id: ids.get(heading.id)! })),
    html: rendered.html.replace(
      /(<h[1-4] id=")([^"]+)("><a href="#)[^"]+(">)/g,
      (_match, start, id, middle, end) => `${start}${ids.get(id)}${middle}${ids.get(id)}${end}`,
    ),
  };
}
