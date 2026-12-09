https://learn-mcp-step-01.aliyan119988.workers.dev/mcp

# Step 01 notes: Hello World MCP server

A minimal remote MCP server on Cloudflare Workers, written in TypeScript. It has two tools, `greet` and `get_time`, and is deployed as the Worker `learn-mcp-step-01`.

## How to run locally

```powershell
cd step-01-hello-world
npm install
npm run dev
```

The server listens on `http://127.0.0.1:8787/mcp`. Under the 2026-07-28 spec every request must carry `_meta` (protocol version and client capabilities) and the `Mcp-Protocol-Version`, `Mcp-Method` and, for tool calls, `Mcp-Name` headers, or the server answers 400. The MCP Inspector and the AI apps send these for you. A hand-made curl call must send them itself.

## How to test

```powershell
npm run typecheck   # wrangler types && tsc
npm test            # Vitest in the Workers runtime
```

`test/stateless.test.ts` sends 20 concurrent `greet` calls with different names and checks that each reply contains its own name. It also checks that `get_time` defaults to UTC and that an unknown time zone gives a recoverable error.

## How to deploy

```powershell
npx wrangler login
npx wrangler whoami   # check this is the account you mean to use
npm run deploy
```

The MCP URL for clients is the `workers.dev` address printed by the deploy, followed by `/mcp`.

## Why the server is built this way

`createMcpHandler` is created once at module level, and it calls a factory that builds a new `McpServer` for every request. The Worker is shared and stateless: one instance answers many requests at once, and no session is kept between calls. A single shared `McpServer` would mix up one request's state with another's. Anything that must last between calls goes in a store (KV, D1, Neon or a Durable Object), never in memory.

## Results

- **Claude:** `greet` for "Aliyan" returned "Hello, Aliyan! Welcome to Stockroom." and `get_time` for Asia/Karachi returned the correct Karachi time. See `claude.png`.
- **ChatGPT:** both tools were called through the custom MCP server. See `chatgpt.png`. ChatGPT hides the tool request and response behind a plugin step, so the shot also includes its answer naming `greet` and `get_time`.

## Practice answers

Practice: 1. B. 2. D. 3. A. 4. C. 5. A. 6. C. 7. B. 8. D. 9. B. 10. C 

## Reflection

- What I learned: How mcp works and how does it get built.
- What was hard and how I got past it: I wouldn't say something was hard until now as I have worked with this stack previously just wrangler and mcp-server was new to me and after building the first step I get to know these as well. 
- What I will learn next on my own: I will try to make an mcp server for myself to make my workflow easy with AI Development.
