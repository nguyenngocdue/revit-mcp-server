import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerGetElementDetailsTool(server: McpServer) {
  server.tool(
    "get_element_details",
    "Details of up to 200 elements by id: category, family, type, location in mm, and parameters.",
    {
      elementIds: z.array(z.number()).describe("Element ids"),
      includeParameters: z.boolean().optional().describe("Default true when 20 ids or fewer"),
      parameterNames: z.array(z.string()).optional(),
    },
    async (args) => {
      const params = {
        elementIds: args.elementIds,
        includeParameters: args.includeParameters,
        parameterNames: args.parameterNames,
      };
      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("get_element_details", params);
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }] };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `get_element_details failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}
