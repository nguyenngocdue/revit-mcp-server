import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerQueryElementsTool(server: McpServer) {
  server.tool(
    "query_elements",
    "Find elements. viewId omitted = active view, 0 = whole model. Filter by BuiltInCategory names, class names, and simple parameter conditions.",
    {
      viewId: z.number().optional().describe("View id, or 0 for the whole model. Omit for the active view."),
      categories: z.array(z.string()).optional().describe("BuiltInCategory names, e.g. OST_Walls"),
      classNames: z.array(z.string()).optional().describe("API class names, e.g. Wall, Dimension"),
      conditions: z.array(z.object({
        parameter: z.string(),
        operator: z.string().optional().describe("=, !=, contains, >, <"),
        value: z.union([z.string(), z.number(), z.boolean()]),
      })).optional(),
      limit: z.number().optional().describe("Default 200, max 2000"),
      offset: z.number().optional(),
    },
    async (args) => {
      const params = {
        viewId: args.viewId,
        categories: args.categories,
        classNames: args.classNames,
        conditions: args.conditions,
        limit: args.limit ?? 200,
        offset: args.offset ?? 0,
      };
      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("query_elements", params);
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }] };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `query_elements failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}
