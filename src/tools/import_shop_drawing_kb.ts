import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const DEFAULT_BASE = (
  process.env.PUBLIC_BASE_URL || "https://revit-mcp.deepbim.app"
).replace(/\/$/, "");

/**
 * Online KB is public at /kb/active.json + /kb/{kbId}/{version}.zip.
 * The Revit plugin auto-syncs on create_precast_shop_drawing; this tool
 * lets agents inspect / pin the cloud pointer without Revit.
 */
export function registerImportShopDrawingKbTool(server: McpServer) {
  server.tool(
    "import_shop_drawing_kb",
    "Read the active online shop-drawing KB pointer from DeepBim cloud (public). Returns kbId, version, packageUrl. The Revit plugin downloads and caches this package automatically when create_precast_shop_drawing runs. Optional version pin is informational until plugin supports force-pin.",
    {
      version: z
        .string()
        .optional()
        .describe(
          "Optional version to prefer (e.g. '1.0.0'). If omitted, use cloud active.json."
        ),
      baseUrl: z
        .string()
        .optional()
        .describe(
          "Override KB host (default https://revit-mcp.deepbim.app)."
        ),
    },
    async (args) => {
      try {
        const base = (args.baseUrl || DEFAULT_BASE).replace(/\/$/, "");
        const activeRes = await fetch(`${base}/kb/active.json`);
        if (!activeRes.ok) {
          throw new Error(`active.json HTTP ${activeRes.status}`);
        }
        const active = (await activeRes.json()) as {
          kbId?: string;
          version?: string;
          packageUrl?: string;
          baseUrl?: string;
        };

        const kbId = active.kbId || "winslow-precast";
        const version = args.version || active.version || "1.0.0";
        const packageUrl =
          active.packageUrl || `${base}/kb/${kbId}/${version}.zip`;
        const packageBase =
          active.baseUrl || `${base}/kb/${kbId}/${version}`;

        // Verify package exists
        const head = await fetch(packageUrl, { method: "HEAD" }).catch(() => null);
        const packageOk =
          head?.ok ||
          (await fetch(packageUrl).then((r) => r.ok).catch(() => false));

        const manifestRes = await fetch(`${packageBase}/manifest.json`);
        const manifest = manifestRes.ok ? await manifestRes.json() : null;

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  ok: true,
                  source: "cloud",
                  kbId,
                  version,
                  packageUrl,
                  packageOk: !!packageOk,
                  active,
                  manifest,
                  note:
                    "Revit plugin caches this under %APPDATA%\\DeepBim-MCP\\shop-drawing-kb on create_precast_shop_drawing.",
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: `import_shop_drawing_kb failed: ${
                error instanceof Error ? error.message : String(error)
              }`,
            },
          ],
        };
      }
    }
  );
}
