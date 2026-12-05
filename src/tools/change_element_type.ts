import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerChangeElementTypeTool(server: McpServer) {
  server.tool(
    "change_element_type",
    "Change element types by typeId or typeName. More than 20 elements need confirm: true.",
    {
      elementIds: z.array(z.number()),
      typeId: z.number().optional(),
      typeName: z.string().optional().describe("Type name, or Family: Type"),
      confirm: z.boolean().optional(),
    },
    async (args) => {
      const params = {
        elementIds: args.elementIds,
        typeId: args.typeId,
        typeName: args.typeName,
        confirm: args.confirm ?? false,
      };
      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("change_element_type", params);
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }] };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `change_element_type failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}
