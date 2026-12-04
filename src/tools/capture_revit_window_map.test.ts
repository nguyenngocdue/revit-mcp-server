import assert from "node:assert/strict";
import { test } from "node:test";
import { mapCaptureRevitWindowResult } from "./capture_revit_window_map.js";

test("maps success payload to image content", () => {
  const result = mapCaptureRevitWindowResult({
    success: true,
    response: {
      mimeType: "image/png",
      pngBase64: "iVBORw0KGgo=",
      width: 10,
      height: 10,
    },
  });
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, "image");
  if (result.content[0].type === "image") {
    assert.equal(result.content[0].mimeType, "image/png");
    assert.equal(result.content[0].data, "iVBORw0KGgo=");
    assert.equal(result.content[0].data.includes("data:"), false);
  }
});

test("maps plugin failure to text error", () => {
  const result = mapCaptureRevitWindowResult({
    success: false,
    errorCode: "REVIT_WINDOW_MINIMIZED",
    message: "Revit window is minimized. Restore the window and retry.",
  });
  assert.equal(result.content[0].type, "text");
  if (result.content[0].type === "text") {
    assert.match(result.content[0].text, /REVIT_WINDOW_MINIMIZED/);
    assert.match(result.content[0].text, /minimized/i);
  }
});

test("rejects missing base64", () => {
  const result = mapCaptureRevitWindowResult({ success: true, response: {} });
  assert.equal(result.content[0].type, "text");
});