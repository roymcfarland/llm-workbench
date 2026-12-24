import { describe, expect, it, vi } from "vitest";

import {
  API_REFERENCE_NOT_GENERATED,
  API_REFERENCE_SECTIONS,
  getApiReferenceSymbols,
  normalizeApiReferenceMarkdown,
  renderApiReferenceSection,
  splitApiReferenceMarkdown,
} from "./api-reference-sections";
import { renderMarkdownWithHeadings } from "./markdown";

const runtime = `# runtime/src

Runtime intro.

## Classes
### Repository
Class body.
#### Methods
##### save
Method body.

## Interfaces
### Options
Interface body.

## Type Aliases
### State
Alias body.

## Variables
### schema
Variable body.

## Functions
### create
Function body.
`;

describe("API reference sections", () => {
  it("defines the eight public sections in navigation order", () => {
    expect(API_REFERENCE_SECTIONS.map((s) => s.slug)).toEqual([
      "runtime-classes", "runtime-types", "runtime-variables", "runtime-functions",
      "ui", "adapters-react", "ai-sdk", "mcp",
    ]);
  });

  it("assigns every runtime kind and keeps the intro", () => {
    const sections = splitApiReferenceMarkdown("runtime", runtime);
    expect(sections.map(({ section, markdown }) => [section.slug, getApiReferenceSymbols(
      renderMarkdownWithHeadings(markdown, { idPrefix: "runtime" }).headings,
    ).map((s) => s.name)])).toEqual([
      ["runtime-classes", ["Repository"]],
      ["runtime-types", ["Options", "State"]],
      ["runtime-variables", ["schema"]],
      ["runtime-functions", ["create"]],
    ]);
    expect(sections[0]!.markdown).toContain("Runtime intro.");
    expect(sections[0]!.markdown).toContain("#### save\nMethod body.");
  });

  it("preserves unknown runtime kinds in runtime-types", () => {
    const sections = splitApiReferenceMarkdown("runtime", `${runtime}\n## Enumerations\n### Mode\nEnum body.`);
    const matches = sections.filter((s) => s.markdown.includes("### Mode"));
    expect(matches).toHaveLength(1);
    expect(matches[0]!.section.slug).toBe("runtime-types");
    expect(matches[0]!.markdown).toContain("## Enumerations\n### Mode\nEnum body.");
  });

  it("does not lose or duplicate any symbol or its text", () => {
    const rendered = splitApiReferenceMarkdown("runtime", runtime).map(({ markdown }) =>
      renderMarkdownWithHeadings(markdown, { idPrefix: "runtime", compact: true }),
    );
    const symbols = rendered.flatMap((r) => getApiReferenceSymbols(r.headings));
    expect(symbols.map((s) => s.name).sort()).toEqual(["Options", "Repository", "State", "create", "schema"]);
    expect(new Set(symbols.map((s) => s.id)).size).toBe(5);
    for (const body of ["Class body.", "Method body.", "Interface body.", "Alias body.", "Variable body.", "Function body."]) {
      expect(rendered.filter((r) => r.html.includes(body))).toHaveLength(1);
    }
  });

  it("ignores kind headings inside fenced examples and preserves their content", () => {
    const example = "```md\n## Functions\n### notASymbol\n###### literal\n```";
    const source = `# runtime/src\n## Classes\n### Example\n${example}\n## Functions\n### realFunction`;
    const sections = splitApiReferenceMarkdown("runtime", source);
    expect(sections[0]!.markdown).toContain(example);
    expect(sections[3]!.markdown).not.toContain("notASymbol");
    const symbols = sections.flatMap(({ markdown }) => getApiReferenceSymbols(
      renderMarkdownWithHeadings(markdown).headings,
    ));
    expect(symbols.map((s) => s.name)).toEqual(["Example", "realFunction"]);
  });

  it("also ignores headings inside tilde fences with longer closing markers", () => {
    const example = "~~~md\n## Enumerations\n~~~\n";
    const sections = splitApiReferenceMarkdown("runtime", `## Classes\n### Example\n${example}`);
    expect(sections[0]!.markdown).toContain(example.trim());
    expect(sections[1]!.markdown).toBe("");
  });

  it.each(["ui", "adapters-react", "ai-sdk", "mcp"] as const)("keeps %s whole, including its intro", (packageName) => {
    const sections = splitApiReferenceMarkdown(packageName, `# ${packageName}/src\n\nPackage intro.\n\n## Functions\n### exportName\nBody.`);
    expect(sections).toHaveLength(1);
    expect(sections[0]!.section.slug).toBe(packageName);
    expect(sections[0]!.markdown).toBe("Package intro.\n\n## Functions\n### exportName\nBody.");
  });

  it("uses rendered level-three ids and excludes kind and detail headings", () => {
    const rendered = renderMarkdownWithHeadings(normalizeApiReferenceMarkdown(runtime), {
      idPrefix: "runtime", compact: true,
    });
    const symbols = getApiReferenceSymbols(rendered.headings);
    expect(symbols[0]).toEqual({ name: "Repository", id: "runtime-repository" });
    for (const { id } of symbols) expect(rendered.html).toContain(`<h3 id="${id}">`);
    expect(symbols).toHaveLength(5);
  });

  it("preserves whole-package collision suffixes on symbols and detail headings", () => {
    const source = `# runtime/src
## Classes
### Repository
#### Listener
#### RuleSet
#### StepId
## Type Aliases
### Listener
Listener body.
### RuleSet
RuleSet body.
### StepId
StepId body.`;
    const sections = splitApiReferenceMarkdown("runtime", source);
    const rendered = sections.map((section) => renderApiReferenceSection(section, { idPrefix: "runtime" }));
    const symbols = getApiReferenceSymbols(rendered[1]!.headings);
    expect(symbols).toEqual([
      { name: "Listener", id: "runtime-listener-2" },
      { name: "RuleSet", id: "runtime-ruleset-2" },
      { name: "StepId", id: "runtime-stepid-2" },
    ]);
    const ids = rendered.flatMap((r) => r.headings.map((h) => h.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const { id } of symbols) expect(rendered[1]!.html).toContain(`<h3 id="${id}"><a href="#${id}">`);
  });

  it("keeps the not-yet-generated fallback on every section", () => {
    for (const packageName of ["runtime", "ui", "adapters-react", "ai-sdk", "mcp"] as const) {
      for (const { markdown } of splitApiReferenceMarkdown(packageName, API_REFERENCE_NOT_GENERATED)) {
        expect(markdown).toBe(API_REFERENCE_NOT_GENERATED);
        expect(renderMarkdownWithHeadings(markdown).html).toContain("not yet generated");
      }
    }
  });
});

describe("API reference loader", () => {
  it("returns the fallback when generated files are missing", async () => {
    vi.doMock("node:fs", () => ({ promises: { readFile: vi.fn().mockRejectedValue(new Error("ENOENT")) } }));
    try {
      const { getApiReferenceMarkdown, getApiReferenceSections } = await import("./api-reference-loader");
      expect(await getApiReferenceMarkdown("ui")).toBe(API_REFERENCE_NOT_GENERATED);
      expect((await getApiReferenceSections("runtime")).every((s) => s.markdown === API_REFERENCE_NOT_GENERATED)).toBe(true);
    } finally {
      vi.doUnmock("node:fs");
      vi.resetModules();
    }
  });
});
