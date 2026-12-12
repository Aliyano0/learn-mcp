// A DELIBERATELY BAD tool, for comparison only. It is NOT imported by
// src/index.ts, so it is never registered or deployed. COMPARISON.md explains
// what is wrong with it. Do not copy this style.
import type { McpServer } from "@modelcontextprotocol/server";
import { env } from "cloudflare:workers";
import { z } from "zod";

export function registerBadTool(server: McpServer): void {
	server.registerTool(
		// Vague name: "do what?" "data of what?" The model has to guess.
		"data",
		{
			// No description at all, so the model can't tell when to use it.
			// Loose schema: every field optional, `any` shapes, no limits, no enum.
			inputSchema: z.object({
				action: z.string().optional(),
				id: z.string().optional(),
				stuff: z.any().optional(),
			}),
			// No outputSchema, no annotations: clients can't tell whether this
			// reads, writes or deletes, so they can't warn before it deletes.
		},
		async ({ action, id, stuff }) => {
			if (action === "delete") {
				// Deletes with no check that the note exists and no confirmation hint.
				await env.NOTES.delete(`note:${id}`);
				return { content: [{ type: "text", text: "ok" }] };
			}
			if (action === "save") {
				// Any id from the model, any size, any shape, and it overwrites silently.
				await env.NOTES.put(`note:${id}`, JSON.stringify(stuff));
				return { content: [{ type: "text", text: "ok" }] };
			}
			// Throws an opaque error for everything else, instead of saying what to do next.
			throw new Error("bad");
		},
	);
}
