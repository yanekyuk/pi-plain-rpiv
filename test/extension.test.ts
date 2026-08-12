import assert from "node:assert/strict";
import test from "node:test";
import extension from "../src/index.ts";
import { LOADER_TOOL_NAME } from "../src/catalog.ts";

test("defers installed rpiv tools and loads a requested capability additively", async () => {
  const handlers = new Map<string, (...args: any[]) => any>();
  const registered = new Map<string, any>();
  let active = ["read", "ask_user_question", "todo", "web_search", "web_fetch"];
  const allTools = [
    { name: "read", sourceInfo: { source: "builtin", path: "<builtin:read>" } },
    {
      name: "ask_user_question",
      sourceInfo: {
        source: "npm:@juicesharp/rpiv-ask-user-question",
        path: "/npm/@juicesharp/rpiv-ask-user-question/index.ts",
      },
    },
    {
      name: "todo",
      sourceInfo: { source: "npm:@juicesharp/rpiv-todo", path: "/npm/@juicesharp/rpiv-todo/index.ts" },
    },
    {
      name: "web_search",
      sourceInfo: { source: "npm:@juicesharp/rpiv-web-tools", path: "/npm/@juicesharp/rpiv-web-tools/index.ts" },
    },
    {
      name: "web_fetch",
      sourceInfo: { source: "npm:@juicesharp/rpiv-web-tools", path: "/npm/@juicesharp/rpiv-web-tools/index.ts" },
    },
  ];

  const pi = {
    registerTool(definition: any) {
      registered.set(definition.name, definition);
      active.push(definition.name);
      allTools.push({
        name: definition.name,
        sourceInfo: { source: "pi-plain-rpiv", path: "/src/index.ts" },
      });
    },
    on(name: string, handler: (...args: any[]) => any) {
      handlers.set(name, handler);
    },
    getActiveTools: () => [...active],
    getAllTools: () => [...allTools],
    getCommands: () => [
      {
        name: "skill:using-plain-pi",
        sourceInfo: {
          source: "git:github.com/yanekyuk/pi-plain-workflow",
          path: "/git/pi-plain-workflow/skills/using-plain-pi/SKILL.md",
        },
      },
    ],
    setActiveTools(names: string[]) {
      active = [...names];
    },
  };

  extension(pi as any);
  await handlers.get("resources_discover")?.({ reason: "startup", cwd: "/tmp" }, {});
  assert.deepEqual(active, ["read", LOADER_TOOL_NAME]);

  const result = await registered.get(LOADER_TOOL_NAME).execute(
    "call-1",
    { capabilities: ["web"] },
    undefined,
    undefined,
    {},
  );

  assert.deepEqual(active, ["read", LOADER_TOOL_NAME, "web_search", "web_fetch"]);
  assert.deepEqual(result.details.added, ["web_search", "web_fetch"]);
});

test("disables the loader and reports missing requirements", async () => {
  const handlers = new Map<string, (...args: any[]) => any>();
  const notifications: string[] = [];
  let active = ["read"];
  const allTools: any[] = [
    { name: "read", sourceInfo: { source: "builtin", path: "<builtin:read>" } },
  ];

  const pi = {
    registerTool(definition: any) {
      active.push(definition.name);
      allTools.push({
        name: definition.name,
        sourceInfo: { source: "pi-plain-rpiv", path: "/src/index.ts" },
      });
    },
    on(name: string, handler: (...args: any[]) => any) {
      handlers.set(name, handler);
    },
    getActiveTools: () => [...active],
    getAllTools: () => [...allTools],
    getCommands: () => [],
    setActiveTools(names: string[]) {
      active = [...names];
    },
  };

  extension(pi as any);
  await handlers.get("resources_discover")?.(
    { reason: "startup", cwd: "/tmp" },
    {
      hasUI: true,
      ui: { notify: (message: string) => notifications.push(message) },
    },
  );

  assert.deepEqual(active, ["read"]);
  assert.match(notifications[0], /pi-plain-workflow/);
});
