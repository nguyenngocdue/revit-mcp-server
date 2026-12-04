import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";
import { mapCaptureRevitWindowResult, type PluginCaptureResult } from "./capture_revit_window_map.js";

export function registerCaptureRevitWindowTool(server: McpServer) {
  server.tool(
    "capture_revit_window",
    "Capture a PNG screenshot of the connected Revit main window (ribbon, panels, drawing area) via Windows Graphics Capture and return it as image content for vision. Read-only; does not change the model or active view. Fails if Revit is closed or minimized.",
    {},
    async () => {
      try {
        const response = (await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("capture_revit_window", {});
        })) as PluginCaptureResult;
        return mapCaptureRevitWindowResult(response);
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `capture_revit_window failed: ${error instanceof Error ? error.message : String(error)}`,
          }],
        };
      }
    }
  );
}