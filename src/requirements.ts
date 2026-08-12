import { type ToolMetadata, hasPackageProvenance } from "./catalog.ts";

export const REQUIRED_PACKAGE_INSTALLS = [
  "git:github.com/yanekyuk/pi-plain-workflow",
  "npm:@juicesharp/rpiv-ask-user-question",
  "npm:@juicesharp/rpiv-todo",
  "npm:@juicesharp/rpiv-web-tools",
] as const;

export type MissingRequirement =
  | "pi-plain-workflow"
  | "@juicesharp/rpiv-ask-user-question"
  | "@juicesharp/rpiv-todo"
  | "@juicesharp/rpiv-web-tools";

export interface CommandMetadata {
  name: string;
  sourceInfo?: {
    path?: string;
    source?: string;
  };
}

function hasPlainPi(commands: readonly CommandMetadata[]): boolean {
  return commands.some((command) => {
    if (command.name !== "skill:using-plain-pi") return false;
    const provenance = `${command.sourceInfo?.path ?? ""}/${command.sourceInfo?.source ?? ""}`;
    return provenance.includes("pi-plain-workflow");
  });
}

function hasRpivTool(
  tools: readonly ToolMetadata[],
  toolName: string,
  packageName: string,
): boolean {
  return tools.some(
    (tool) =>
      tool.name === toolName && hasPackageProvenance(tool, packageName),
  );
}

export function missingRequirements(
  tools: readonly ToolMetadata[],
  commands: readonly CommandMetadata[],
): MissingRequirement[] {
  const missing: MissingRequirement[] = [];

  if (!hasPlainPi(commands)) missing.push("pi-plain-workflow");

  const requiredRpivPackages = [
    {
      requirement: "@juicesharp/rpiv-ask-user-question",
      tools: ["ask_user_question"],
    },
    { requirement: "@juicesharp/rpiv-todo", tools: ["todo"] },
    {
      requirement: "@juicesharp/rpiv-web-tools",
      tools: ["web_search", "web_fetch"],
    },
  ] as const;

  for (const required of requiredRpivPackages) {
    const packageName = required.requirement.replace("@juicesharp/", "");
    const present = required.tools.every((toolName) =>
      hasRpivTool(tools, toolName, packageName),
    );
    if (!present) missing.push(required.requirement);
  }

  return missing;
}

