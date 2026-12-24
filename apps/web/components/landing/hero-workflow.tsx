import type { CSSProperties } from "react";

const STEPS = [
  { id: "setCircuits", note: "auto", done: "completed", start: 0 },
  { id: "power", note: "human gate", done: "approved", start: 1.8 },
  { id: "launch", note: "human gate", done: "completed", start: 4.8 },
] as const;

const TRACE = [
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
] as const;

const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

export function HeroWorkflow() {
  return (
    <figure className="m-0 grid w-full gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]/40 p-3 shadow-[0_30px_80px_-40px_oklch(0.65_0.18_260/0.6)] backdrop-blur md:grid-cols-[1fr_1.15fr] lg:h-full">
      <figcaption className="sr-only">
        Example run: setCircuits completes, a human approves the power step, and launch completes. Each action is recorded in a trace.
      </figcaption>
      <ol aria-hidden="true" className="flex list-none flex-col justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]/70 p-4">
        {STEPS.map((step, i) => (
          <li key={step.id}>
            {i > 0 ? <span className="mx-auto block h-7 w-px bg-cyan-400/40 lg:h-12" /> : null}
            <span className="hero-step flex flex-col gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2.5" style={delay(step.start)}>
              <span className="text-sm font-semibold">{step.id}</span>
              <span className="flex justify-between gap-2 font-mono text-[10.5px] text-[var(--color-muted-foreground)]"><span>{step.note}</span><span>{step.done}</span></span>
            </span>
          </li>
        ))}
      </ol>
      <div aria-hidden="true" className="flex min-w-0 flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]/90 p-3 font-mono text-[10.5px]">
        <p className="mb-1 flex justify-between uppercase tracking-wider text-[var(--color-muted-foreground)]"><span>trace</span><span className="rounded bg-emerald-500/15 px-1 text-emerald-700 dark:text-emerald-300">example</span></p>
        <ol className="flex flex-1 list-none flex-col justify-end">
          {TRACE.map(([label, meta], i) => (
            <li key={label} className="hero-trace flex flex-wrap justify-between gap-x-2 gap-y-1 border-b border-dashed border-[var(--color-border)] py-1.5 last:border-b-0" style={delay(i * 0.6)}>
              <span className="min-w-0 hyphens-none">{label}</span><span className="ml-auto min-w-0 text-right text-[var(--color-muted-foreground)]">{meta}</span>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}
