import { exports } from "cloudflare:workers";
import { expect } from "vitest";

// Sends one tools/call request straight to the Worker's /mcp endpoint.
// Under the 2026-07-28 spec there is no handshake: each request carries
// the protocol version and client info in _meta, and the method and tool
// name are mirrored in Mcp-* headers.
export async function rpc(id: number, name: string, args: Record<string, unknown>) {
	const response = await exports.default.fetch("https://example.com/mcp", {
		method: "POST",
		headers: {
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			"mcp-protocol-version": "2026-07-28",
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

// Calls a tool and returns its result, failing the test on a protocol-level error.
export async function call(id: number, name: string, args: Record<string, unknown>) {
	const reply = await rpc(id, name, args);
	expect(reply.error, JSON.stringify(reply.error)).toBeUndefined();
	return reply.result;
}
