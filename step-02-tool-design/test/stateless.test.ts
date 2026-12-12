import { describe, expect, it } from "vitest";
import { call } from "./helpers";

// The server keeps nothing in memory, so many parallel callers must each get
// their own answer back, and every note must land in KV.
describe("stateless server", () => {
	it("handles 20 concurrent create_note calls, each with its own title", async () => {
		const titles = Array.from({ length: 20 }, (_, i) => `Concurrent-${i}`);
		const results = await Promise.all(
			titles.map((title, i) => call(i + 1, "create_note", { title, body: `body for ${title}` })),
		);

		const ids = new Set<string>();
		results.forEach((result, i) => {
			expect(result.isError).not.toBe(true);
			expect(result.structuredContent.title).toBe(titles[i]);
			ids.add(result.structuredContent.id);
		});
		expect(ids.size).toBe(20);

		// Each saved note reads back as the one that was created.
		const reads = await Promise.all(
			results.map((r, i) => call(100 + i, "get_note", { id: r.structuredContent.id })),
		);
		reads.forEach((read, i) => expect(read.structuredContent.body).toBe(`body for ${titles[i]}`));
	});
});
