---
title: 'When Astra writes C++ to make a video, who checks its work?'
description: >-
  GPT-6.3 Astra builds videos from code, agents record their own screencasts,
  and SynthID verifies provenance. Here's why each of these needs audit-ready
  run bundles, HITL gates, and cost telemetry.
date: '2026-12-14T14:11:00.007Z'
tags:
  - agent-observability
  - run-bundles
  - ai-governance
  - human-in-the-loop
  - cost-telemetry
author: LLM Workbench
---
This week's AI news has a common thread that's easy to miss if you only read the demos: the artifacts models now produce are getting more elaborate, more opaque, and more expensive—exactly the conditions under which an evidence layer stops being optional.

## A model that builds, not generates

OpenAI's [GPT-6.3 Astra](https://openai.com/index/introducing-gpt-6-3-astra) landed as a flagship "for your hardest work," and within 48 hours the standout capability turned out to be video and 3D. The catch is *how* Astra does it. As Simon Willison [documented in detail](https://simonwillison.net/2026/Dec/13/astra-is-a-beast/), Astra didn't render a video directly—it generated reference images, then wrote a custom animation engine: 1,635 lines of C++, 660 of Python, and 158 of JavaScript, complete with a fluid simulation for tears, a code-generated coin shower, speech synthesis via CMU Flite, and a FluidSynth musical score.

That is a staggering amount of machinery to produce a 30-second video. And it surfaces the governance problem immediately: the output you review (a video) is many layers removed from the work the agent actually did (a multi-language build pipeline). If you're accountable for what shipped, the video tells you almost nothing. You need the C++, the image prompts, the build scripts, and the reasoning trace that chose them.

Worse, Willison found the ChatGPT memory feature had silently injected personal context—"an alarmingly long list of other pieces of personal context"—into the conversation, steering the output (a pelican on a bicycle) without him asking. That is precisely the kind of invisible input mutation that makes post-hoc review impossible unless it was captured at the time. A run bundle that records the full prompt context, injected memory included, is the only way to explain *why* an agent did something surprising after the fact.

## Agents recording their own work is a feature, not a flex

