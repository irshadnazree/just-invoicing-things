/** WebMCP `ToolAnnotations` (draft spec). */
export type WebMcpToolAnnotations = {
  readOnlyHint?: boolean;
  untrustedContentHint?: boolean;
  consequentialHint?: boolean;
  debugging?: boolean;
};

/** A JSON value, as WebMCP passes tool input in and expects results out. */
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | Array<JsonValue>
  | { [key: string]: JsonValue };

/** The arguments an agent passes to a tool. */
export type ToolInput = { readonly [key: string]: JsonValue | undefined };

/** A WebMCP tool. `execute` resolves to a plain JSON-serializable object. */
export type WebMcpTool = {
  name: string;
  description: string;
  inputSchema: object;
  annotations?: WebMcpToolAnnotations;
  execute(
    input: ToolInput,
    options?: { signal?: AbortSignal }
  ): Promise<object>;
};

/**
 * The parts of `ModelContext` this site uses. Older builds lack `signal` support and return
 * `void` from `registerTool`; pre-Chrome-148 builds unregister with `unregisterTool(name)`.
 */
export type ModelContextLike = {
  registerTool?(
    tool: WebMcpTool,
    options?: { signal?: AbortSignal }
  ): void | Promise<void>;
  unregisterTool?(name: string): void | Promise<void>;
  waitForToolsUntil?(promise: Promise<void>): void | Promise<void>;
};

declare global {
  interface Document {
    modelContext?: ModelContextLike;
  }
  interface Navigator {
    modelContext?: ModelContextLike;
  }
}

/** Anything that may carry a `modelContext`: `document`, `navigator`, or a test double. */
export type ModelContextHost = { modelContext?: ModelContextLike };

/** `document.modelContext` (current draft), falling back to the legacy `navigator.modelContext`. */
export function getModelContext(
  doc: ModelContextHost | undefined = typeof document === "undefined"
    ? undefined
    : document,
  nav: ModelContextHost | undefined = typeof navigator === "undefined"
    ? undefined
    : navigator
): ModelContextLike | null {
  try {
    return doc?.modelContext ?? nav?.modelContext ?? null;
  } catch {
    return null;
  }
}

const noop = () => {};

function tryUnregister(mc: ModelContextLike, name: string) {
  try {
    Promise.resolve(mc.unregisterTool?.(name)).catch(noop);
  } catch {
    noop();
  }
}

const owners = new WeakMap<ModelContextLike, Map<string, symbol>>();

function ownersFor(mc: ModelContextLike): Map<string, symbol> {
  let map = owners.get(mc);
  if (!map) {
    map = new Map();
    owners.set(mc, map);
  }
  return map;
}

function releaseOwnership(mc: ModelContextLike, name: string, token: symbol) {
  const map = ownersFor(mc);
  if (map.get(name) !== token) {
    return;
  }
  map.delete(name);
  tryUnregister(mc, name);
}

/**
 * Register tools with WebMCP and return a cleanup that unregisters them (aborting the
 * registration signal and, for older builds, calling `unregisterTool`). Never throws or
 * leaves an unhandled rejection: WebMCP is a draft API and must not break the page.
 */
export function registerWebMcpTools(
  tools: ReadonlyArray<WebMcpTool>,
  mc: ModelContextLike | null = getModelContext()
): () => void {
  if (!mc || typeof mc.registerTool !== "function" || !tools.length) {
    return noop;
  }
  const controller = new AbortController();
  const toolOwners = ownersFor(mc);
  const registered: Array<{ name: string; token: symbol }> = [];
  const pending: Array<Promise<void>> = [];
  let disposed = false;
  for (const tool of tools) {
    const token = Symbol(tool.name);
    const previous = toolOwners.get(tool.name);
    const disown = () => {
      if (toolOwners.get(tool.name) !== token) {
        return;
      }
      if (previous) {
        toolOwners.set(tool.name, previous);
      } else {
        toolOwners.delete(tool.name);
      }
    };
    try {
      toolOwners.set(tool.name, token);
      const result = mc.registerTool(tool, { signal: controller.signal });
      if (result !== undefined) {
        pending.push(
          Promise.resolve(result).then(() => {
            if (disposed) {
              releaseOwnership(mc, tool.name, token);
            } else {
              registered.push({ name: tool.name, token });
            }
          }, disown)
        );
      } else {
        registered.push({ name: tool.name, token });
        pending.push(Promise.resolve());
      }
    } catch {
      disown();
    }
  }
  if (pending.length && typeof mc.waitForToolsUntil === "function") {
    try {
      Promise.resolve(
        mc.waitForToolsUntil(Promise.all(pending).then(noop))
      ).catch(noop);
    } catch {
      noop();
    }
  }
  return () => {
    if (disposed) {
      return;
    }
    disposed = true;
    for (const { name, token } of registered) {
      releaseOwnership(mc, name, token);
    }
    controller.abort();
  };
}
