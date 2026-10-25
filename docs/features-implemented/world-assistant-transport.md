# World assistant transport

One admin-only chat call, over Haystack, to prove the configured Ollama
provider before conversations, tools and permissions exist.

## What it does

- `POST /api/agents/chat` accepts `{"messages": [{"role", "content"}, ...]}`
  and returns `{"model", "content"}`.
- Only an admin can call it. There is no stored history and no world context,
  so it cannot read or change campaign content.
- A deployment without `agents.ollama` answers `503` with a clear refusal. An
  unreachable or slow provider is `503`; a provider refusal or an unusable
  answer is `502`.

## How it is built

- `src/backend/agents/client.py` wraps Haystack's `OpenAIChatGenerator`.
  Ollama exposes the OpenAI chat protocol at `<base>/v1` on both the local
  daemon and the hosted service.
- Credentials are passed explicitly through `api_key`; the process environment
  is not mutated. A local daemon receives a placeholder key that it ignores,
  because the OpenAI client requires one.
- The configured address is validated as plain `http(s)` with no credentials,
  query or fragment. The `/v1` suffix is added unless already present.
- `dependencies.get_assistant` builds the generator per request and closes it
  afterwards. Message roles are mapped to Haystack `ChatMessage` objects;
  OpenAI connection errors and status errors map to the HTTP errors above.
- Configuration is `agents.ollama` with `base_url`, `model`,
  `timeout_seconds` and `api_key`. The key comes from
  `AGENTS__OLLAMA__API_KEY`; it is not written to YAML, logs or responses.
- Dependencies: `haystack-ai` and `openai` (the generator's client).
  `ollama-haystack` is not used.

## Verification

- `harness agent ask "..."` sends one question through the same client and
  prints the answer; `--system` adds an instruction and `--json` prints model
  and content.
- `harness agent chat` keeps an in-memory conversation and sends each turn with
  the previous ones; `exit` ends it, `/reset` clears the history. It is the
  manual check that does not need a browser or login.
- Unit tests cover message mapping, address validation, key/config handoff and
  error mapping. Integration tests cover admin-only access, the `503` refusal,
  request validation and the reply shape.
- Live checks on 2026-10-25 against `https://ollama.com/v1` with `gemma4:31b`
  returned answers; the chat retained the previous turn and `/reset` cleared it.

## Limits

- No conversation persistence, tools, world permissions, streaming, token
  accounting, rate limits or spending budgets.
- One provider profile. There is no admin configuration screen and the model
  name is not checked against a catalog.
- The generator is built and closed per request. That is fine for a smoke call,
  not for throughput.
- A thinking model's reasoning text is not exposed; only the final text is
  returned.
- Nothing in the UI calls it yet.
