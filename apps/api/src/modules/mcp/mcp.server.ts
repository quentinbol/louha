import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { HttpError } from "../../common/http-error";
import { LOUHA_INSTRUCTIONS, louhaTools } from "./tools";

const READ_ONLY = { readOnlyHint: true, openWorldHint: false } as const;

const json = (data: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data) }],
});

/** Turns expected errors (not found…) into a readable tool error instead of a crash. */
const safely = (run: (args: unknown) => Promise<unknown>) => async (args: unknown) => {
  try {
    return json(await run(args));
  } catch (error) {
    if (error instanceof HttpError) {
      return { content: [{ type: "text" as const, text: error.message }], isError: true };
    }
    throw error;
  }
};

/** One server per request (stateless): cheap, and nothing is shared between users. */
export const createMcpServer = () => {
  const server = new McpServer(
    { name: "louha", title: "Louha — Brévane contract guardian", version: "0.1.0" },
    { instructions: LOUHA_INSTRUCTIONS },
  );
  for (const tool of louhaTools) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.input,
        annotations: READ_ONLY,
      },
      safely(tool.run),
    );
  }
  return server;
};
