# Why the good tools get called correctly more often

`src/bad_tools.ts` is one deliberately bad tool (`data`). It is never registered. The four real tools in `src/index.ts` (`list_notes`, `get_note`, `create_note`, `delete_note`) fix every problem below. A model sees only names, descriptions and schemas, so those are the whole "user interface" of a tool.

| | Bad (`data`) | Good (the four tools) | Why it matters |
| --- | --- | --- | --- |
| Name | `data` says nothing | A verb and a noun: `create_note`, `delete_note` | The model picks a tool first by name. Four clear names beat one name that hides four jobs. |
| Description | None | Starts from the user's words ("Show my saved notes", "Save a new note") and says when to use it and when not to | The model matches the user's request to the description. No description means a guess. |
| One job | One tool, an `action` string (`"save"`, `"delete"`, anything) | One tool per job | The model can't know the valid `action` values, so it invents them. |
| Input schema | Every field optional, `stuff: any`, no limits | Required fields, `min`/`max` lengths, an id pattern, an enum for `category`, a `limit` with a default | A tight schema rejects a bad call before it runs and tells the model exactly what was wrong. |
| Ids | Whatever string the model sends | Server-made, checked by a regex | The model can't point a call at a different key or a whole prefix. |
| Output | Just `"ok"` | `structuredContent` with an `outputSchema`, plus a short text summary | The model (and any widget) can read the result without parsing prose. |
| Annotations | None | `readOnlyHint`, `destructiveHint`, `idempotentHint` set per tool | A client can skip a confirmation for reads and ask before `delete_note`. |
| Errors | Throws `"bad"` | `isError: true` and "Call list_notes to see the ids, then retry" | The model can recover on its own instead of giving up or looping. |
| Safety | Deletes and overwrites silently | `create_note` never overwrites; `delete_note` checks the note exists and says it is permanent | A mistake costs less, and the client knows which calls are risky. |

## Try it yourself

Connect the server to Claude, then ask: "What notes do I have?", "Save a note called Standup with today's plan", and "Delete the Standup note". Write down which tool Claude chose each time. Then swap `registerBadTool` in for the real tools on a scratch branch and ask the same three questions. What changes, and why?
