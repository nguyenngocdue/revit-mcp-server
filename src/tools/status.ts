import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerStatusTool(server: McpServer) {
  server.tool(
    "status",
    "Where the user is in Revit: open document, active view and sheet, Revit version.",
    {

    },
    async (args) => {
      const params = {};
      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("status", params);
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }] };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `status failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}
