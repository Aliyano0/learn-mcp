# Step 00: Readiness check notes

## Setup
- Node: v24.22.3
- npm: 11.19.1
- Git: 2.50.0.windows.1
- Wrangler: 4.171.1
- Fork: https://github.com/Aliyano0/learn-mcp (cloned with GitHub Desktop)
- Claude plan: Pro
- Claude project: local folder and fork added, "never commit or push" in the project instructions
- Skills: mcp-server-dev (build-mcp-server, build-mcp-app, build-mcpb) added under Claude plugins, skills

## The seven checks
For each check, write: passed or not yet, what you did, and what you would read if not passed.

1. Git and GitHub: Forked the repo and cloned my fork with GitHub Desktop. The commit, tag (step-00-done) and push are still to do, after this file is finished.
2. The terminal: Passed. Ran node, npm, git and wrangler version checks in PowerShell. $env:STOCKROOM_ENV set in one window was gone in a new window, because it only lives in that PowerShell process. To keep it for my user I would use [Environment]::SetEnvironmentVariable("STOCKROOM_ENV", "dev", "User").
3. Reading TypeScript: Passed. checkStock with quantity 2.5 returns ok: false with the "sku and a positive whole quantity are required" message, because Zod's int() rejects it at runtime (not a typecheck) and no request is sent. await waits for fetch's promise. A 404 returns ok: false, "Stock service answered 404".
4. HTTP, JSON and APIs: Passed. curl.exe -i on the GitHub repo API gave 200, content-type application/json; charset=utf-8, default_branch main. A missing repo gives 404 (GitHub also gives 404 for private repos you cannot see). An Authorization: Bearer header carries a token that proves who is calling.
5. SQL basics: Passed after one retry. The query returns one row, Karachi Foods | 500, because WHERE removes order 12 and GROUP BY folds Karachi Foods' two orders into one row. customers.id is the primary key (unique row id in its own table). orders.customer_id is the foreign key (must match an existing customers.id).
6. Keeping secrets safe: Passed after two retries. .gitignore ignores .dev.vars and .dev.vars.* but not .dev.vars.example, which is committed with placeholders. Locally a Worker reads .dev.vars. In production the secret is stored with wrangler secret put NEON_URL and read from env.NEON_URL (I first said .env and process.env, then wrangler secret list, which only lists names; the bootcamp uses no --env flag). If a real key is pushed to a public fork, revoke it and make a new one first, because deleting the commit does not undo copies already made.
7. Working with Claude in a Claude project: Passed. build-mcp-server answered: a remote streamable-HTTP MCP server on Cloudflare Workers, with no files edited. No commits were made by Claude. What I noticed: the cloud checkout can push to a claude/ branch, and only my instruction stops it, because an instruction is not a permission. Auto mode was on, so most commands ran without asking me.

## Reflection
- What I learned: I got to know and learn about Wrangler as I didn't use it before.
- What was hard and how I got past it: I wouldn't say wrangler was hard but it was just that I didn't know the wrangler commands so I had to search for it. And I am used to a Claude Code CLI environment so shifting to claude desktop was a bit confusing at first but now I am getting a grip on it.
- What I will learn next on my own: I will try to use Wrangler on my own to get a grip on it. And also run some SQL queries on playground.
