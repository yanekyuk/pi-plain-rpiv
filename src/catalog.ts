export const LOADER_TOOL_NAME = "rpiv_load";

export const RPIV_CAPABILITIES = ["clarify", "plan", "web"] as const;
export type RpivCapability = (typeof RPIV_CAPABILITIES)[number];

export const RPIV_TOOL_SPECS = [
  {
    name: "ask_user_question",
    capability: "clarify",
    packageName: "rpiv-ask-user-question",
  },
  { name: "todo", capability: "plan", packageName: "rpiv-todo" },
  { name: "web_search", capability: "web", packageName: "rpiv-web-tools" },
  { name: "web_fetch", capability: "web", packageName: "rpiv-web-tools" },
] as const;

export type RpivToolName = (typeof RPIV_TOOL_SPECS)[number]["name"];
export type DeferredCatalog = Partial<Record<RpivToolName, RpivCapability>>;

export interface ToolMetadata {
  name: string;
  sourceInfo?: {
    path?: string;
    source?: string;
  };
}

export function hasPackageProvenance(tool: ToolMetadata, packageName: string): boolean {
  const provenance = [tool.sourceInfo?.path, tool.sourceInfo?.source]
    .filter((value): value is string => typeof value === "string")
    .join("/")
    .replaceAll("\\", "/");

  return (
    provenance.includes(`@juicesharp/${packageName}`) ||
    provenance.split("/").includes(packageName)
  );
}

export function discoverDeferredTools(
  allTools: readonly ToolMetadata[],
  activeToolNames: readonly string[],
): DeferredCatalog {
  const active = new Set(activeToolNames);
  const catalog: DeferredCatalog = {};

  for (const spec of RPIV_TOOL_SPECS) {
    const match = allTools.find(
      (tool) =>
        tool.name === spec.name &&
        active.has(tool.name) &&
        hasPackageProvenance(tool, spec.packageName),
    );
    if (match) catalog[spec.name] = spec.capability;
  }

  return catalog;
}

export function initialToolSet(
  activeToolNames: readonly string[],
  deferredToolNames: readonly string[],
): string[] {
  const deferred = new Set(deferredToolNames);
  const next: string[] = [];

  for (const name of activeToolNames) {
    if (deferred.has(name) || next.includes(name)) continue;
    next.push(name);
  }

  if (!next.includes(LOADER_TOOL_NAME)) next.push(LOADER_TOOL_NAME);
  return next;
}

export function toolsForCapabilities(
  catalog: DeferredCatalog,
  capabilities: readonly RpivCapability[],
): RpivToolName[] {
  const requested = new Set(capabilities);
  return RPIV_TOOL_SPECS.filter(
    (spec) => catalog[spec.name] === spec.capability && requested.has(spec.capability),
  ).map((spec) => spec.name);
}
