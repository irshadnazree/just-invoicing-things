import { describe, expect, it } from "bun:test";

import { getModelContext, registerWebMcpTools } from "../webmcp";
import type { ModelContextLike, WebMcpTool } from "../webmcp";

type Registration = { tool: WebMcpTool; signal?: AbortSignal };

function fakeContext(
  opts: {
    legacy?: boolean;
    result?: () => void | Promise<void>;
    waitForToolsUntil?: boolean;
  } = {}
) {
  const registrations: Array<Registration> = [];
  const active = new Set<string>();
  const unregistered: Array<string> = [];
  const waited: Array<Promise<void>> = [];
  const mc: ModelContextLike = {
    registerTool(tool, options) {
      if (active.has(tool.name)) {
        throw new Error(`Duplicate tool ${tool.name}`);
      }
      registrations.push({ tool, signal: options?.signal });
      active.add(tool.name);
      options?.signal?.addEventListener(
        "abort",
        () => active.delete(tool.name),
        { once: true }
      );
      return opts.result ? opts.result() : Promise.resolve();
    },
  };
  if (opts.legacy) {
    mc.unregisterTool = (name) => {
      unregistered.push(name);
      active.delete(name);
    };
  }
  if (opts.waitForToolsUntil) {
    mc.waitForToolsUntil = (promise) => {
      waited.push(promise);
    };
  }
  return { mc, registrations, active, unregistered, waited };
}

const tool = (name: string): WebMcpTool => ({
  name,
  description: name,
  inputSchema: { type: "object", properties: {} },
  execute: async () => ({ name }),
});

const settled = (ctx: { waited: Array<Promise<void>> }) =>
  Promise.all(ctx.waited);

describe("getModelContext", () => {
  it("prefers document.modelContext over the legacy navigator.modelContext", () => {
    const doc = fakeContext().mc;
    const nav = fakeContext().mc;
    expect(getModelContext({ modelContext: doc }, { modelContext: nav })).toBe(
      doc
    );
  });

  it("falls back to navigator.modelContext", () => {
    const nav = fakeContext().mc;
    expect(getModelContext({}, { modelContext: nav })).toBe(nav);
    expect(getModelContext(undefined, { modelContext: nav })).toBe(nav);
  });

  it("returns null without WebMCP", () => {
    expect(getModelContext({}, {})).toBeNull();
    expect(getModelContext(undefined, undefined)).toBeNull();
  });
});

describe("registerWebMcpTools", () => {
  it("registers with an AbortSignal and aborts it on cleanup", () => {
    const ctx = fakeContext();
    const cleanup = registerWebMcpTools([tool("a"), tool("b")], ctx.mc);
    expect([...ctx.active]).toEqual(["a", "b"]);
    expect(ctx.registrations.every((r) => r.signal && !r.signal.aborted)).toBe(
      true
    );
    cleanup();
    expect(ctx.active.size).toBe(0);
    expect(ctx.registrations.every((r) => r.signal?.aborted)).toBe(true);
  });

  it("also calls the legacy unregisterTool when it exists", async () => {
    const syncCtx = fakeContext({ legacy: true, result: () => undefined });
    const syncCleanup = registerWebMcpTools([tool("a")], syncCtx.mc);
    syncCleanup();
    syncCleanup();
    expect(syncCtx.unregistered).toEqual(["a"]);

    const rejectedCtx = fakeContext({
      legacy: true,
      result: () => Promise.reject(new Error("duplicate")),
    });
    const rejectedCleanup = registerWebMcpTools([tool("b")], rejectedCtx.mc);
    await Promise.resolve();
    rejectedCleanup();
    await Promise.resolve();
    expect(rejectedCtx.unregistered).toEqual([]);
  });

  it("hands the settled registrations to waitForToolsUntil", async () => {
    const ctx = fakeContext({ waitForToolsUntil: true });
    registerWebMcpTools([tool("a")], ctx.mc);
    expect(ctx.waited).toHaveLength(1);
    expect(await ctx.waited[0]).toBeUndefined();
  });

  it("survives registerTool throwing or rejecting", async () => {
    const throwing: ModelContextLike = {
      registerTool() {
        throw new Error("draft API changed");
      },
      waitForToolsUntil() {
        throw new Error("nope");
      },
    };
    expect(() => registerWebMcpTools([tool("a")], throwing)()).not.toThrow();

    const rejecting = fakeContext({
      result: () => Promise.reject(new Error("rejected")),
      legacy: true,
      waitForToolsUntil: true,
    });
    rejecting.mc.unregisterTool = () => {
      throw new Error("gone");
    };
    const cleanup = registerWebMcpTools([tool("a")], rejecting.mc);
    expect(await rejecting.waited[0]).toBeUndefined();
    expect(() => cleanup()).not.toThrow();
  });

  it("keeps the second StrictMode mount active when the first async registration settles after cleanup", async () => {
    const ctx = fakeContext({ legacy: true, waitForToolsUntil: true });
    registerWebMcpTools([tool("a"), tool("b")], ctx.mc)();
    const cleanup = registerWebMcpTools([tool("a"), tool("b")], ctx.mc);
    await settled(ctx);
    expect([...ctx.active]).toEqual(["a", "b"]);
    expect(ctx.unregistered).toEqual([]);
    cleanup();
    expect(ctx.active.size).toBe(0);
    expect(ctx.unregistered).toEqual(["a", "b"]);
  });

  it("still unregisters a disposed registration that settles late when nothing replaced it", async () => {
    const deferred: Array<() => void> = [];
    const ctx = fakeContext({
      legacy: true,
      waitForToolsUntil: true,
      result: () =>
        new Promise<void>((resolve) => {
          deferred.push(resolve);
        }),
    });
    registerWebMcpTools([tool("a")], ctx.mc)();
    deferred[0]();
    await settled(ctx);
    expect(ctx.unregistered).toEqual(["a"]);
  });

  it("is a no-op without WebMCP or tools", () => {
    expect(() => registerWebMcpTools([tool("a")], null)()).not.toThrow();
    expect(() => registerWebMcpTools([tool("a")], {})()).not.toThrow();
    const ctx = fakeContext();
    registerWebMcpTools([], ctx.mc)();
    expect(ctx.registrations).toHaveLength(0);
  });
});
