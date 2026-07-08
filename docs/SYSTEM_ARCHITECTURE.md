# System Architecture
## AI Handoff Evaluator

---

## Overview

The AI Handoff Evaluator is a single page React application with no backend, no database, and no server side logic. All computation happens in the browser. The only external dependency is a single API call to Groq's inference endpoint, which is made directly from the client using the user's own API key.

This architectural choice is intentional and reflects the core philosophy of the project: **the value is in the framework, not the infrastructure.** A lightweight, dependency free design also makes the project easy to audit, easy to run locally, and easy to deploy anywhere.

---

## High Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        User's Browser                        │
│                                                             │
│  ┌──────────────┐    ┌───────────────────────────────────┐  │
│  │  API Key     │    │         React Application         │  │
│  │  (session    │───▶│                                   │  │
│  │   memory     │    │  Tab 1: Describe Task             │  │
│  │   only)      │    │  Tab 2: Review AI Scores          │  │
│  └──────────────┘    │  Tab 3: Handoff Plan              │  │
│                      └──────────────┬────────────────────┘  │
│                                     │                        │
│                          Single API call on                  │
│                          user action (analyze)               │
│                                     │                        │
└─────────────────────────────────────┼───────────────────────┘
                                      │
                                      ▼
                    ┌─────────────────────────────────┐
                    │     Groq Inference API          │
                    │  api.groq.com/openai/v1/...     │
                    │                                 │
                    │  Model: LLaMA 3.3 70B           │
                    │  Temperature: 0.3 (consistent)  │
                    │  Max tokens: 600                │
                    │  Response format: JSON          │
                    └─────────────────────────────────┘
```

---

## Data Flow

Understanding how data moves through the application is the clearest way to understand its architecture. There are three phases.

### Phase 1: Input

The user types a task description and their Groq API key into the first tab. Neither piece of data is stored anywhere persistent. Both live exclusively in React component state, which means they exist only for the lifetime of the browser session and are never written to localStorage, cookies, or any server.

### Phase 2: AI Analysis

When the user clicks "Analyze Task", the application constructs an API request to `https://api.groq.com/openai/v1/chat/completions`. The request contains two things: a carefully designed system prompt that instructs the LLM to behave as an expert AI product manager and return a strict JSON schema, and a user message containing the task description.

The LLM returns a JSON object with scores for all 12 dimensions (1–5 each), a 2 to 3 sentence rationale explaining its key scoring decisions, and a single "key risk" = the most important handoff concern for this specific task. The application strips any accidental markdown formatting from the response before parsing it as JSON, which makes the parsing robust even if the model adds code fences unexpectedly.

### Phase 3: Evaluation and Output

Once scores are loaded into React state, all subsequent computation is local and synchronous. The application averages the six ambiguity dimension scores into a single ambiguity number, and the six accountability dimension scores into a single accountability number. These two numbers are passed into a pure function (`getZone`) that applies the quadrant logic and returns the zone classification, description, and visual styling. A second pure function (`getProtocol`) maps the zone label to a specific, step by step handoff protocol.

The user can adjust any individual score before viewing the results. The re-computation is instant because it is just arithmetic on local state.

---

## Component Structure

The application is a single component (`App`) for simplicity and portability. This is a deliberate portfolio choice: a hiring manager or reviewer can read the entire application in one file without navigating imports. For a production system, the natural decomposition would be as follows.

```
App
├── ApiKeyInput          — Controlled input for Groq API key
├── TaskInput            — Textarea for task description
├── TabBar               — Navigation between the three steps
├── DimensionScorer      — Reusable scoring row for each dimension
│   ├── ScoreButton      — Individual 1–5 score button
│   └── ScoreDots        — Read only dot visualization of a score
├── AnalysisCard         — Displays AI rationale and key risk
├── ZoneBadge            — Visual classification result
├── ScoreSummary         — Ambiguity and Accountability score cards
├── HandoffProtocol      — Numbered list of protocol steps
└── DimensionBreakdown   — Sorted table of all scored dimensions
```

---

## The AI Prompt Design

For me, the system prompt is the core intellectual layer of the application. It is designed around three constraints that are worth explaining because they reflect real prompt engineering decisions.

**Strict JSON output.** The prompt explicitly instructs the model to return only a valid JSON object with no preamble, no explanation, and no markdown fences. This is enforced by the low temperature (0.3) and the system prompt instruction. The application also defensively strips fences before parsing, so it degrades gracefully if the model adds them anyway.

**Low temperature.** Temperature 0.3 is used rather than the default (1). Higher temperatures make language models more creative but less consistent. Useful for generative tasks, but harmful here where we want stable, reproducible scoring. A task described the same way twice should score approximately the same.

**Scoring anchors in the prompt.** The prompt defines the two ends of each scale explicitly: for ambiguity dimensions, 1 means "very clear/defined" and 5 means "very ambiguous/judgment-heavy". For accountability dimensions, 1 means "low stakes/reversible" and 5 means "high stakes/irreversible". Without these anchors, language models tend to cluster scores in the 2–4 range, producing undifferentiated results.

---

## Security Model

Because there is no backend, the security model is simple: the application handles no user data, no authentication, and no persistent storage. The only sensitive artifact is the Groq API key, which is:

- Never logged anywhere in the application code.
- Never sent to any server other than `api.groq.com`.
- Held only in React component state, which is cleared when the browser tab is closed.
- Transmitted to Groq over HTTPS in the `Authorization` header, which is the standard and correct pattern for bearer token authentication.

The application is safe to deploy as a static site on any CDN (Vercel, Netlify, GitHub Pages) because there is no server side secret to protect.

---

## Scalability Considerations

This application is intentionally not designed for scale. it is a portfolio demonstration, not a production product. However, it is worth noting how the architecture would evolve if it were:

A production version would move the Groq API call to a backend service (a simple Next.js API route or a Cloudflare Worker would work well). This would allow the API key to be held server side as a secret, removing the need for users to supply their own. It would also enable rate limiting, logging, and usage analytics.

A persistent version would add a database to store evaluation history, allow users to compare assessments over time, and build organizational benchmarks for example, "what does our team's average ambiguity score distribution look like across projects?"

A collaborative version would allow teams to score the same task independently and then aggregate their scores, surfacing disagreements as a valuable signal. Disagreements on dimension scores often reveal misaligned mental models about what a task actually involves, which is itself useful information.

---

## Design Decisions and Trade-offs

**No build step for the portfolio version.** The `.jsx` file is designed to run in environments like Claude Artifacts or CodeSandbox without a bundler. For local development, Vite is recommended because it has zero configuration for React JSX and starts in under a second.

**Inline CSS over a CSS framework.** Inline styles ensure the component is fully self contained with no external stylesheet dependencies. This makes it trivially portable. Copy the file anywhere and it works. The trade-off is verbosity in the style props, which is acceptable for a single component application.

**Groq over OpenAI.** Groq's free tier is sufficient for this use case and its API is OpenAI compatible, meaning the application can be switched to any OpenAI compatible provider (OpenAI, Together, Fireworks, Anthropic via adapter) by changing two lines: the base URL and the model name.

---

*System Architecture · AI Handoff Evaluator*
