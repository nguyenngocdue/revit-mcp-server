import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";

export function registerCreatePrecastShopDrawingTool(server: McpServer) {
  server.tool(
    "create_precast_shop_drawing",
    "Create an assembly-bound precast shop drawing sheet for a panel mark. Clones viewport layout, detailing (DIMs/notes), and schedules from a finished family template sheet onto a new sheet bound to the target assembly. Use when the user asks to create/generate a precast shop drawing or sheet for a panel (e.g. 226GFP191). Prefer this over send_code_to_revit for shop drawings.",
    {
      panelMark: z
        .string()
        .describe(
          "Assembly / panel mark to bind the sheet to, e.g. '226GFP191'"
        ),
      templateSheet: z
        .string()
        .optional()
        .describe(
          "Optional finished sheet number to clone layout from. Auto-picked from learned families when omitted."
        ),
      sheetNumber: z
        .string()
        .optional()
        .describe(
          "Output sheet number. Defaults to panelMark. If the sheet already exists it is rebuilt."
        ),
      dryRun: z
        .boolean()
        .optional()
        .describe(
          "If true, only resolve assembly + template; do not modify the model."
        ),
      timeoutMs: z
        .number()
        .optional()
        .describe("Optional timeout in ms (default 120000)."),
    },
    async (args, extra) => {
      const params: Record<string, unknown> = {
        panelMark: args.panelMark,
      };
      if (args.templateSheet !== undefined)
        params.templateSheet = args.templateSheet;
      if (args.sheetNumber !== undefined) params.sheetNumber = args.sheetNumber;
      if (args.dryRun !== undefined) params.dryRun = args.dryRun;
      if (args.timeoutMs !== undefined) params.timeoutMs = args.timeoutMs;

      try {
        const response = await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand(
            "create_precast_shop_drawing",
            params
          );
        });

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(response, null, 2),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: `create_precast_shop_drawing failed: ${
                error instanceof Error ? error.message : String(error)
              }`,
            },
          ],
        };
      }
    }
  );
}
