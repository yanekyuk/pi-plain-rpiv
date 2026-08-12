import assert from "node:assert/strict";
import test from "node:test";
import {
  LOADER_TOOL_NAME,
  discoverDeferredTools,
  initialToolSet,
  toolsForCapabilities,
} from "../src/catalog.ts";

const tool = (name: string, source: string) => ({
  name,
  sourceInfo: { path: source, source },
});

test("discovers only active tools from their matching rpiv packages", () => {
  const allTools = [
    tool("ask_user_question", "/store/node_modules/@juicesharp/rpiv-ask-user-question/index.ts"),
    tool("todo", "npm:@juicesharp/rpiv-todo"),
    tool("web_search", "/checkout/packages/rpiv-web-tools/index.ts"),
    tool("web_fetch", "/checkout/packages/rpiv-web-tools/index.ts"),
    tool("todo", "/other/todo-extension.ts"),
    tool("advisor", "/store/node_modules/@juicesharp/rpiv-advisor/index.ts"),
  ];

  const catalog = discoverDeferredTools(allTools, [
    "ask_user_question",
    "todo",
    "web_search",
    "advisor",
  ]);

  assert.deepEqual(catalog, {
    ask_user_question: "clarify",
    todo: "plan",
    web_search: "web",
  });
});

test("replaces deferred rpiv tools with one loader while preserving other active tools", () => {
  const active = ["read", "todo", "web_search", LOADER_TOOL_NAME, "bash"];
  const next = initialToolSet(active, ["todo", "web_search"]);

  assert.deepEqual(next, ["read", LOADER_TOOL_NAME, "bash"]);
});

test("loads requested capabilities additively and without duplicates", () => {
  const catalog = {
    ask_user_question: "clarify",
    todo: "plan",
    web_search: "web",
    web_fetch: "web",
  } as const;

  assert.deepEqual(toolsForCapabilities(catalog, ["web", "web", "clarify"]), [
    "ask_user_question",
    "web_search",
    "web_fetch",
  ]);
});
