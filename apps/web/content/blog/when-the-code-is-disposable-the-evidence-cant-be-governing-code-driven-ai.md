---
title: 'When the code is disposable, the evidence can''t be: governing code-driven AI'
description: >-
  Frontier models now write illustrations, game assets, and even protein designs
  as code. That shift makes run bundles, cost telemetry, and human-in-the-loop
  gates more important, not less.
date: '2026-11-30T14:10:13.351Z'
tags:
  - run-bundles
  - agent-observability
  - ai-governance
  - cost-telemetry
  - human-in-the-loop
author: LLM Workbench
---
This week's releases share a theme that matters for anyone building audit-ready AI systems: the most capable models are increasingly producing *code* as their primary output, and that code is where the real work — and the real risk — now lives. When a model's deliverable is a script, an SVG, a harness invocation, or a protein sequence derived through reasoning, the artifact you need to govern is no longer a chat transcript. It's a run bundle.

## Code-driven output changes what you need to capture

Simon Willison's argument that [code-driven AI illustrations are more useful than images from dedicated image models](https://simonwillison.net/2026/Nov/28/code-driven-ai-illustrations/) is a clean statement of the trend. Text-output LLMs like Gemini 4 Neon, Claude Opus 5.5, and GPT-6 Astra now produce editable SVGs, HTML/CSS, Blender scripts, and game assets by writing code rather than emitting flat bitmaps. Willison frames this as a variant of the bitter lesson: he expected specialist image models to be necessary, and instead the general models kept getting capable enough to handle visual design through code.

That has a direct consequence for observability. A bitmap is a terminal artifact — you inspect it and move on. Generated code is a *process*: it executes, it can be re-run, it can be edited by the model across turns. Willison even notes that in AI Studio the models couldn't "spot visual mistakes without assistance" because SVGs weren't rendered, so iteration depended on feeding results back. Every one of those turns is a decision point. If you're accountable for the output, you need to capture not just the final SVG but the prompt chain, the intermediate renders, the web searches the model ran to find facts (the kākāpō population numbers it pulled were real and verified), and the edits applied. That's a run bundle: an immutable record of inputs, intermediate steps, tool calls, and outputs that someone can replay and contest later.

## 'Coding is solved' is an argument for more governance, not less

