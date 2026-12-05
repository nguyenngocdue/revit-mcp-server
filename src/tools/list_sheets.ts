import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerListSheetsTool(server: McpServer) {
  server.tool(
    "list_sheets",
    "List sheets ordered by number. filter is a wildcard on the sheet number (* and ?).",
    {
      filter: z.string().optional().describe("Wildcard on the sheet number, e.g. 226L4*"),
    },
    async (args) => {
      const params = { filter: args.filter };
      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("list_sheets", params);
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }] };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `list_sheets failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}
