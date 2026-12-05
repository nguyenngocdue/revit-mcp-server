import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerCaptureViewTool(server: McpServer) {
  server.tool(
    "capture_view",
    "Export a view or sheet to a PNG on this machine and return the file path. Omit both ids to capture the active view.",
    {
      viewId: z.number().optional(),
      sheetId: z.number().optional(),
    },
    async (args) => {
      const params = { viewId: args.viewId, sheetId: args.sheetId };
      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("capture_view", params);
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }] };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `capture_view failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}
