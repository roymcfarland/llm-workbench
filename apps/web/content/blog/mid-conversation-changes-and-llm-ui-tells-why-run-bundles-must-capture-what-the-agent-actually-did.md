---
title: >-
  Mid-conversation changes and LLM UI tells: why run bundles must capture what
  the agent actually did
description: >-
  This week's Gemini mid-conversation updates and the growing catalog of LLM UI
  smells both point to the same gap: AI stacks change state under you. Here's
  why audit-ready run bundles and model-agnostic tracing matter.
date: '2026-12-07T14:09:51.874Z'
tags:
  - run-bundles
  - agent-observability
  - ai-governance
  - model-agnostic-tracing
  - cost-telemetry
author: LLM Workbench
---
The news this week was not about a single dramatic model launch. It was about the quieter mechanics of how AI systems behave in flight: instructions that change mid-conversation, generated interfaces that carry tells you can audit, agents that analyze your data, and models that keep moving on-device and to the edge. Each of these developments makes the same argument from a different angle. If you cannot reconstruct what the system did, when it changed, and why, you cannot govern it. That reconstruction is exactly what a run bundle is for.

## State that changes under you

Google's announcement of [mid-conversation instructions in the Gemini API](https://blog.google/innovation-and-ai/technology/developers-tools/gemini-api-mid-conversation-updates/) is a genuinely useful feature: you can update system instructions and tools partway through a conversation while preserving your prompt cache. From a developer-experience standpoint, this removes friction. From a governance standpoint, it introduces a new class of question. If the system prompt and the available tools can mutate at turn seven of a twenty-turn session, then "the prompt" is no longer a single artifact. It is a timeline.

This is precisely the scenario audit-ready run bundles are built for. A run bundle should not record a single frozen prompt and a single tool list. It needs to capture the sequence of instruction and tool-set changes, timestamped, so that the behavior at any turn can be tied back to the configuration that was active at that moment. Without that, an investigator reviewing a bad output has no way to know whether the model misbehaved under the original instructions or under a mid-stream update that someone pushed live. The convenience of changing state under the user is only safe if the change is itself part of the evidence.

## Agents touching real data need visible work

