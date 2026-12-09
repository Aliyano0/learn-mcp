import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// Sends one tools/call request straight to the Worker's /mcp endpoint.
// Under the 2026-07-28 spec there is no handshake: each request carries
// the protocol version and client info in _meta.
async function callTool(id: number, name: string, args: Record<string, unknown>) {
	const response = await exports.default.fetch("https://example.com/mcp", {
		method: "POST",
		headers: {
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			"mcp-protocol-version": "2026-07-28",
			// The 2026-07-28 spec mirrors the method and tool name in headers.
			"mcp-method": "tools/call",
			"mcp-name": name,
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method: "tools/call",
			params: {
				name,
				arguments: args,
				_meta: {
					"io.modelcontextprotocol/protocolVersion": "2026-07-28",
					"io.modelcontextprotocol/clientInfo": { name: "test-client", version: "1.0.0" },
					"io.modelcontextprotocol/clientCapabilities": {},
				},
			},
		}),
	});
	const text = await response.text();
	expect(response.status, text).toBe(200);
	// The reply is plain JSON or one SSE "data:" line, depending on the handler.
	const json = text.trimStart().startsWith("{")
		? text
		: text
				.split("\n")
				.find((line) => line.startsWith("data:"))!
				.slice(5);
	return JSON.parse(json);
}

describe("stateless server", () => {
	it("answers 20 concurrent greet calls, each with its own name", async () => {
		const names = Array.from({ length: 20 }, (_, i) => `Person${i}-${"x".repeat(i)}`);
		const replies = await Promise.all(names.map((name, i) => callTool(i + 1, "greet", { name })));

		replies.forEach((reply, i) => {
			expect(reply.id).toBe(i + 1);
			expect(reply.result.isError).not.toBe(true);
			expect(reply.result.content[0].text).toContain(names[i]);
			expect(reply.result.structuredContent.greeting).toContain(names[i]);
			// No other caller's name may appear.
			names.forEach((other, j) => {
				if (j !== i && !names[i].includes(other)) {
					expect(reply.result.content[0].text).not.toContain(other + "!");
				}
			});
		});
	});

	it("returns a recoverable error for an unknown time zone", async () => {
		const reply = await callTool(100, "get_time", { timezone: "Mars/Olympus" });
		expect(reply.result.isError).toBe(true);
		expect(reply.result.content[0].text).toContain("IANA");
	});

	it("defaults get_time to UTC", async () => {
		const reply = await callTool(101, "get_time", {});
		expect(reply.result.isError).not.toBe(true);
		expect(reply.result.structuredContent.timezone).toBe("UTC");
	});
});
