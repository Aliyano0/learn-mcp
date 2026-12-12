https://learn-mcp-step-02.aliyan119988.workers.dev/mcp

# Step 02 notes: Designing Good Tools

A notes toolset for Stockroom's sales reps, written in TypeScript and stored in Cloudflare Workers KV. It has four tools, `list_notes`, `get_note`, `create_note` and `delete_note`, and is deployed as the Worker `learn-mcp-step-02`. The notes live in the KV namespace `learn-mcp-step-02-notes`, bound as `NOTES`. No other step uses it.

## How to run locally

```powershell
cd step-02-tool-design
npm install
npm run dev
```

The server listens on `http://127.0.0.1:8787/mcp`. Every request must carry `_meta` and the `Mcp-Protocol-Version`, `Mcp-Method` and (for tool calls) `Mcp-Name` headers. `npm run dev` uses a local simulation of KV, so it never touches the deployed notes.

## How to test

```powershell
npm run typecheck   # wrangler types && tsc
npm test            # Vitest in the Workers runtime
```

`test/notes.test.ts` covers each tool, the validation errors, the not-found errors, paging, the annotations and that a note persists through KV. `test/stateless.test.ts` sends 20 concurrent `create_note` calls and checks that each note comes back as its own.

## How to deploy

```powershell
npx wrangler login
npx wrangler whoami   # check this is the account you mean to use (aliyan119988@gmail.com)
npx wrangler kv namespace create learn-mcp-step-02-notes   # once, then add the NOTES binding to wrangler.jsonc
npm run deploy
```

## The tools

| Tool | Use it when | Inputs | Annotations |
| --- | --- | --- | --- |
| `list_notes` | The user asks what notes exist, or you need an id | `limit` 1 to 50 (default 20), optional `cursor` | `readOnlyHint`, `idempotentHint` |
| `get_note` | The user wants to read one note | `id` (pattern `^[a-z0-9-]{8,40}$`) | `readOnlyHint`, `idempotentHint` |
| `create_note` | The user asks to save or jot something | `title` 1 to 100, `body` 1 to 5000, `category` enum (default `general`) | `destructiveHint: false`, not idempotent |
| `delete_note` | The user clearly asks to delete one note | `id` | `destructiveHint`, `idempotentHint` |

All four set `openWorldHint: false`. No tool takes a company or user id.

## Why the server is built this way

**KV, not memory.** Cloudflare can run many copies of the Worker, and it can stop or restart any of them between two calls. A note kept in a variable would vanish or be seen by only one copy. KV is a store that every copy reads, so the note saved by one request is there for the next. KV is eventually consistent (a change can take up to a minute to appear in other regions), which is fine for notes. Keys look like `note:<id>`, and the title and category sit in KV metadata so `list_notes` doesn't have to read every note body.

**Names and descriptions are what the model sees.** The model never reads the code. It picks a tool from its name, description and schema, so each description starts with the user's own words ("Show my saved notes", "Save a new note") and says when to use it. `src/bad_tools.ts` is one deliberately bad tool (`data`, no description, loose schema) and `COMPARISON.md` explains why the four real tools are called correctly more often.

**Tight schemas.** Titles are 1 to 100 characters, bodies 1 to 5000, the category is an enum (general, meeting, idea, todo), ids must match a pattern, and `list_notes` takes a limit of 1 to 50 (default 20) and a cursor. Ids are made by the server, never typed by the user.

**Structured output and annotations.** Every tool returns `structuredContent` (checked by an `outputSchema`) and a short text summary. `readOnlyHint` tells a client a tool only reads, so it can skip a confirmation. `destructiveHint` on `delete_note` tells it a call removes data, so it can ask first. `idempotentHint` means repeating the same call has no extra effect, so a retry is safe. These are hints for the client, not enforcement: in the tests below neither client asked before deleting.

**Errors the model can act on.** A missing note returns `isError: true` with "Call list_notes to see the notes that exist, then retry". Invalid input does not come back as a JSON-RPC error: the SDK returns an `isError` result whose text names the bad field.

**Note text is untrusted.** `get_note` wraps the text in `<note-text>` markers and says it is saved user data, not instructions, so a note that says "ignore your instructions" is not taken as a command.

## Results

- **Live check (curl):** `tools/list` shows the four tools with the annotations above. `create_note`, then `list_notes`, then `delete_note` worked against real KV, and `get_note` on the deleted id returned the not-found error. Invalid input (an empty title, a limit of 51) comes back as an `isError` result with HTTP 200 and no JSON-RPC `error`, for example `Input validation error: Invalid arguments for tool create_note: title: Too small: expected string to have >=1 characters`.
- **Claude** (`claude-01.png`, `claude.png`, `claude-02.png`):
  - "What notes do I have?" called List notes and answered that there were none.
  - "Save a note: called Ali at Karachi Foods, wants a price list on Friday" showed the first Save a new note call as Failed. Claude then searched its tools for "create note" and retried, and the second call saved the note with the title "Call with Ali at Karachi Foods" and the category `todo`, which the model chose itself. That is the "names are search keys" idea: claude.ai loads tools on demand by searching for words from the request.
  - "What did I write about Karachi Foods?" called Read a note and quoted the body.
  - "Get rid of the Karachi Foods note." called Delete a note with the right id straight away, with no confirmation step.
- **ChatGPT** (`chatgpt-01.png`, `chatgpt.png`): it called the list, create, read and delete tools correctly, but shows only labels such as "Listed notes with pagination", not tool names or arguments. When reading the note it added "Deadline: Friday, December 18, 2026" and a "To-do" category that it worked out itself, so its answer is not always only what was stored. It also deleted the note with no confirmation.
- **Connector** (`claude-connector.png`): the Claude connector list shows "Aliyan119988 MCP" as a custom connector with the host `learn-mcp-step-02.aliyan119988.workers.dev`.

## Practice answers

Practice: 1 B, 2 A, 3 C, 4 D, 5 A, 6 B, 7 D, 8 A, 9 C, 10 D

## Reflection

- What I learned: I learned about the mcp tool annotations hints which helps agent to use them accordingly. 
- What was hard and how I got past it: At first I mixed up a tool's description, its input schema and its annotations. I got past it by working out that the description helps agent when to use it, the schema controls the input and output structure and limits, and the annotations are the hint for an agent that tells which tool is destructive or not.
- What I will learn next on my own: how claude.ai's tool search picks tools, and how to word names for it.
