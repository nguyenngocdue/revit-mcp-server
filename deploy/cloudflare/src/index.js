import { DurableObject } from "cloudflare:workers";

const PORT = 3000;
const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;
const STAMP_VERSION = "v5c-kb-public-layer";

export class RevitMcp extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const container = ctx.container;
    if (container?.running) {
      void ctx.blockConcurrencyWhile(() =>
        container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS),
      );
    }
  }

  async fetch(request) {
    this.starting ??= this.startAndWait().finally(() => {
      this.starting = undefined;
    });
    await this.starting;

    const url = new URL(request.url);
    url.protocol = "http:";
    url.host = "container";
    const forwarded = new Request(url, request);
    forwarded.headers.delete("host");
    return this.ctx.container.getTcpPort(PORT).fetch(forwarded);
  }

  runtimeStamp() {
    return [
      this.env.API_KEY ?? "",
      this.env.REVIT_HTTP_URL ?? "",
      this.env.REVIT_HTTP_TOKEN ? "token" : "",
      STAMP_VERSION,
    ].join("|");
  }

  async startAndWait() {
    const container = this.ctx.container;
    if (!container) {
      throw new Error("This Durable Object has no container");
    }
    const stamp = this.runtimeStamp();
    const previousStamp = await this.ctx.storage.get("runtime_stamp");
    if (container.running && previousStamp !== stamp) {
      await container.destroy("runtime env changed");
      for (let i = 0; i < 40 && container.running; i++) {
        await scheduler.wait(250);
      }
    }
    if (!container.running) {
      container.start({
        image: container.images.base,
        instance: "basic",
        enableInternet: true,
        env: {
          NODE_ENV: "production",
          MCP_TRANSPORT: "http",
          PORT: String(PORT),
          HOSTNAME: "0.0.0.0",
          API_KEY: this.env.API_KEY ?? "",
          REVIT_HTTP_URL: this.env.REVIT_HTTP_URL ?? "",
          REVIT_HTTP_TOKEN: this.env.REVIT_HTTP_TOKEN ?? "",
        },
      });
      await this.ctx.storage.put("runtime_stamp", stamp);
    }
    this.observeExit();
    await container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS);

    const port = container.getTcpPort(PORT);
    let lastError;
    for (let attempt = 0; attempt < 120; attempt++) {
      try {
        const response = await port.fetch("http://container/health", {
          signal: AbortSignal.timeout(2000),
        });
        await response.body?.cancel();
        if (response.ok) return;
        lastError = new Error(`health ${response.status}`);
      } catch (error) {
        lastError = error;
      }
      await scheduler.wait(500);
    }
    throw new Error("Revit MCP did not become ready on port 3000", {
      cause: lastError,
    });
  }

  observeExit() {
    if (this.monitoring) return;
    const container = this.ctx.container;
    if (!container) return;
    this.monitoring = true;
    void container
      .monitor()
      .then(() => console.log("container exited"))
      .catch((error) => console.error("container failed", error));
  }
}

export default {
  fetch(request, env) {
    return env.REVIT_MCP.getByName("revit-mcp-v1").fetch(request);
  },
};
