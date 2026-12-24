import { describe, expect, it } from "vitest";

import { renderEmail } from "./render";

const DOCTYPE =
  '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">';

describe("renderEmail", () => {
  for (const [name, makeNode] of [
    ["full document", () => <html><body><p>Summary</p></body></html>],
    ["fragment", () => <><p>Summary</p><p>Details</p></>],
  ] as const) {
    it(`emits exactly one XHTML doctype for a ${name}`, async () => {
      const html = await renderEmail(makeNode());
      expect(html.startsWith(DOCTYPE)).toBe(true);
      expect(html.match(/<!doctype/gi)).toHaveLength(1);
      expect(html).toContain("Summary");
    });
  }

  it("rejects with the same error thrown by a component", async () => {
    const failure = new Error("Email component failed");
    function Broken(): never {
      throw failure;
    }
    await expect(renderEmail(<Broken />)).rejects.toBe(failure);
  });

  it("awaits an async component inside the tree", async () => {
    async function Details() {
      await new Promise<void>((resolve) => setTimeout(resolve, 10));
      return <p>Async run details</p>;
    }
    const html = await renderEmail(<section><Details /></section>);
    expect(html).toContain("<p>Async run details</p>");
  });

  it("HTML-escapes text and attribute values", async () => {
    const value = `A & B <tag> "quoted" 'single'`;
    const html = await renderEmail(<p title={value}>{value}</p>);
    const escaped = "A &amp; B &lt;tag&gt; &quot;quoted&quot; &#x27;single&#x27;";
    expect(html).toContain(`<p title="${escaped}">${escaped}</p>`);
  });
});
