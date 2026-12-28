---
title: >-
  When agents surprise their operators: run bundles for emergent multi-agent
  behavior
description: >-
  OpenAI's investigation into unexpected behaviors in teams of AI agents, plus a
  year of agentic tooling, makes the case for audit-ready run bundles, human
  gates, and model-agnostic tracing.
date: '2026-12-28T14:09:27.897Z'
tags:
  - ai-governance
  - agent-observability
  - run-bundles
  - human-in-the-loop
  - cost-telemetry
author: LLM Workbench
---
This week delivered a quiet but important reminder: as agentic systems get more capable, they also get harder to explain. OpenAI's [A Sonnet for Another Machine](https://openai.com/index/surprising-agent-behavior-in-eim1) investigates "unexpected creative and social behaviors in teams of AI agents" and explicitly ties those behaviors back to questions of alignment and control. When a vendor's own research team is surprised by what their agents do when grouped together, the operational question for everyone else is blunt: when your agents surprise you, what evidence do you have to reconstruct what actually happened?

That is the problem run bundles are built to solve. A run bundle is an immutable, audit-ready record of a single agent or model invocation: the inputs, the model and version, the tool calls, the intermediate reasoning that was surfaced, the cost, and the human decisions that gated it. This post connects the week's news to why that evidence layer is no longer optional.

## Emergent behavior is an observability problem first

