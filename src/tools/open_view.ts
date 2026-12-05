import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerOpenViewTool(server: McpServer) {
  server.tool(
    "open_view",
    "Activate a view (viewId) or sheet (sheetId) and select elementIds. With viewId, zoom to those elements when they are visible. Does not change the model.",
    {
      viewId: z.number().optional().describe("View element id"),
      sheetId: z.number().optional().describe("Sheet element id"),
      elementIds: z.array(z.number()).optional().describe("Elements to select"),
    },
    async (args) => {
      const params = {
        viewId: args.viewId,
        sheetId: args.sheetId,
        elementIds: args.elementIds,
      };
      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("open_view", params);
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }] };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `open_view failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}