Willison's [appearance on Lenny's Podcast](https://simonwillison.net/2026/Nov/29/lennys-podcast/) sharpens the organizational stakes. His claim is that the one skill fading away is typing out the code, while judgment — "what's a good idea to build, what are the trade-offs... how do you make sure it's performant and secure" — remains the work of engineers. He also flags prompt injection as "the Challenger disaster that didn't happen" and observes that "agents don't have agency."

Read that together: if the generation of code is cheap and fast, the scarce, accountable activity is review and the evidence that review happened. When an engineer is operating agents rather than typing, the audit trail *is* the artifact of their judgment. Model-agnostic tracing — capturing the same bundle structure whether the output came from Gemini, Claude, or GPT-6 — keeps that evidence consistent as teams swap models, which they will, given how fast this list of new releases turns over.

## Agents reaching into the real world raise the bar

The stakes climb sharply when generated code stops producing posters and starts producing physical or scientific claims. OpenAI reports that [GPT-6 models demonstrate intrinsic protein-design capabilities](https://openai.com/index/gpt-6-models-demonstrate-intrinsic-protein-design-capabilities), designing structures and sequences "using reasoning and code," with lab tests finding evidence of binding across five targets. Two amateur astronomers used Codex and Astra to [search for distant planets](https://openai.com/index/searching-for-distant-planets-with-astra) in public NASA Kepler and TESS data. Google DeepMind described using [agent teams and formal verification to find faster quantum algorithms](https://deepmind.google/blog/finding-faster-quantum-algorithms-with-agents-and-formal-verification/) and [Mass Spec Skills for Google Antigravity](https://deepmind.google/blog/interpreting-mass-spectra-with-google-antigravity/) to interpret tandem mass spectra.

Notice what the DeepMind quantum work added: *formal verification*. That's a human-in-the-loop gate expressed in machinery — the agent proposes, and a verifier confirms before the result is trusted. When model output feeds wet-lab experiments or scientific conclusions, you cannot treat the reasoning as a black box. You need the bundle that shows which code ran, what the verifier returned, and who signed off. These are exactly the cases where replayable, contestable records stop being a compliance nicety and become the difference between a reproducible result and an unfalsifiable one.

## Tool sprawl and cost telemetry

Google's [Tool Retrieval in the Gemini API](https://blog.google/innovation-and-ai/technology/developers-tools/gemini-api-tool-retrieval/) lets agents reach "hundreds of tools while using fewer tokens." That's a genuine efficiency win, but it also hides which tools an agent actually selected behind a retrieval layer. From a governance standpoint, dynamic tool selection is another place where the run bundle earns its keep: you want to record which tools were retrieved, which were invoked, and what they returned, or your trace has a gap precisely where the agent made its most consequential choices.

Cost telemetry rides alongside. [Gemini 4 Neon](https://deepmind.google/blog/introducing-gemini-4-neon/) and the broader frontier lineup make multi-turn, multi-tool iteration cheap enough to do casually — Willison's poster took several rounds of refinement. Cheap per-call pricing plus agents that happily loop means spend accrues in ways that are invisible without per-run token and cost accounting attached to the bundle. The economics that make code-driven generation attractive are the same economics that make untracked cost a real line item.

## From fan experiences to the edge, the pattern holds

The consumer and edge stories round out the picture. Google's work to [power Golden State fan experiences](https://blog.google/products-and-platforms/products/gemini/gemini-golden-state/) and its [more tailored Search that connects Wallet, Drive, and the Gemini app](https://blog.google/products-and-platforms/products/search/google-search-personal-intelligence-apps/) both put agentic systems in front of personal data, where human-in-the-loop consent and traceable data access are the whole game. OpenAI's customer story on how [Intentful uses dots](https://openai.com/business/customer-stories/intentful-dots) describes an agent that "proactively" flags messages and resolves issues — proactive action is exactly what you most want a replayable record of. And the infrastructure keeps getting more diverse: NVIDIA's [AutoFA for targeted AI improvement](https://huggingface.co/blog/nvidia/autofa), Arm's [Edge AI in wonderland](https://huggingface.co/blog/Arm/edge-ai-in-wonderland), and Hugging Face's [Trainium3 video generation with LTX-2.5](https://huggingface.co/blog/video-trainium3) all point to workloads spreading across hardware and vendors. Even tooling like [sqlite-utils 4.2.2](https://simonwillison.net/2026/Nov/29/sqlite-utils/) reminds us that run bundles are, at bottom, structured data — and structured data is something we already know how to store, query, and audit.

## The takeaway

When code is the output and the code is disposable, the durable thing left is the evidence: what the model was asked, what it generated, which tools and verifiers it touched, what it cost, and who approved it. Model-agnostic tracing, human-in-the-loop gates, cost telemetry, and audit-ready run bundles aren't overhead for this new wave of code-generating, world-touching agents. They're the only way to keep the judgment — the part Willison says isn't going away — connected to the work the agents are now doing on our behalf.
## Sources

- [AutoFA: Towards Targeted AI Improvement](https://huggingface.co/blog/nvidia/autofa) — Hugging Face
- [Edge AI in wonderland](https://huggingface.co/blog/Arm/edge-ai-in-wonderland) — Hugging Face
- [Lenny's Podcast: Coding is solved—now what do we do? - Simon Willison](https://simonwillison.net/2026/Nov/29/lennys-podcast/) — Simon Willison
- [sqlite-utils 4.2.2](https://simonwillison.net/2026/Nov/29/sqlite-utils/) — Simon Willison
- [Code-driven AI illustrations are more useful than images from dedicated image models](https://simonwillison.net/2026/Nov/28/code-driven-ai-illustrations/) — Simon Willison
- [Taking Trainium3 to the Track: Generating Videos with LTX-2.5](https://huggingface.co/blog/video-trainium3) — Hugging Face
- [How Gemini is changing the game for Golden State's organization and fans.](https://blog.google/products-and-platforms/products/gemini/gemini-golden-state/) — Google AI
- [From spectrum to structure: Identifying molecules with Mass Spec Skills for Google Antigravity](https://deepmind.google/blog/interpreting-mass-spectra-with-google-antigravity/) — Google DeepMind
- [GPT-6 models demonstrate intrinsic protein-design capabilities](https://openai.com/index/gpt-6-models-demonstrate-intrinsic-protein-design-capabilities) — OpenAI
- [Searching for distant planets with Astra](https://openai.com/index/searching-for-distant-planets-with-astra) — OpenAI
- [How Intentful uses dots to make more time for growth](https://openai.com/business/customer-stories/intentful-dots) — OpenAI
- [A more tailored Google Search that’s uniquely yours](https://blog.google/products-and-platforms/products/search/google-search-personal-intelligence-apps/) — Google AI
- [Finding faster quantum algorithms with agents and formal verification](https://deepmind.google/blog/finding-faster-quantum-algorithms-with-agents-and-formal-verification/) — Google DeepMind
- [Introducing Tool Retrieval in the Gemini API](https://blog.google/innovation-and-ai/technology/developers-tools/gemini-api-tool-retrieval/) — Google AI
- [Introducing Gemini 4 Neon](https://deepmind.google/blog/introducing-gemini-4-neon/) — Google DeepMind
