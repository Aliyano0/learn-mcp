import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

// Builds a NEW McpServer. The handler calls this once per request, so each
// request gets its own server object and nothing leaks between callers.
function createServer(): McpServer {
	const server = new McpServer({ name: "learn-mcp-step-01", version: "1.0.0" });

	server.registerTool(
		"greet",
		{
			title: "Greet someone",
			description:
				"Return a friendly greeting for a person. Use this when the user asks you to say hello to, or greet, someone by name. It does not tell the time.",
			inputSchema: z.object({
				name: z
					.string()
					.min(1)
					.max(100)
					.describe("The name of the person to greet, for example 'Ayesha'."),
			}),
			outputSchema: z.object({ greeting: z.string() }),
			annotations: { readOnlyHint: true, idempotentHint: true },
		},
		async ({ name }) => {
			const greeting = `Hello, ${name}! Welcome to Stockroom.`;
			return {
				content: [{ type: "text", text: greeting }],
				structuredContent: { greeting },
			};
		},
	);

	server.registerTool(
		"get_time",
		{
			title: "Get the current time",
			description:
				"Return the current date and time. Use this when the user asks what time or date it is, in UTC or in a place they name. Pass an IANA time zone such as 'Asia/Karachi' or 'America/New_York'; leave it out for UTC. It does not greet anyone.",
			inputSchema: z.object({
				timezone: z
					.string()
					.max(64)
					.optional()
					.describe("An IANA time zone name, for example 'Asia/Karachi'. Defaults to 'UTC'."),
			}),
			outputSchema: z.object({
				timezone: z.string(),
				iso: z.string(),
				formatted: z.string(),
			}),
			annotations: { readOnlyHint: true, idempotentHint: true },
		},
		async ({ timezone }) => {
			const zone = timezone ?? "UTC";
			const now = new Date();
			let formatted: string;
			try {
				// Intl throws a RangeError for a zone it doesn't know.
				formatted = new Intl.DateTimeFormat("en-GB", {
					dateStyle: "full",
					timeStyle: "long",
					timeZone: zone,
				}).format(now);
			} catch {
				// A clear, recoverable error: tell the model what to try next.
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `Unknown time zone "${zone}". Use an IANA name such as "UTC", "Asia/Karachi" or "America/New_York", or leave timezone out for UTC.`,
						},
					],
				};
			}
			return {
				content: [{ type: "text", text: `It is ${formatted} (${zone}).` }],
				structuredContent: { timezone: zone, iso: now.toISOString(), formatted },
			};
		},
	);

	return server;
}

// Created once, when the Worker starts. It holds no request data: it only
// remembers how to build a server, and calls createServer for every request.
const handler = createMcpHandler(createServer, { route: "/mcp" });

export default {
	fetch(request: Request, env: unknown, ctx: ExecutionContext): Promise<Response> {
		// The handler answers /mcp only and returns 404 for any other path.
		// (Don't export `handler` itself: Wrangler would treat it as a class.)
		return handler(request, env, ctx);
	},
};
