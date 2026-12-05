import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerListSheetViewsTool(server: McpServer) {
  server.tool(
    "list_sheet_views",
    "List views placed on one sheet.",
    {
      sheetId: z.number().describe("sheetId from list_sheets"),
    },
    async (args) => {
      const params = { sheetId: args.sheetId };
      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("list_sheet_views", params);
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }] };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `list_sheet_views failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}
