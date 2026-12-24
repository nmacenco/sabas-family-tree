"use client";
// src/components/tree/person-node.tsx
// A person on the canvas: the main button expands or collapses its descendants; the links
// open the profile or re-center the tree; "Info" pins the details panel (no hover on touch).
import { Handle, NodeToolbar, Position, type NodeProps } from "@xyflow/react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { PersonLifespan } from "@/components/persons/person-lifespan";
import { PersonName } from "@/components/persons/person-name";
import { useHoverPanel } from "@/hooks/use-hover-panel";
import { cn } from "@/lib/cn";
import { treeHref } from "@/lib/tree/url";
import type { PersonFlowNode } from "./flow-elements";
import { PersonNodeDetails } from "./person-node-details";

const HIDDEN_HANDLE = "opacity-0";
const ACTION =
  "rounded-sm text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring";

function Handles() {
  return (
    <>
      <Handle type="target" id="top" position={Position.Top} className={HIDDEN_HANDLE} />
      <Handle type="source" id="bottom" position={Position.Bottom} className={HIDDEN_HANDLE} />
      <Handle type="source" id="left" position={Position.Left} className={HIDDEN_HANDLE} />
      <Handle type="source" id="right" position={Position.Right} className={HIDDEN_HANDLE} />
    </>
  );
}

type ExpandState = Pick<PersonFlowNode["data"], "isExpanded" | "isLoading"> & { count: number };

function useExpandLabel({ isExpanded, isLoading, count }: ExpandState): string | null {
  const t = useTranslations("tree.node");
  if (count === 0) return null;
  if (isLoading) return t("loading");
  return isExpanded ? t("collapse") : t("expand", { count });
}

export function PersonNode({ data }: NodeProps<PersonFlowNode>) {
  const { person, isFocus, isExpanded, isLoading, onToggle } = data;
  const t = useTranslations("tree.node");
  const tName = useTranslations("persons.displayName");
  const panel = useHoverPanel();
  const name = person.name ?? tName("unknown");
  const canExpand = person.childCount > 0;
  const expandLabel = useExpandLabel({ isExpanded, isLoading, count: person.childCount });
  const panelId = `tree-details-${person.id}`;

  return (
    <div
      {...panel.triggerProps}
      aria-busy={isLoading}
      className={cn(
        "flex w-52 flex-col rounded-lg border bg-surface shadow-sm",
        isFocus ? "border-2 border-primary" : "border-border",
      )}
    >
      <Handles />
      <button
        type="button"
        onClick={() => onToggle(person.id)}
        disabled={!canExpand || isLoading}
        aria-expanded={canExpand ? isExpanded : undefined}
        className="nodrag nopan flex flex-col items-start gap-1 rounded-t-lg px-3 pt-3 pb-2 text-left enabled:hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="font-medium text-foreground">
          <PersonName name={person.name} isDoubtful={person.isDoubtful} />
        </span>
        <PersonLifespan birthYear={person.birthYear} deathYear={person.deathYear} />
        {expandLabel ? <span className="text-xs text-muted-foreground">{expandLabel}</span> : null}
      </button>
      <div className="nodrag nopan flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border px-3 py-2 text-xs">
        <Link
          href={`/persons/${person.id}`}
          aria-label={t("openProfileLabel", { name })}
          className={ACTION}
        >
          {t("openProfile")}
        </Link>
        {isFocus ? null : (
          <Link
            href={treeHref({ focusId: person.id })}
            aria-label={t("centerHereLabel", { name })}
            className={ACTION}
          >
            {t("centerHere")}
          </Link>
        )}
        <button
          type="button"
          onClick={panel.togglePinned}
          aria-expanded={panel.isPinned}
          aria-controls={panelId}
          aria-label={t("infoLabel", { name })}
          className={ACTION}
        >
          {t("info")}
        </button>
      </div>
      <NodeToolbar id={panelId} isVisible={panel.isOpen} position={Position.Bottom}>
        <PersonNodeDetails person={person} />
      </NodeToolbar>
    </div>
  );
}
