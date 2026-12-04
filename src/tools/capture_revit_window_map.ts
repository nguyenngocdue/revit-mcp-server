export type PluginCaptureResult = {
  success?: boolean;
  message?: string;
  errorCode?: string;
  response?: {
    mimeType?: string;
    pngBase64?: string;
    width?: number;
    height?: number;
  };
};

export function mapCaptureRevitWindowResult(pluginResult: PluginCaptureResult) {
  if (!pluginResult?.success) {
    const code = pluginResult?.errorCode ? `[${pluginResult.errorCode}] ` : "";
    const msg = pluginResult?.message || "capture_revit_window failed";
    return {
      content: [{ type: "text" as const, text: `capture_revit_window failed: ${code}${msg}` }],
    };
  }

  const data = pluginResult.response?.pngBase64;
  const mimeType = pluginResult.response?.mimeType || "image/png";
  if (!data || typeof data !== "string") {
    return {
      content: [{
        type: "text" as const,
        text: "capture_revit_window failed: plugin returned success without pngBase64",
      }],
    };
  }

  // Strip accidental data-URL prefix if a future plugin build adds one
  const raw = data.startsWith("data:") ? data.slice(data.indexOf(",") + 1) : data;

  return {
    content: [{ type: "image" as const, mimeType, data: raw }],
  };
}