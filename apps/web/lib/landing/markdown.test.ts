import { describe, expect, it } from "vitest";

import {
  renderMarkdown,
  renderMarkdownWithHeadings,
  slugifyHeading,
} from "./markdown";

describe("renderMarkdown", () => {
  it("renders headings, paragraphs, and lists", () => {
    const html = renderMarkdown(
      [
        "## Hello",
        "",
        "Some intro text with `inline code`.",
        "",
        "- one",
        "- two",
      ].join("\n"),
    );
    expect(html).toContain("<h2");
    expect(html).toContain("Hello");
    expect(html).toContain("<ul");
    expect(html).toContain("<li>one</li>");
    expect(html).toContain("<code");
    expect(html).toContain("inline code");
  });

  it("keeps indented continuation lines inside their list item", () => {
    const html = renderMarkdown(
      [
        "- **one** wraps",
        "  onto `two` more",
        "  lines",
        "- two",
        "",
        "After the list.",
      ].join("\n"),
    );
    expect(html.match(/<li>/g)).toHaveLength(2);
    expect(html).toMatch(
      /<li><strong>one<\/strong> wraps onto <code[^>]*>two<\/code> more lines<\/li><li>two<\/li><\/ul>/,
    );
    expect(html.match(/<p /g)).toHaveLength(1);
    expect(html).toContain(">After the list.</p>");
  });

  it("does not pull unindented text or nested markers into a list item", () => {
    const html = renderMarkdown(["- one", "plain text", "", "- two", "  - nested"].join("\n"));
    expect(html).toContain("<li>one</li></ul>");
    expect(html).toContain(">plain text</p>");
    expect(html).toContain("<li>two</li></ul>");
  });

  it("renders numbered lists, with wrapped items and a later start", () => {
    const html = renderMarkdown(
      ["Intro:", "1. **one** wraps", "   onto a line", "2. two", "", "Text.", "", "3. three"].join("\n"),
    );
    expect(html).toContain(">Intro:</p>");
    expect(html).toMatch(
      /<ol class="[^"]*list-decimal[^"]*"><li><strong>one<\/strong> wraps onto a line<\/li><li>two<\/li><\/ol>/,
    );
    expect(html).toMatch(/<ol start="3"[^>]*><li>three<\/li><\/ol>/);
  });

  it("does not start a numbered list from a decimal or a wrapped year", () => {
    const html = renderMarkdown(["1.5 times as many as in", "2026. Then it stopped."].join("\n"));
    expect(html).not.toContain("<ol");
    expect(html).toContain("1.5 times as many as in 2026. Then it stopped.");
  });

  it("renders GFM-style pipe tables", () => {
    const html = renderMarkdown(
      [
        "## Pricing",
        "",
        "| Tier | Cost |",
        "| --- | ---: |",
        "| Free | 0 |",
        "| Pro | 20 |",
      ].join("\n"),
    );
    expect(html).toContain("<table");
    expect(html).toContain("<thead");
    expect(html).toContain("<tbody");
    expect(html).toContain("Tier");
    expect(html).toContain("Cost");
    expect(html).toContain("Free");
    expect(html).toContain("Pro");
    // Right alignment from `---:` separator.
    expect(html).toContain("text-right");
  });

  it("does not treat random pipes as a table", () => {
    const html = renderMarkdown("This sentence contains | a pipe character.");
    expect(html).not.toContain("<table");
    expect(html).toContain("<p");
  });

  it("escapes HTML in inline content", () => {
    const html = renderMarkdown("Beware of <script>alert(1)</script>.");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("renders blockquotes and italics", () => {
    const html = renderMarkdown(
      ["> A *quoted* line.", "> Continues.", "", "Plain *italic* text."].join(
        "\n",
      ),
    );
    expect(html).toContain("<blockquote");
    expect(html).toContain("<em>quoted</em>");
    expect(html).toContain("<em>italic</em>");
  });

  it("does not italicize identifiers with underscores", () => {
    const html = renderMarkdown("Use snake_case_names in tests.");
    expect(html).not.toContain("<em>");
    expect(html).toContain("snake_case_names");
  });

  it("emits stable, slugified heading ids with hover anchors", () => {
    const { html, headings } = renderMarkdownWithHeadings(
      ["## Hello, world!", "", "## Hello, world!"].join("\n"),
    );
    expect(headings).toHaveLength(2);
    expect(headings[0]!.id).toBe("hello-world");
    expect(headings[1]!.id).toBe("hello-world-2");
    expect(html).toContain('id="hello-world"');
    expect(html).toContain('id="hello-world-2"');
    expect(html).toContain('href="#hello-world"');
  });

  it("supports h4 headings", () => {
    const { html, headings } = renderMarkdownWithHeadings("#### sub-section");
    expect(headings).toHaveLength(1);
    expect(headings[0]!.level).toBe(4);
    expect(html).toContain("<h4");
  });

  it("slugifies tricky heading text", () => {
    expect(slugifyHeading("What is a `run bundle`?")).toBe(
      "what-is-a-run-bundle",
    );
    expect(slugifyHeading("  Multiple   spaces -- here ")).toBe(
      "multiple-spaces-here",
    );
  });

  it("unescapes TypeDoc-style backslash-escaped punctuation to the literal character", () => {
    const html = renderMarkdown(
      "Returns \\{ amount: number; currency: string \\} | undefined.",
    );
    expect(html).toContain("{ amount: number; currency: string }");
    expect(html).not.toContain("\\{");
    expect(html).not.toContain("\\}");
  });

  it("re-escapes unescaped angle brackets for HTML instead of leaking them raw", () => {
    const html = renderMarkdown("Type: \\<T\\>.");
    expect(html).toContain("&lt;T&gt;");
    expect(html).not.toContain("<T>");
  });

  it("does not let an unescaped underscore trigger italics", () => {
    const html = renderMarkdown("snake\\_case\\_example");
    expect(html).not.toContain("<em>");
    expect(html).toContain("snake_case_example");
  });

  it("does not let unescaped brackets form a link", () => {
    const html = renderMarkdown("See \\[note\\] here.");
    expect(html).not.toContain("<a ");
    expect(html).toContain("See [note] here.");
  });

  it("unescapes a backslash-escaped pipe to a literal character", () => {
    const html = renderMarkdown("A \\| B");
    expect(html).toContain("A | B");
  });

  it("still escapes HTML-unsafe characters even when they arrive via an escape sequence", () => {
    // Guards the restore step: it must re-run escape() on the unescaped
    // character, not splice it back in raw.
    const html = renderMarkdown("\\<script\\>");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("namespaces heading ids with idPrefix so concatenated documents don't collide", () => {
    const runtime = renderMarkdownWithHeadings("## Parameters", {
      idPrefix: "runtime",
    });
    const ui = renderMarkdownWithHeadings("## Parameters", { idPrefix: "ui" });
    expect(runtime.headings[0]!.id).toBe("runtime-parameters");
    expect(ui.headings[0]!.id).toBe("ui-parameters");
    expect(runtime.html).toContain('id="runtime-parameters"');
    expect(ui.html).toContain('id="ui-parameters"');
  });

  it("still uniquifies same-prefixed duplicate headings within one render", () => {
    const { headings } = renderMarkdownWithHeadings(
      ["## Parameters", "", "## Parameters"].join("\n"),
      { idPrefix: "runtime" },
    );
    expect(headings[0]!.id).toBe("runtime-parameters");
    expect(headings[1]!.id).toBe("runtime-parameters-2");
  });

  it("omitting idPrefix behaves exactly as before (unprefixed slug)", () => {
    const { headings } = renderMarkdownWithHeadings("## Parameters");
    expect(headings[0]!.id).toBe("parameters");
  });

  it("leaves a link with a code span in its URL unlinked", () => {
    const html = renderMarkdown("[x](https://a.example/`x`)");
    expect(html).not.toContain("<a ");
    expect(html).toContain("[x](https://a.example/<code");
    expect(html).not.toMatch(/href="[^"]*</);
  });

  it("leaves a link with bold in its URL unlinked", () => {
    const html = renderMarkdown("[x](https://a.example/**b**)");
    expect(html).not.toContain("<a ");
    expect(html).toContain("[x](https://a.example/<strong>b</strong>)");
    expect(html).not.toMatch(/href="[^"]*</);
  });

  it("leaves a link with italics in its URL unlinked", () => {
    const html = renderMarkdown("[x](https://a.example/ *b* )");
    expect(html).not.toContain("<a ");
    expect(html).toContain("[x](https://a.example/ <em>b</em> )");
    expect(html).not.toMatch(/href="[^"]*</);
  });

  it("still links a label containing a code span", () => {
    const html = renderMarkdown("[`run()` docs](https://a.example/)");
    expect(html).toContain('href="https://a.example/"');
    expect(html).toContain("run()</code> docs</a>");
  });

  it("still links a bold label", () => {
    const html = renderMarkdown("[**x**](https://a.example/)");
    expect(html).toContain("<strong>x</strong></a>");
  });
});


describe("generated HTML escaping", () => {
  it.each([
    ['```x" onmouseover="alert(1)', 'class="language-x&quot; onmouseover=&quot;alert(1)"'],
    ['## Title" onfocus="alert(1)', 'aria-label="Anchor link to: Title&quot; onfocus=&quot;alert(1)"'],
    ['[x](https://a.example" onmouseover="alert(1))', 'href="https://a.example&quot; onmouseover=&quot;alert(1"'],
  ])("keeps breakout input inside the attribute: %s", (input, attribute) => {
    const html = renderMarkdown(input);
    expect(html).toContain(attribute);
    // Discard complete quoted values before checking actual attribute names.
    const tags = html.match(/<[^>]+>/g) ?? [];
    for (const tag of tags) {
      expect(tag.replace(/"[^"]*"|'[^']*'/g, '""')).not.toMatch(/\son\w+\s*=/i);
    }
  });

  it("escapes both quote characters in paragraph text", () => {
    expect(renderMarkdown(`He said "it's fine".`)).toContain("He said &quot;it&#39;s fine&quot;.");
  });

  it("unescapes doubled backslashes in inline text", () => {
    expect(renderMarkdown("a\\\\b")).toContain("a\\b</p>");
  });

  it("round-trips escaped brackets and backslashes in a link label", () => {
    const html = renderMarkdown("[a\\\\b \\[x\\] \\\\](https://a.example)");
    expect(html).toContain('href="https://a.example"');
    expect(html).toContain(">a\\b [x] \\</a>");
  });
});

describe("compact markdown", () => {
  const fixture = [
    "# Heading `code` & <text>",
    "## Heading **bold**",
    "### Heading *italic*",
    "#### Heading _italic_",
    "",
    "Paragraph with `code`, **bold**, *italic*, _emphasis_, and \\<T\\>.",
    '[a\\\\b \\[x\\] `code` **bold**](https://a.example?q=1&x=2)',
    "[relative](/docs/api) [unsafe](javascript:alert)",
    "",
    "- first `code`",
    "- second [link](/docs)",
    "",
    "1. numbered `code`",
    "2. numbered **bold**",
    "",
    "> Quote with *emphasis*",
    "> and `code`.",
    "",
    "```ts",
    'const value = "<unsafe>&";',
    "```",
    "",
    "```",
    "plain <code>",
    "```",
    "",
    "| Left | Center | Right |",
    "| :--- | :---: | ---: |",
    "| `code` | **bold** | [link](/docs) |",
  ].join("\n");

  it("preserves every supported element's text, hrefs, and headings", () => {
    const standard = renderMarkdownWithHeadings(fixture);
    const compact = renderMarkdownWithHeadings(fixture, { compact: true });
    const withoutAnchors = standard.html.replace(/<span[^>]*>#<\/span>/g, "");
    // Collect the text between tags for comparison; this is not a sanitizer.
    const text = (html: string) => html.split(/<[^>]*>/).join("");
    expect(text(compact.html)).toBe(text(withoutAnchors));
    expect(compact.headings).toEqual(standard.headings);
    // Removing only presentation also preserves all structural markup/escaping.
    expect(compact.html).toBe(
      withoutAnchors
        .replace(/ class="[^"]*"/g, (attribute) => {
          const retained = attribute.match(
            /(?:language-[^" ]+|text-(?:left|center|right))/,
          )?.[0];
          return retained ? ` class="${retained}"` : "";
        })
        .replace(/ aria-label="[^"]*"/g, ""),
    );
    expect(compact.html).not.toContain("aria-label");
    expect(compact.html).not.toContain("<span");
  });

  it("emits only fenced-code language and table-alignment classes", () => {
    const { html } = renderMarkdownWithHeadings(fixture, { compact: true });
    const classes = [...html.matchAll(/<([a-z0-9]+)[^>]* class="([^"]*)"/g)];
    expect(classes).toHaveLength(8);
    for (const [, tag, value] of classes) {
      if (tag === "code") expect(value).toMatch(/^language-(ts|plain)$/);
      else {
        expect(["th", "td"]).toContain(tag);
        expect(value).toMatch(/^text-(left|center|right)$/);
      }
    }
  });

  it.each([
    ['```x" onmouseover="alert(1)', 'class="language-x&quot; onmouseover=&quot;alert(1)"'],
    ['## Title" onfocus="alert(1)', 'Title&quot; onfocus=&quot;alert(1)</a>'],
    ['[x](https://a.example" onmouseover="alert(1))', 'href="https://a.example&quot; onmouseover=&quot;alert(1"'],
  ])("keeps compact breakout input escaped: %s", (input, escaped) => {
    const { html } = renderMarkdownWithHeadings(input, { compact: true });
    expect(html).toContain(escaped);
    for (const tag of html.match(/<[^>]+>/g) ?? []) {
      expect(tag.replace(/"[^"]*"|'[^']*'/g, '""')).not.toMatch(/\son\w+\s*=/i);
    }
  });

  it("preserves prefixed and duplicate heading ids", () => {
    const source = [
      "## Parameters", "## Parameters", "## Parameters-2", "## Parameters",
    ].join("\n");
    const options = { idPrefix: "runtime" };
    const standard = renderMarkdownWithHeadings(source, options);
    const compact = renderMarkdownWithHeadings(source, {
      ...options,
      compact: true,
    });
    expect(compact.headings).toEqual(standard.headings);
    expect(compact.headings.map(({ id }) => id)).toEqual([
      "runtime-parameters",
      "runtime-parameters-2",
      "runtime-parameters-2-2",
      "runtime-parameters-3",
    ]);
    for (const { id } of compact.headings) {
      expect(compact.html).toContain(`id="${id}"><a href="#${id}">`);
    }
  });

  it("keeps compact false byte-identical to the default", () => {
    expect(renderMarkdownWithHeadings(fixture, { compact: false })).toEqual(
      renderMarkdownWithHeadings(fixture),
    );
  });
});
