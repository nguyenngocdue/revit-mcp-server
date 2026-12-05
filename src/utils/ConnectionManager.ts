import { RevitClientConnection } from "./SocketClient.js";
import { isHttpMode, sendRevitCommandHttp } from "./RevitHttpClient.js";
import * as net from "net";
import { execSync } from "child_process";
import fs from "fs";

let connectionMutex: Promise<void> = Promise.resolve();

const PORT_START = 8080;
const PORT_END = 8099;

// If REVIT_HOST / REVIT_PORT are set, skip port scan and connect directly.
// Use this when the Revit plugin is exposed via a TCP tunnel (e.g. ngrok tcp 8080).
// Example .env:
//   REVIT_HOST=0.tcp.ngrok.io
//   REVIT_PORT=12345
const REVIT_HOST_OVERRIDE = process.env.REVIT_HOST;
const REVIT_PORT_OVERRIDE = process.env.REVIT_PORT
  ? parseInt(process.env.REVIT_PORT, 10)
  : undefined;

/** Hosts to probe: localhost, plus Windows host when running under WSL. */
function getRevitHostCandidates(): string[] {
  const hosts = new Set<string>(["localhost", "127.0.0.1"]);
  try {
    if (fs.existsSync("/proc/version")) {
      const version = fs.readFileSync("/proc/version", "utf8").toLowerCase();
      if (version.includes("microsoft") || version.includes("wsl")) {
        const gateway = execSync("ip route show default", { encoding: "utf8" })
          .split(/\s+/)
          .find((_, i, parts) => parts[i - 1] === "via");
        if (gateway) hosts.add(gateway);
      }
    }
  } catch {
    // ignore — fall back to localhost only
  }
  return [...hosts];
}

async function isPortOpen(host: string, port: number): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(300);
    socket.on("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.on("error", () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

async function findRevitEndpoint(): Promise<{ host: string; port: number }> {
  const hosts = getRevitHostCandidates();
  for (const host of hosts) {
    for (let port = PORT_START; port <= PORT_END; port++) {
      if (await isPortOpen(host, port)) {
        return { host, port };
      }
    }
  }
  throw new Error(
    `No Revit MCP plugin found on ports ${PORT_START}-${PORT_END} (tried: ${hosts.join(", ")})`
  );
}

export async function withRevitConnection<T>(
  operation: (client: RevitClientConnection) => Promise<T>
): Promise<T> {
  // HTTP mode — khi REVIT_HTTP_URL được set (dùng Cloudflare Tunnel hoặc ngrok HTTP)
  if (isHttpMode()) {
    const httpClient = {
      sendCommand: (method: string, params: any = {}) => sendRevitCommandHttp(method, params),
    } as any;
    return operation(httpClient);
  }

  // TCP mode — local hoặc ngrok TCP tunnel
  const previousMutex = connectionMutex;
  let releaseMutex: () => void;
  connectionMutex = new Promise<void>((resolve) => {
    releaseMutex = resolve;
  });
  await previousMutex;

  let host = REVIT_HOST_OVERRIDE ?? "localhost";
  let port = REVIT_PORT_OVERRIDE;
  if (port === undefined) {
    const endpoint = await findRevitEndpoint();
    host = REVIT_HOST_OVERRIDE ?? endpoint.host;
    port = endpoint.port;
  }
  console.error(`[Revit] Connecting to ${host}:${port}`);
  const revitClient = new RevitClientConnection(host, port);

  try {
    if (!revitClient.isConnected) {
      await new Promise<void>((resolve, reject) => {
        const onConnect = () => {
          console.error(`[Revit] TCP connected to ${host}:${port}`);
          revitClient.socket.removeListener("connect", onConnect);
          revitClient.socket.removeListener("error", onError);
          resolve();
        };

        const onError = (error: any) => {
          console.error(`[Revit] TCP error: ${error.message}`);
          revitClient.socket.removeListener("connect", onConnect);
          revitClient.socket.removeListener("error", onError);
          reject(new Error("Failed to connect to Revit plugin"));
        };

        revitClient.socket.on("connect", onConnect);
        revitClient.socket.on("error", onError);

        const timer = setTimeout(() => {
          console.error(`[Revit] TCP connection timed out after 5s`);
          revitClient.socket.removeListener("connect", onConnect);
          revitClient.socket.removeListener("error", onError);
          reject(new Error("Connection to Revit timed out"));
        }, 5000);

        const clear = () => clearTimeout(timer);
        revitClient.socket.once("connect", clear);
        revitClient.socket.once("error", clear);

        revitClient.connect();
      });
    }

    console.error(`[Revit] Sending command...`);
    const result = await operation(revitClient);
    console.error(`[Revit] Got response`);
    return result;
  } finally {
    revitClient.disconnect();
    releaseMutex!();
  }
}
