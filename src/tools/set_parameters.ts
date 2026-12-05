import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerSetParametersTool(server: McpServer) {
  server.tool(
    "set_parameters",
    "Set parameters. updates: [{ elementId, parameter, value, unit? }]. Lengths are mm unless unit is m, ft, or raw. More than 20 updates need confirm: true.",
    {
      updates: z.array(z.object({
        elementId: z.number(),
        parameter: z.string().describe("Parameter name or BuiltInParameter"),
        value: z.union([z.string(), z.number(), z.boolean()]),
        unit: z.string().optional().describe("mm (default for lengths), m, ft, raw"),
      })),
      confirm: z.boolean().optional().describe("Required when updates.length > 20"),
    },
    async (args) => {
      const params = { updates: args.updates, confirm: args.confirm ?? false };
      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("set_parameters", params);
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }] };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `set_parameters failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}
