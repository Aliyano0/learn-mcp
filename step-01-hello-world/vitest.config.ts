import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [
		cloudflareTest({
			// Reuse the Worker's own config so tests run the real entry point.
			wrangler: { configPath: "./wrangler.jsonc" },
		}),
	],
});
