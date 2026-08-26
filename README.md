# Retell Replica

A from-scratch clone of [Retell AI](https://www.retellai.com/)'s conversational agent platform: a visual flow builder for designing voice/chat agents, backed by an LLM-driven runtime that routes conversations, generates responses, calls external APIs from the flow itself, and synthesizes speech.

Built to understand — and reproduce — how a production conversational-AI platform is actually put together: intent routing, tool/function calling, provider-agnostic LLM integration, and exporting a visual flow into a runnable agent schema.

## Why this exists

Most "chatbot" demos hardcode a single prompt and call it a day. This project instead models a conversation as a **graph of nodes** (conversation, function, transfer, end) connected by **LLM-evaluated transitions**, mirroring how tools like Retell AI, Voiceflow, and Vapi structure real agents. The goal was to implement the pieces that make that architecture non-trivial:

- Using an LLM as a *routing engine* (constrained JSON output, not free text) to pick the next node from a fixed set of valid IDs
- Executing arbitrary HTTP calls mid-conversation (function nodes) and feeding the response back into the flow's variables
- Keeping LLM response generation swappable across providers
- Exporting the internal flow representation into Retell AI's official Conversation Flow schema, so a flow built here can run on the real platform

## Architecture

```
React Flow Builder (retell-flow-builder/)
        │  build/test a flow visually; "Test Agent" chat panel
        ▼
POST /flow/execute  or  /voice/execute
        │
        ▼
flowEngine.getNextNode()
        │
        ├─ 1. LLM routing (llmRouterService) ─── picks nextNodeId from the
        │      current node's valid transitions, given globalPrompt +
        │      nodePrompt + user input. Constrained to JSON, temperature 0.
        │
        ├─ 2. Function nodes (functionExecutor) ─── executes the configured
        │      HTTP request (method/url/headers/query/body), extracts
        │      response fields into runtime variables for later nodes.
        │
        └─ 3. Response generation (llmResponseService / llmHelper*) ───
               generates the agent's reply for conversation nodes.
               Provider-agnostic: OpenAI (llmHelper.js) or Groq
               (llmHelper_groq.js) as a free fallback.
        │
        ▼
/voice/execute path also calls ttsService ─── OpenAI TTS, with a
        voice-ID mapping layer so Retell/ElevenLabs voice names
        (e.g. "11labs-Adrian") map onto available TTS voices.
        │
        ▼
exportService ─── transforms the flow into Retell AI's official
        Conversation Flow schema (GET /export/retell-official) or an
        internal schema (GET /export/retell), so a flow can be pushed
        to a real Retell AI agent via routes/agents.js (proxies
        api.retellai.com for agent/phone-number management).
```

## Features

- **Visual flow builder** (React) — drag-and-drop nodes, edit prompts per node, configure transitions, live "Test Agent" chat panel
- **LLM-based conversation routing** — next node is chosen by an LLM constrained to return one of the flow's actual transition IDs, not free-form text
- **Function-calling nodes** — configure an HTTP request (method, URL, headers, query params, body schema, response-variable extraction) that executes when the flow reaches that node; results are available to later nodes as variables
- **Provider-agnostic LLM layer** — OpenAI (`gpt-4o-mini`) and Groq (`llama-3.1-8b-instant`, free tier) response generators behind the same interface
- **Text-to-speech** — OpenAI TTS with a voice-alias mapping so flows authored with Retell/ElevenLabs voice IDs still resolve to a working voice
- **Retell AI interop** — export a flow to Retell's official Conversation Flow schema, and manage real Retell agents/phone numbers through a proxied API
- **Graceful degradation** — every LLM/TTS call falls back to a static node message on missing API key, timeout, or provider error, so the flow never breaks mid-conversation

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React, custom flow-canvas components (no external flow library) |
| Backend | Node.js, Express |
| LLM providers | OpenAI (`gpt-4o-mini`), Groq (`llama-3.1-8b-instant`) |
| TTS | OpenAI TTS (`tts-1`) |
| External integration | Retell AI REST API |

## Project structure

```
backend/
  server.js                    Express app entry point
  flowEngine.js                Loads flow.json, resolves node transitions
  llmHelper.js / llmHelper_groq.js   Response generation (OpenAI / Groq)
  routes/
    flow.js                    POST /flow/execute — text-based flow runtime
    voice.js                   POST /voice/execute — flow runtime + TTS
    agents.js                  Proxies Retell AI agent/phone-number APIs
    export.js                  Exports flow.json to Retell schema(s)
  services/
    llmRouterService.js        LLM-based next-node selection
    llmResponseService.js      Conversation-node reply generation
    functionExecutor.js        Executes function-node HTTP calls
    ttsService.js               Text-to-speech + voice ID mapping
    exportService.js            Flow → Retell schema transformation

retell-flow-builder/            React frontend (flow canvas, node panels, test chat)
docs/                           Feature-specific guides
```

## Running locally

Requires Node.js 18+.

```bash
# Backend
cd backend
npm install
cp .env.example .env   # add OPENAI_API_KEY and/or GROQ_API_KEY
npm run dev             # http://localhost:5003

# Frontend (separate terminal)
cd retell-flow-builder
npm install
npm start                # http://localhost:3000
```

The app works with no API keys set — LLM/TTS calls fall back to the flow's static node messages — but you'll need at least one of `OPENAI_API_KEY` or `GROQ_API_KEY` to see actual LLM-generated responses, and `RETELL_API_KEY` only if you want to sync with a real Retell AI account.

## Docs

- [docs/function-nodes.md](docs/function-nodes.md) — configuring function nodes to call external APIs from a flow

## Status / known limitations

This is a portfolio/learning project, not a production system:

- Single in-memory flow (`flow.json`) — no multi-tenant or persisted-per-user flows
- No automated test suite yet (a few manual scripts in `backend/test_*.js`)
- No real speech-to-text — `/voice/execute` takes text input and returns synthesized audio, it doesn't transcribe live audio
