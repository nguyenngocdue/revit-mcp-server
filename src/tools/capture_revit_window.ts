import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { withRevitConnection } from "../utils/ConnectionManager.js";
import {
  mapCaptureRevitWindowResult,
  type PluginCaptureResult,
} from "./capture_revit_window_map.js";
import {
  storeCaptureImage,
  publicCaptureUrl,
} from "../utils/CaptureImageStore.js";

export function registerCaptureRevitWindowTool(server: McpServer) {
  server.tool(
    "capture_revit_window",
    "Capture a PNG screenshot of the connected Revit main window (ribbon, panels, drawing area) via Windows Graphics Capture and return it as image content for vision. Also returns a short-lived imageUrl so chat clients that truncate base64 can still display the screenshot. Read-only; does not change the model or active view. Fails if Revit is closed or minimized.",
    {},
    async () => {
      try {
        const response = (await withRevitConnection(async (revitClient) => {
          return await revitClient.sendCommand("capture_revit_window", {});
        })) as PluginCaptureResult;
        const mapped = mapCaptureRevitWindowResult(response);
        const b64 = response?.response?.pngBase64;
        if (response?.success && typeof b64 === "string" && b64.length > 0) {
          try {
            const { id, mimeType } = storeCaptureImage({
              base64: b64,
              mimeType: response.response?.mimeType || "image/png",
              width: response.response?.width,
              height: response.response?.height,
            });
            const imageUrl = publicCaptureUrl(id, mimeType);
            const dims =
              response.response?.width && response.response?.height
                ? ` (${response.response.width}×${response.response.height})`
                : "";
            return {
              content: [
                {
                  type: "text" as const,
                  text: `Revit window capture${dims}.\nimageUrl: ${imageUrl}\n![Revit capture](${imageUrl})`,
                },
                ...mapped.content,
              ],
            };
          } catch (storeErr) {
            console.error("[capture_revit_window] store failed:", storeErr);
          }
        }
        return mapped;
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