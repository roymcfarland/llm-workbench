import { createHash } from "node:crypto";
import { renderEmail } from "./render";
import * as Email from "./primitives";
import { describe, expect, it } from "vitest";
import { RunCompletionExamples } from "../lib/notifications/__fixtures__/run-completion.fixture";

describe("run-completion email HTML compatibility", () => {
  for (const [status, Example] of Object.entries(RunCompletionExamples)) {
    it(`preserves the original ${status} HTML through web`, async () => {
      await expect(await renderEmail(Example())).toMatchFileSnapshot(
        `./__snapshots__/run-completion.${status}.html`,
      );
    });
  }
});

// Full-HTML hashes captured from @react-email/components 1.0.12 with render
// 2.3.1 on main 0117786. They also verify invisible preview and Outlook markup.
const primitiveCases = [
  {
    name: "default email document styles and zero-padding Outlook comments",
    sha256: "da514d4fc5e6e178953e9133bbb16086fdf7d71aab1b0e5121e146225c5921ad",
    email: () => (
      <Email.Html>
        <Email.Head />
        <Email.Preview />
        <Email.Body><Email.Container><Email.Section>
          <Email.Heading>Run summary</Email.Heading>
          <Email.Text>Summary</Email.Text>
          <Email.Button href="https://workbench.example.com/runs/example">Open</Email.Button>
          <Email.Hr />
          <Email.Link href="https://workbench.example.com/playground">Preferences</Email.Link>
        </Email.Section></Email.Container></Email.Body>
      </Email.Html>
    ),
  },
  {
    name: "ordered margin overrides and Outlook padding units",
    sha256: "34c5c93d79195529a5ea0b1dc47dd942043e62ed70466a6ad36c8816eb4691cb",
    email: () => (
      <>
        <Email.Text style={{ margin: "1px 2px 3px", marginRight: "4px", marginLeft: 5, marginTop: 0, marginBottom: 0 }}>
          Summary
        </Email.Text>
        <Email.Button href="https://workbench.example.com/runs/example"
          style={{ padding: "1em 2rem 3% 4px", paddingLeft: "5px", paddingBottom: 0 }}>
          Open
        </Email.Button>
      </>
    ),
  },
  {
    name: "preview arrays, maximum length and truncation",
    sha256: "1cf54f39dc6fdbd5d71b23a829984dae704cdd3749e5580c729fcdedc418fb55",
    email: () => (
      <>
        <Email.Preview>{["Run", " completed"]}</Email.Preview>
        <Email.Preview>{"x".repeat(150)}</Email.Preview>
        <Email.Preview>{"y".repeat(151)}</Email.Preview>
      </>
    ),
  },
];

describe("local primitive compatibility with the original packages", () => {
  for (const reference of primitiveCases) {
    it(`preserves ${reference.name}`, async () => {
      const html = await renderEmail(reference.email());
      expect(createHash("sha256").update(html).digest("hex")).toBe(reference.sha256);
    });
  }
});
