import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HeroWorkflow } from "./hero-workflow";

describe("HeroWorkflow", () => {
  it("renders the three ordered steps and an accessible example caption on the server", () => {
    const html = renderToStaticMarkup(<HeroWorkflow />);
    const cards = [...html.matchAll(/class="hero-step[^>]*>(.*?)<\/li>/g)].map(
      ([, card]) => card!.match(/font-semibold">([^<]+)/)?.[1],
    );
    expect(cards).toEqual(["setCircuits", "power", "launch"]);
    expect(html).toContain('<figcaption class="sr-only">Example run: setCircuits completes, a human approves the power step, and launch completes. Each action is recorded in a trace.</figcaption>');
    expect(html).toContain(">example</span>");
    expect(html).not.toContain(">live</span>");
  });
});
