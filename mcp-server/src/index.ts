import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { SolvexApi } from "./api.js";
import { loadConfig } from "./config.js";
import { createServer } from "./server.js";

try {
  const api = new SolvexApi(loadConfig());
  const server = createServer(api);
  let closing = false;
  const close = async () => {
    if (closing) return;
    closing = true;
    await api.close();
    await server.close();
  };
  process.once("SIGINT", () => { void close(); });
  process.once("SIGTERM", () => { void close(); });
  process.stdin.once("end", () => { void close(); });
  await server.connect(new StdioServerTransport());
} catch {
  // stdout is reserved for MCP. Never log an exception containing credentials.
  console.error("Solvex MCP se ni zagnal. Preveri lokalni URL in agentove okoljske spremenljivke; glej mcp-server/README.md.");
  process.exitCode = 1;
}
