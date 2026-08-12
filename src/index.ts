import { StringEnum } from "@earendil-works/pi-ai";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import {
  LOADER_TOOL_NAME,
  RPIV_CAPABILITIES,
  type DeferredCatalog,
  type RpivCapability,
  type RpivToolName,
  discoverDeferredTools,
  initialToolSet,
  toolsForCapabilities,
} from "./catalog.ts";
import { missingRequirements } from "./requirements.ts";

const CAPABILITY_LABELS: Record<RpivCapability, string> = {
  clarify: "structured user questions",
  plan: "visible multi-step task tracking",
  web: "live web search and URL fetching",
};

const parameters = Type.Object({
  capabilities: Type.Array(StringEnum(RPIV_CAPABILITIES), {
    description:
      "Capabilities to load: clarify for structured user decisions, plan for visible multi-step tracking, web for current information and URL content.",
    minItems: 1,
    uniqueItems: true,
  }),
});

function catalogNames(catalog: DeferredCatalog): RpivToolName[] {
  return Object.keys(catalog) as RpivToolName[];
}

function availableCapabilities(catalog: DeferredCatalog): RpivCapability[] {
  return RPIV_CAPABILITIES.filter((capability) =>
    Object.values(catalog).includes(capability),
  );
}

export default function piPlainRpiv(pi: ExtensionAPI): void {
  let deferredCatalog: DeferredCatalog = {};

  pi.registerTool({
    name: LOADER_TOOL_NAME,
    label: "Load RPIV Tools",
    description:
      "Load installed @juicesharp/rpiv utility tools only when needed. " +
      "Capabilities: clarify opens structured questions for material user decisions; " +
      "plan tracks several dependent steps in a visible todo list; " +
      "web searches current information and fetches specific URLs. " +
      "Loaded tools remain available for the rest of the session.",
    promptSnippet:
      "Load installed RPIV tools for structured questions, visible plans, or live-web research",
    promptGuidelines: [
      "Use rpiv_load only when its listed capability is needed, and request every capability already known to be needed in one call.",
    ],
    parameters,
    async execute(_toolCallId, params) {
      const requested = params.capabilities as RpivCapability[];
      const matched = toolsForCapabilities(deferredCatalog, requested);
      const active = pi.getActiveTools();
      const added = matched.filter((name) => !active.includes(name));

      if (added.length > 0) {
        pi.setActiveTools([...new Set([...active, ...added])]);
      }

      const unavailable = requested.filter(
        (capability) => !availableCapabilities(deferredCatalog).includes(capability),
      );
      const text =
        added.length > 0
          ? `Loaded RPIV tools: ${added.join(", ")}.`
          : matched.length > 0
            ? `Requested RPIV tools are already active: ${matched.join(", ")}.`
            : `No installed RPIV tools are available for: ${requested
                .map((capability) => CAPABILITY_LABELS[capability])
                .join(", ")}.`;

      return {
        content: [{ type: "text", text }],
        details: { requested, matched, added, unavailable },
      };
    },
  });

  // session_start has completed for every extension before resource discovery,
  // so conditional tools (and headless-mode removals) have settled here.
  pi.on("resources_discover", (_event, ctx) => {
    const active = pi.getActiveTools();
    const allTools = pi.getAllTools();
    const missing = missingRequirements(allTools, pi.getCommands());

    if (missing.length > 0) {
      deferredCatalog = {};
      pi.setActiveTools(active.filter((name) => name !== LOADER_TOOL_NAME));
      if (ctx.hasUI) {
        const installCommands = missing.map((requirement) =>
          requirement === "pi-plain-workflow"
            ? "pi install git:github.com/yanekyuk/pi-plain-workflow"
            : `pi install npm:${requirement}`,
        );
        ctx.ui.notify(
          `pi-plain-rpiv disabled; missing required packages: ${missing.join(", ")}.\n${installCommands.join("\n")}\nRun /reload after installation.`,
          "error",
        );
      }
      return;
    }

    deferredCatalog = discoverDeferredTools(allTools, active);
    const deferredNames = catalogNames(deferredCatalog);

    if (deferredNames.length === 0) {
      pi.setActiveTools(active.filter((name) => name !== LOADER_TOOL_NAME));
      return;
    }

    pi.setActiveTools(initialToolSet(active, deferredNames));
  });
}
