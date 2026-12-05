import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerTransformElementsTool(server: McpServer) {
  server.tool(
    "transform_elements",
    "Move, copy, rotate, or mirror elements. vector is [x,y,z] mm. More than 20 elements need confirm: true.",
    {
      action: z.enum(["move", "copy", "rotate", "mirror"]).optional(),
      elementIds: z.array(z.number()),
      vector: z.array(z.number()).optional().describe("[x, y, z] in mm for move and copy"),
      angleDeg: z.number().optional().describe("Counter-clockwise degrees for rotate"),
      axis: z.object({
        point: z.array(z.number()).optional(),
        direction: z.array(z.number()).optional(),
      }).optional(),
      mirrorPlane: z.object({
        point: z.array(z.number()).optional(),
        normal: z.array(z.number()).optional(),
      }).optional(),
      copy: z.boolean().optional().describe("mirror: true keeps the originals"),
      confirm: z.boolean().optional(),
    },
    async (args) => {
      const params = {
        action: args.action ?? "move",
        elementIds: args.elementIds,
        vector: args.vector,
        angleDeg: args.angleDeg,
        axis: args.axis,
        mirrorPlane: args.mirrorPlane,
        copy: args.copy,
        confirm: args.confirm ?? false,
      };
      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("transform_elements", params);
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }] };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `transform_elements failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}
