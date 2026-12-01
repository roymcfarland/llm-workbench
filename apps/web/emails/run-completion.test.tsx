import { render } from "@react-email/render";
import { describe, expect, it } from "vitest";
import { RunCompletionExamples } from "../lib/notifications/__fixtures__/run-completion.fixture";

describe("run-completion email HTML compatibility", () => {
  for (const [status, Example] of Object.entries(RunCompletionExamples)) {
    it(`preserves the original ${status} HTML through web`, async () => {
      await expect(await render(Example())).toMatchFileSnapshot(
        `./__snapshots__/run-completion.${status}.html`,
      );
    });
  }
});
