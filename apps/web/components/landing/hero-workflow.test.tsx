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

  it("renders the complete engine trace as ordered label and value pairs", () => {
    const html = renderToStaticMarkup(<HeroWorkflow />);
    const rows = [...html.matchAll(/class="hero-trace[^>]*><span[^>]*>([^<]*)<\/span><span[^>]*>([^<]*)<\/span><\/li>/g)].map(
      ([, label, value]) => [label, value],
    );
    expect(rows).toEqual([
      ["step_started · setCircuits", ""],
      ["artifact_written · timeCircuits", "v1"],
      ["step_completed · setCircuits", "ok"],
      ["gate_resolved · power", "approved"],
      ["step_started · power", ""],
      ["model_io · claude-sonnet-4-5", "300ms · 270 tok · $0.0072"],
      ["artifact_written · powerPlan", "v1"],
      ["step_completed · power", "ok"],
      ["step_started · launch", ""],
      ["artifact_written · flightCard", "v1"],
      ["gate_requested · launch", "PAUSE_AFTER"],
      ["step_completed · launch", "ok"],
      ["gate_resolved · launch", "approved"],
      ["run_status_changed", "completed"],
    ]);
  });
});
