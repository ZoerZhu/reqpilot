"use client";

import { Background, Controls, ReactFlow, type Edge, type Node } from "@xyflow/react";

import type { UiPageSpec } from "@/lib/api/contracts";

export function FlowCanvas({ pages, onSelect }: { pages: UiPageSpec[]; onSelect: (pageId: string) => void }) {
  const nodes: Node[] = pages.map((page, index) => ({
    id: page.pageId,
    data: { label: page.title },
    position: { x: (index % 3) * 190 + 20, y: Math.floor(index / 3) * 105 + 32 },
    style: {
      border: "1px solid rgba(17,17,18,.12)",
      borderRadius: 16,
      background: "rgba(255,255,255,.88)",
      padding: 8,
      fontSize: 13,
      width: 145,
      boxShadow: "0 12px 30px rgba(17,17,18,.05)",
    },
  }));
  const edges: Edge[] = pages.slice(1).map((page, index) => ({
    id: `${pages[index].pageId}-${page.pageId}`,
    source: pages[index].pageId,
    target: page.pageId,
    style: { stroke: "#a3a3a3" },
  }));

  return (
    <div className="flow-wrap">
      <ReactFlow
        fitView
        nodes={nodes}
        edges={edges}
        nodesDraggable={false}
        nodesConnectable={false}
        onNodeClick={(_, node) => onSelect(node.id)}
      >
        <Background color="#d8d8d8" gap={18} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