On the same day, Willison shipped [`shot-scraper video`](https://simonwillison.net/2026/Dec/13/shot-scraper-video/), a command designed so that agents can describe a sequence of browser actions in YAML and record a video of the result—after first reading the `--help` output to learn the syntax. The framing is explicitly "to help agents make videos of their work."

This is the agent-observability instinct made concrete. When an agent can demonstrate what it did—navigating a page, clicking through a flow, producing a result—you move from trusting a summary to inspecting evidence. But a screencast is a presentation layer, not an audit trail. It shows the happy path the agent chose to record. The run bundle underneath should pair that video with the deterministic inputs: the YAML, the model, the tool calls, the exit state. Video is great for humans; structured, replayable records are what survive an audit.

Astra's own "explainer video" of how it built the animation is the same pattern at a higher level: an agent narrating its own process. Useful, charming, and absolutely not a substitute for the source artifacts it pushed to a [GitHub repository](https://github.com/simonw/zero-likes). The repo is the evidence; the explainer is the pitch.

## Provenance is converging on standards

Google's [updated SynthID Detector](https://blog.google/innovation-and-ai/technology/ai/new-updates-to-synthid-detector/) now checks C2PA Content Credentials and ships a Verify AI API. This matters directly to the Astra story: when a model fabricates hyper-real "triptych" images and animates them into viral-style slop, downstream consumers need a way to establish where media came from. Provenance checking is the public-facing half of governance; run bundles are the internal half. The same instinct—*prove the origin of this artifact*—applies whether you're a platform verifying a video or an enterprise explaining why an agent produced one.

## The human-in-the-loop model that actually works

The clearest governance success in this week's sources isn't a tool—it's a workflow. Mozilla reported finding [146 Firefox bugs in about three weeks](https://openai.com/business/customer-stories/mozilla-firefox-security) using GPT-6 Cyber, and the key sentence is the quiet one: "Its browser engineers assess the findings and review fixes before they reach users."

That is a human-in-the-loop gate done right. The model operates at a scale no team could match, and a human sits at the boundary where the work becomes consequential—before a fix reaches users. The model doesn't ship; it proposes. Engineers decide. For that gate to be defensible, each of those 146 findings needs an attached record: what was tested, what the model claimed, which human approved the fix, and when. Multiply Astra's code-generation habits across a security pipeline and you can see why the evidence per decision has to be structured, not narrated.

## Cost telemetry when agents default to "Ultra"

Willison noted he runs most Astra experiments in "Ultra" mode on the $200/month plan, observing that the 3x usage allowance for 6.3 versus 6.2 lets him default to the expensive setting and stay within budget. That's an honest, human-scale observation—and it's exactly the kind of judgment that breaks down in production. When an agent writes 2,400 lines of code across three languages, spins up image generation six times, and renders video to produce one deliverable, the cost per artifact is non-obvious and highly variable.

Model-agnostic cost telemetry—captured per run, attributed to the task that spent it—is what turns "I think I'm within budget" into a ledger you can reconcile. The more capable and autonomous the model, the more the economics hide inside a single friendly response.

## The common requirement

Pull these threads together and the pattern is consistent across every vendor:

- **Astra** builds elaborate artifacts via code, with silently injected context—capture the full inputs and source, or you can't explain the output.
- **shot-scraper video** lets agents show their work—pair the demo with a replayable record.
- **SynthID** standardizes provenance—internal run bundles are the same instinct applied to accountability.
- **Mozilla + GPT-6 Cyber** proves HITL gates scale—if each decision carries an audit record.
- **Ultra mode** shows cost is invisible by default—so telemetry has to be deliberate.

None of these capabilities is going away, and they're all getting more autonomous. The governance work is not to slow them down but to make their work legible: model-agnostic tracing of what ran, immutable run bundles of inputs and outputs, human gates at consequential boundaries, and cost telemetry attached to every artifact. When a model happily writes a C++ fluid simulation to animate a crying kitten, the question isn't whether it's impressive. It's whether, three weeks later, you can reconstruct exactly what it did and why—and prove it.

That's the layer LLM Workbench exists to provide.
## Sources

- [shot-scraper video, to help agents make videos of their work (Datasette Advent Day 13)](https://simonwillison.net/2026/Dec/13/shot-scraper-video/) — Simon Willison
- [GPT-6.3 Astra is a beast at video creation and 3D modeling](https://simonwillison.net/2026/Dec/13/astra-is-a-beast/) — Simon Willison
- [Sign in with Bluesky for Datasette, plus an introduction to Datasette permissions (Advent Day 12)](https://simonwillison.net/2026/Dec/12/sign-in-with-bluesky/) — Simon Willison
- [Introducing GPT‑6.3 Astra](https://openai.com/index/introducing-gpt-6-3-astra) — OpenAI
- [How Mozilla used GPT-6 Cyber to find 146 Firefox bugs](https://openai.com/business/customer-stories/mozilla-firefox-security) — OpenAI
- [Swarms, Solos, Messageboards, and Artifactory: When does it help to let a swarm talk?](https://huggingface.co/blog/training-swarms-part-2) — Hugging Face
- [Petabyte-scale streaming copy from Amazon S3 to Hugging Face Buckets](https://huggingface.co/blog/hf-s3ream) — Hugging Face
- [The Open Data Behind Nemotron Models](https://huggingface.co/blog/nvidia/open-data-behind-nemotron-models) — Hugging Face
- [New updates to SynthID Detector](https://blog.google/innovation-and-ai/technology/ai/new-updates-to-synthid-detector/) — Google AI
- [Playground is expanding to more countries and languages around the world.](https://blog.google/innovation-and-ai/technology/ai/playground-expansion/) — Google AI
- [Search Live adds new visual responses for your voice conversations.](https://blog.google/products-and-platforms/products/search/search-live-visual-responses-gemini-4-live/) — Google AI
- [Investing in San Francisco](https://openai.com/index/investing-in-san-francisco-housing) — OpenAI
