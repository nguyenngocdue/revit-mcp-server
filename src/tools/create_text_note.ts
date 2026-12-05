import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerCreateTextNoteTool(server: McpServer) {
  server.tool(
    "create_text_note",
    "Create one text note. point is [x, y] or [x, y, z] in mm. viewId defaults to the active view.",
    {
      text: z.string(),
      point: z.array(z.number()).describe("Point in millimetres"),
      viewId: z.number().optional(),
      textTypeName: z.string().optional(),
    },
    async (args) => {
      const params = {
        text: args.text,
        point: args.point,
        viewId: args.viewId,
        textTypeName: args.textTypeName,
      };
      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("create_text_note", params);
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }] };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `create_text_note failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}
