import assert from "node:assert/strict";
import test from "node:test";
import { missingRequirements } from "../src/requirements.ts";

const tool = (name: string, packageName: string) => ({
  name,
  sourceInfo: {
    path: `/store/node_modules/@juicesharp/${packageName}/index.ts`,
    source: `npm:@juicesharp/${packageName}`,
  },
});

const plainSkill = {
  name: "skill:using-plain-pi",
  source: "skill",
  sourceInfo: {
    path: "/store/pi-plain-workflow/skills/using-plain-pi/SKILL.md",
    source: "git:github.com/yanekyuk/pi-plain-workflow",
  },
};

test("accepts pi-plain and every RPIV package used by the loader", () => {
  assert.deepEqual(
    missingRequirements(
      [
        tool("ask_user_question", "rpiv-ask-user-question"),
        tool("todo", "rpiv-todo"),
        tool("web_search", "rpiv-web-tools"),
        tool("web_fetch", "rpiv-web-tools"),
      ],
      [plainSkill],
    ),
    [],
  );
});

test("reports missing or foreign same-named prerequisites", () => {
  assert.deepEqual(
    missingRequirements(
      [
        tool("ask_user_question", "rpiv-ask-user-question"),
        { name: "todo", sourceInfo: { path: "/other/todo.ts", source: "local" } },
        tool("web_search", "rpiv-web-tools"),
      ],
      [{ ...plainSkill, sourceInfo: { path: "/other/SKILL.md", source: "local" } }],
    ),
    ["pi-plain-workflow", "@juicesharp/rpiv-todo", "@juicesharp/rpiv-web-tools"],
  );
});
