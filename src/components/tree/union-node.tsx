// src/components/tree/union-node.tsx
import { Handle, Position } from "@xyflow/react";

const HIDDEN_HANDLE = "opacity-0";

/** A dot between two partners; their children hang from it. */
export function UnionNode() {
  return (
    <div aria-hidden="true" className="size-3 rounded-full bg-muted-foreground">
      <Handle type="target" id="left" position={Position.Left} className={HIDDEN_HANDLE} />
      <Handle type="target" id="right" position={Position.Right} className={HIDDEN_HANDLE} />
      <Handle type="source" id="bottom" position={Position.Bottom} className={HIDDEN_HANDLE} />
    </div>
  );
}