The Datasette advent entries make the observability point concrete. The [Datasette Agent](https://simonwillison.net/2026/Dec/5/datasette-agent/) is an AI assistant that analyzes and explores data held in a SQLite database, and in the demo it even adds annotations to a chart to explain a gap in the visualized data. [Datasette Apps](https://simonwillison.net/2026/Dec/6/datasette-apps/) go further, running HTML and JavaScript applications inside a sandbox with controlled access to run queries against attached databases.

The sandbox and the controlled access are the right instincts, because they create a boundary you can reason about. But a boundary is not a record. When an agent queries your data, interprets it, and then renders a narrative explanation of an anomaly, the output is a chain of decisions: which queries ran, what they returned, how the agent interpreted the result, and what it chose to present. Agent observability means capturing that chain, not just the final chart. An annotation that explains a gap in the data is a claim, and claims that reach decision-makers deserve the same scrutiny as any other analytical output. The run bundle is where the queries, results, and the agent's reasoning get stapled together so the annotation can be checked rather than trusted.

## The audit pass, applied to the model's own output

Simon Willison's write-up of [LLM UI smells](https://simonwillison.net/2026/Dec/7/llm-ui-smells/) is a reminder that generated artifacts carry fingerprints. The piece catalogs the tells of model-generated interfaces: the monospace "eyebrow" subheadings, the "fingernail" cards, the performative marketing copy where every screen reads like an insecure startup landing page, and context leakage in copy where the model cannot resist adding "All files processed locally in your browser" to any file-input tool. What makes the Gist notable for governance is its design: it is meant to be pasted into an agent so the agent can run an audit pass over its own work, and Willison reports it caught something in one of his own projects he had not yet stamped out.

That is the human-in-the-loop gate pattern in miniature. The agent produces work, a second pass reviews the work against a checklist, and a human sees the result before it ships. The principle generalizes well beyond UI tells. Any editorial or safety checklist can be encoded, run as a gate, and recorded in the run bundle as evidence that the review happened, what it flagged, and what was resolved. The smells catalog happens to be about aesthetics, but the mechanism is the same one you want for correctness, security, and compliance.

## Why model-agnostic tracing is the only stable bet

The rest of the week underlines how fast the model layer churns. [Qwen 4](https://huggingface.co/blog/qwen4) pushes cutting-edge intelligence on-device, [Molmo 3](https://huggingface.co/blog/allenai/molmo3) brings 3D understanding and grounding to an open vision-language model, and [Ash](https://huggingface.co/blog/MultiverseComputingCAI/ash-a-compact-robot-model) is a compact physical-AI model built for the edge. Meanwhile OpenAI's [Codex is doing enterprise-scale work](https://openai.com/business/customer-stories/sierra-internal-ai-codex) at Sierra, Google DeepMind is shipping domain tools like [scientific data curation and citation verification in Antigravity](https://deepmind.google/blog/scientific-data-curation-citation-verification-with-google-antigravity/), [Mass Spec Skills for interpreting tandem mass spectra](https://deepmind.google/blog/interpreting-mass-spectra-with-google-antigravity/), and [CellGemma for predicting cell responses in cancer research](https://deepmind.google/blog/cellgemma-predicting-cell-responses-to-help-accelerate-cancer-research/).

That is on-device, edge, proprietary, open-weight, and domain-specialized models all in a single news cycle. No organization is going to standardize on one endpoint across that spread. The practical consequence is that your tracing and evidence layer has to be model-agnostic by construction. The run bundle format cannot assume a particular provider's log shape; it has to normalize prompts, tool calls, outputs, and the mid-conversation state changes described above into one audit trail regardless of whether the work ran on a frontier API or a model running locally on a device.

## Governance is not just about mistakes

Two more items round out the picture. OpenAI's [expansion of AI access for California public servants](https://openai.com/index/expanding-ai-access-california-government) brings ChatGPT Enterprise to state and local agencies with no monthly platform fee and discounted usage. Public-sector adoption at that scale is exactly the environment where cost telemetry and defensible records are non-negotiable: taxpayers are entitled to know what was spent and what decisions the tools informed. And the [joint OpenAI and Anthropic statement on advances in cryptography](https://openai.com/index/joint-statement-recent-advances-cryptography), which reports weaknesses in some online cryptography and backs faster adoption of NIST's post-quantum standards, is a reminder that the integrity of your evidence depends on the integrity of the primitives protecting it. A run bundle is only trustworthy if it cannot be quietly altered after the fact.

## The through-line

Mid-conversation updates, data agents, UI audit passes, churning models, and public-sector scale are not five separate stories. They are five pressures on the same requirement: capture what the system actually did, in a model-agnostic, tamper-evident, reviewable form, with human gates on the way out and cost telemetry attached. The features shipping this week make AI more capable and more fluid. Run bundles are how you keep that fluidity accountable.
## Sources

- [LLM UI Smells & How to Avoid Them](https://simonwillison.net/2026/Dec/7/llm-ui-smells/) — Simon Willison
- [Datasette Apps - build custom HTML+JS apps against your data in Datasette (Datasette Advent Day 6)](https://simonwillison.net/2026/Dec/6/datasette-apps/) — Simon Willison
- [Datasette Agent - an AI assistant for analyzing data in SQLite (Datasette Advent Day 5)](https://simonwillison.net/2026/Dec/5/datasette-agent/) — Simon Willison
- [Joint statement from OpenAI and Anthropic on recent advances in cryptography](https://openai.com/index/joint-statement-recent-advances-cryptography) — OpenAI
- [Expanding AI access for California’s public servants](https://openai.com/index/expanding-ai-access-california-government) — OpenAI
- [Ash: a leading Physical AI model built for the edge](https://huggingface.co/blog/MultiverseComputingCAI/ash-a-compact-robot-model) — Hugging Face
- [Sierra completes 3 months of work in 2 days with Codex](https://openai.com/business/customer-stories/sierra-internal-ai-codex) — OpenAI
- [Welcome Qwen 4: Cutting-edge intelligence on-device](https://huggingface.co/blog/qwen4) — Hugging Face
- [Introducing mid-conversation instructions in the Gemini API](https://blog.google/innovation-and-ai/technology/developers-tools/gemini-api-mid-conversation-updates/) — Google AI
- [The latest AI news we announced in November 2026](https://blog.google/innovation-and-ai/technology/ai/google-ai-updates-november-2026/) — Google AI
- [Molmo 3: Bringing 3D understanding and grounding to an open vision-language model](https://huggingface.co/blog/allenai/molmo3) — Hugging Face
- [3 Gemini holiday trends — and prompts to try](https://blog.google/innovation-and-ai/products/gemini-app/holiday-trends-tips-prompts-2026/) — Google AI
- [CellGemma: Predicting cell responses to help accelerate cancer research](https://deepmind.google/blog/cellgemma-predicting-cell-responses-to-help-accelerate-cancer-research/) — Google DeepMind
- [Accurate scientific data curation and citation verification with Google Antigravity](https://deepmind.google/blog/scientific-data-curation-citation-verification-with-google-antigravity/) — Google DeepMind
- [From spectrum to structure: Identifying molecules with Mass Spec Skills for Google Antigravity](https://deepmind.google/blog/interpreting-mass-spectra-with-google-antigravity/) — Google DeepMind
