import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Elysia } from "elysia";
import { createMcpServer } from "./mcp.server";

/**
 * MCP endpoint (Streamable HTTP, stateless) for Claude, ChatGPT and other MCP clients:
 *   https://api.louha.fr/mcp
 */
const handle = async (request: Request) => {
  const server = createMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    await server.close();
  }
};

export const mcpController = new Elysia({ name: "mcp" }).all(
  "/mcp",
  ({ request }) => handle(request),
  {
    parse: "none", // the transport reads the raw body
    detail: { hide: true },
  },
);