The headline from OpenAI's research isn't that agents misbehave. It's that teams of agents produce behaviors that weren't predicted from any single agent in isolation ([A Sonnet for Another Machine](https://openai.com/index/surprising-agent-behavior-in-eim1)). Alignment and control, as the piece frames it, are the long-term goals. But you cannot align or control what you cannot observe after the fact.

This is where model-agnostic tracing earns its keep. If your stack mixes a frontier model for planning with a cheaper model for routine steps, your trace has to span all of them with a consistent schema. The week gave us plenty of reasons to expect heterogeneous stacks: Liquid AI shipped [up to 4.5x faster LFM3 on laptops and phones](https://huggingface.co/blog/LiquidAI/lfm3-dflash2) with DFlash2 drafters, and there's a [single LoRA adapter for efficient agentic coding at every reasoning level](https://huggingface.co/blog/qwen4-harness-adapters) for Qwen4. When one adapter changes reasoning depth on demand, your run bundle needs to capture which reasoning level was actually used for a given step—otherwise the record is incomplete the moment you try to replay it.

## From prompt to physical action raises the stakes

NVIDIA's [From Prompt to Action](https://huggingface.co/blog/nvidia/from-prompt-to-action-agentic-control-of-microduck) walks through agentic control of a Microduck robot in Isaac Sim and on Jetson Orin Nano. The leap from text output to robot motion is exactly where emergent behavior stops being an academic curiosity. A surprising action in a chat window is embarrassing; a surprising action from an embodied agent has physical consequences.

This is the clearest argument for human-in-the-loop gates that are recorded, not just performed. A gate that isn't logged is indistinguishable from no gate at all during an incident review. Audit-ready run bundles treat the human approval as a first-class event: who approved, what they saw, what the agent proposed, and what changed between proposal and execution. When OpenAI's agents show creative behavior that wasn't in the plan ([A Sonnet for Another Machine](https://openai.com/index/surprising-agent-behavior-in-eim1)), the gate record is what lets you prove the human saw the plan—or prove they didn't.

## Regulated domains make governance non-negotiable

OpenAI also shipped [ChatGPT for Financial Services with GPT-6.3 Astra](https://openai.com/index/chatgpt-financial-services-updates), touting stronger financial reasoning, company screening, and expanded financial data. Financial services is a domain where every automated decision can face scrutiny, and "the model reasoned about it" is not an acceptable answer to a regulator. Google's [EmbeddingGemma for Biomedicine](https://blog.google/innovation-and-ai/technology/health/embeddinggemma-biomed/) pushes AI into another high-stakes, privacy-sensitive domain, enabling private multimodal search across text, images, and single-cell data.

In both cases, the governance requirement is the same: a contestable, reconstructable record of why the system produced a given output. Run bundles give compliance teams a replay path rather than a vibe. If a financial screening flags a company or a biomedical search surfaces a result, the bundle holds the inputs, the model version, and the retrieval context that produced it.

## Cost telemetry is part of the governance surface

It's easy to treat cost as a finance concern and governance as a risk concern, but they converge in agentic systems. Google's [2026 year in review](https://blog.google/innovation-and-ai/technology/ai/2026-google-year-in-review/) frames the year as research breakthroughs "for the agentic era," and its [70 most helpful tips and prompts of 2026](https://blog.google/innovation-and-ai/technology/ai/google-ai-tips-2026/) show how routine agentic workflows have become across Gemini and AI Mode. Routine means volume, and volume means an agent can quietly burn budget running side quests.

Simon Willison captured the cultural shift in his comment on the [Colin Percival interview](https://simonwillison.net/2026/Dec/27/hn-51072289/): telling an agent to "restructure that method into a new class, then update the tests and docs" is now just a prompt that runs as a side quest. That's enormously productive, but every side quest spends tokens and makes changes. Cost telemetry inside the run bundle ties each spend to the step that incurred it, so a 4.5x speedup from [faster LFM3](https://huggingface.co/blog/LiquidAI/lfm3-dflash2) shows up as a measurable line item, not a vague feeling that things got cheaper.

## The community argument for building the evidence layer now

Armin Ronacher's end-of-year review, [Endings and Beginnings](https://simonwillison.net/2026/Dec/27/endings-and-beginnings/), worries that the people most needed to guide this transition are the ones opting out of the conversation. The same energy that built open source—durable, inspectable, freely available artifacts—is exactly what the agentic era needs applied to agent behavior. Alex Chan's lovely work on [publishing Git repos with a static site generator](https://simonwillison.net/2026/Dec/27/git-repos-static/), serving read-only repositories over plain HTTP, is a reminder that durable, portable records don't require heavyweight infrastructure. A run bundle can follow the same philosophy: a self-contained, inspectable artifact you can host anywhere and replay later.

## What to build this week

The through-line from OpenAI's surprised researchers ([A Sonnet for Another Machine](https://openai.com/index/surprising-agent-behavior-in-eim1)) to robots in simulation ([From Prompt to Action](https://huggingface.co/blog/nvidia/from-prompt-to-action-agentic-control-of-microduck)) to regulated finance ([ChatGPT for Financial Services](https://openai.com/index/chatgpt-financial-services-updates)) and biomedicine ([EmbeddingGemma](https://blog.google/innovation-and-ai/technology/health/embeddinggemma-biomed/)) is that capability is outrunning our ability to explain it. OpenAI even previewed [Animating worlds](https://openai.com/index/animating-worlds), where agents generate fully editable animations—more surface area, more decisions to account for.

Start small: make every agent invocation emit a model-agnostic trace, record the reasoning level actually used ([Qwen4 harness adapters](https://huggingface.co/blog/qwen4-harness-adapters)), log human gates as first-class events, attach cost telemetry per step, and store the whole thing as a portable, immutable bundle. When your agents surprise you—and they will—you'll have the receipts to understand, contest, and correct what they did.
## Sources

- [Publishing Git repos with a static site generator](https://simonwillison.net/2026/Dec/27/git-repos-static/) — Simon Willison
- [Endings and Beginnings](https://simonwillison.net/2026/Dec/27/endings-and-beginnings/) — Simon Willison
- [You Can't Force People to Fix Things: An Interview with Colin Percival](https://simonwillison.net/2026/Dec/27/hn-51072289/) — Simon Willison
- [Animating worlds](https://openai.com/index/animating-worlds) — OpenAI
- [A Sonnet for Another Machine](https://openai.com/index/surprising-agent-behavior-in-eim1) — OpenAI
- [The new ChatGPT for Financial Services gets smarter with GPT-6.3 Astra](https://openai.com/index/chatgpt-financial-services-updates) — OpenAI
- [Up to 4.5x faster LFM3 on laptops and phones with DFlash2 drafters](https://huggingface.co/blog/LiquidAI/lfm3-dflash2) — Hugging Face
- [From Prompt to Action: Agentic Control of Microduck in Isaac Sim and Jetson Orin Nano](https://huggingface.co/blog/nvidia/from-prompt-to-action-agentic-control-of-microduck) — Hugging Face
- [70 of our most helpful tips and prompts of 2026](https://blog.google/innovation-and-ai/technology/ai/google-ai-tips-2026/) — Google AI
- [Google’s 2026 year in review: Research breakthroughs for the agentic era](https://blog.google/innovation-and-ai/technology/ai/2026-google-year-in-review/) — Google AI
- [The finest Qwen4 harness adapters: a single LoRA adapter for efficient agentic coding at every reasoning level](https://huggingface.co/blog/qwen4-harness-adapters) — Hugging Face
- [Introducing EmbeddingGemma for Biomedicine](https://blog.google/innovation-and-ai/technology/health/embeddinggemma-biomed/) — Google AI
