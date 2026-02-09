/**
 * Schema Canvas Designer - Main Component
 */

'use client';

import React, { useCallback, useMemo, useState, useRef, useEffect } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
  Connection,
  addEdge,
  useNodesState,
  useEdgesState,
  MarkerType,
  Panel,
  ReactFlowProvider,
  useReactFlow,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useSchemaStore } from '@/lib/store/schema-store';
import EntityNode from './entity-node';
import { Button } from '@/components/ui/button';
import {
  Plus,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Save,
  Download,
  LayoutGrid,
  GitBranch,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const nodeTypes = {
  entity: EntityNode,
};

function SchemaCanvasInner() {
  const {
    schema,
    selectedEntityId,
    selectEntity,
    addRelationship,
    updateEntity,
    validationErrors,
  } = useSchemaStore();

  const reactFlowInstance = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Convert schema entities to React Flow nodes
  useEffect(() => {
    if (!schema) return;

    const newNodes: Node[] = schema.entities.map((entity, index) => ({
      id: entity.id,
      type: 'entity',
      position: entity.position || {
        x: 100 + (index % 4) * 350,
        y: 100 + Math.floor(index / 4) * 300,
      },
      data: {
        entity,
        onSelect: selectEntity,
        isSelected: entity.id === selectedEntityId,
      },
    }));

    setNodes(newNodes);
  }, [schema, selectedEntityId, selectEntity, setNodes]);

  // Convert schema relationships to React Flow edges
  useEffect(() => {
    if (!schema) return;

    const newEdges: Edge[] = schema.relationships.map((relationship) => ({
      id: relationship.id,
      source: relationship.sourceEntity,
      target: relationship.targetEntity,
      type: 'smoothstep',
      animated: true,
      label: relationship.name,
      labelStyle: { fontSize: 10, fontWeight: 600 },
      labelBgStyle: { fill: 'hsl(var(--background))', fillOpacity: 0.9 },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 20,
        height: 20,
        color: 'hsl(var(--primary))',
      },
      style: {
        stroke: 'hsl(var(--primary))',
        strokeWidth: 2,
      },
    }));

    setEdges(newEdges);
  }, [schema, setEdges]);

  // Handle node position changes
  const onNodeDragStop = useCallback(
    (_event: any, node: Node) => {
      updateEntity(node.id, { position: node.position });
    },
    [updateEntity]
  );

  // Handle new connections (relationships)
  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;

      addRelationship({
        name: `rel_${connection.source}_${connection.target}`,
        type: 'one-to-many',
        sourceEntity: connection.source,
        targetEntity: connection.target,
        sourceFields: [],
        targetFields: [],
      });
    },
    [addRelationship]
  );

  // Auto-layout
  const handleAutoLayout = useCallback(() => {
    if (!nodes.length) return;

    const layoutedNodes = nodes.map((node, index) => {
      const col = index % 4;
      const row = Math.floor(index / 4);
      return {
        ...node,
        position: {
          x: 100 + col * 350,
          y: 100 + row * 300,
        },
      };
    });

    setNodes(layoutedNodes);
    layoutedNodes.forEach((node) => {
      updateEntity(node.id, { position: node.position });
    });

    setTimeout(() => {
      reactFlowInstance.fitView({ padding: 0.2 });
    }, 10);
  }, [nodes, setNodes, updateEntity, reactFlowInstance]);

  // Fit view
  const handleFitView = useCallback(() => {
    reactFlowInstance.fitView({ padding: 0.2, duration: 400 });
  }, [reactFlowInstance]);

  // Zoom controls
  const handleZoomIn = useCallback(() => {
    reactFlowInstance.zoomIn({ duration: 400 });
  }, [reactFlowInstance]);

  const handleZoomOut = useCallback(() => {
    reactFlowInstance.zoomOut({ duration: 400 });
  }, [reactFlowInstance]);

  // Error count
  const errorCount = useMemo(() => {
    return validationErrors.filter((e) => e.type === 'error').length;
  }, [validationErrors]);

  const warningCount = useMemo(() => {
    return validationErrors.filter((e) => e.type === 'warning').length;
  }, [validationErrors]);

  if (!schema) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-semibold mb-2">No Schema Loaded</h3>
          <p className="text-sm text-muted-foreground">Create or load a schema to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDragStop={onNodeDragStop}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-left"
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{
          type: 'smoothstep',
          animated: true,
        }}
      >
        <Background className="canvas-grid" gap={20} size={1} />
        <Controls showInteractive={false} />
        <MiniMap
          nodeColor={(node) => {
            return 'hsl(var(--primary))';
          }}
          maskColor="rgba(0, 0, 0, 0.1)"
          className="!bg-background !border-2 !border-border"
        />

        {/* Top toolbar */}
        <Panel position="top-left" className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={handleAutoLayout}>
            <LayoutGrid className="w-4 h-4" />
            Auto Layout
          </Button>
          <Button size="sm" variant="secondary" onClick={handleFitView}>
            <Maximize2 className="w-4 h-4" />
            Fit View
          </Button>
        </Panel>

        <Panel position="top-center" className="bg-background/95 backdrop-blur-sm border rounded-lg px-4 py-2 shadow-lg">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-sm font-semibold">{schema.name}</span>
            </div>
            <div className="h-4 w-px bg-border" />
            <span className="text-xs text-muted-foreground">
              {schema.entities.length} {schema.entities.length === 1 ? 'entity' : 'entities'}
            </span>
            <span className="text-xs text-muted-foreground">
              {schema.relationships.length} {schema.relationships.length === 1 ? 'relationship' : 'relationships'}
            </span>
            {errorCount > 0 && (
              <>
                <div className="h-4 w-px bg-border" />
                <span className="text-xs text-red-500 font-medium">{errorCount} errors</span>
              </>
            )}
            {warningCount > 0 && (
              <span className="text-xs text-yellow-500 font-medium">{warningCount} warnings</span>
            )}
          </div>
        </Panel>

        {/* Zoom controls */}
        <Panel position="top-right" className="flex flex-col gap-2">
          <Button size="icon" variant="secondary" onClick={handleZoomIn}>
            <ZoomIn className="w-4 h-4" />
          </Button>
          <Button size="icon" variant="secondary" onClick={handleZoomOut}>
            <ZoomOut className="w-4 h-4" />
          </Button>
        </Panel>

        {/* Bottom info */}
        <Panel position="bottom-right" className="bg-background/95 backdrop-blur-sm border rounded-lg px-3 py-1.5">
          <div className="flex items-center gap-2">
            <div className={cn(
              'w-2 h-2 rounded-full',
              errorCount === 0 ? 'bg-green-500' : 'bg-red-500'
            )} />
            <span className="text-xs text-muted-foreground">
              {errorCount === 0 ? 'Schema valid' : 'Schema has errors'}
            </span>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}

export default function SchemaCanvas() {
  return (
    <ReactFlowProvider>
      <SchemaCanvasInner />
    </ReactFlowProvider>
  );
}
