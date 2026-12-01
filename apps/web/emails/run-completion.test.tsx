import { createRequire } from "node:module";
import { render } from "@react-email/render";
import { describe, expect, it } from "vitest";
import { RunCompletionExamples } from "../lib/notifications/__fixtures__/run-completion.fixture";

// Resolve from Resend's entry point, just as its optional renderer import does.
// This exercises the root renderer (2.2.0), separately from web's 2.3.1 import.
const require = createRequire(import.meta.url);
const resendRequire = createRequire(require.resolve("resend"));
const { render: renderForResend } = resendRequire(
  resendRequire.resolve("@react-email/render"),
) as typeof import("@react-email/render");

describe("run-completion email HTML compatibility", () => {
  for (const [status, Example] of Object.entries(RunCompletionExamples)) {
    for (const [renderer, renderEmail] of [
      ["web", render],
      ["Resend", renderForResend],
    ] as const) {
      it(`preserves the original ${status} HTML through ${renderer}`, async () => {
        const html = await renderEmail(Example());
        expect(html).toBe(await render(Example()));
        await expect(html).toMatchFileSnapshot(
          `./__snapshots__/run-completion.${status}.html`,
        );
      });
    }
  }
});
