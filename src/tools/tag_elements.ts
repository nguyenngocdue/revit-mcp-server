import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerTagElementsTool(server: McpServer) {
  server.tool(
    "tag_elements",
    "Tag model elements in a view (default the active view). More than 20 elements need confirm: true.",
    {
      elementIds: z.array(z.number()),
      viewId: z.number().optional(),
      leader: z.boolean().optional(),
      offset: z.array(z.number()).optional().describe("[x, y] offset in mm along the view axes"),
      tagTypeName: z.string().optional(),
      confirm: z.boolean().optional(),
    },
    async (args) => {
      const params = {
        elementIds: args.elementIds,
        viewId: args.viewId,
        leader: args.leader ?? false,
        offset: args.offset,
        tagTypeName: args.tagTypeName,
        confirm: args.confirm ?? false,
      };
      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("tag_elements", params);
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }] };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `tag_elements failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}
