/**
 * Entity Node Component for React Flow Canvas
 */

'use client';

import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { Entity, SQLEntity, NoSQLEntity, SQLField, NoSQLField } from '@/lib/schema/types';
import { Database, Key, Link, MoreVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EntityNodeData {
  entity: Entity;
  onSelect: (entityId: string) => void;
  isSelected: boolean;
}

const EntityNode = memo(({ data, selected }: NodeProps<EntityNodeData>) => {
  const { entity, onSelect, isSelected } = data;
  const isSQLEntity = entity.type === 'sql';

  const primaryKeyFields = entity.constraints
    .filter((c) => c.type === 'primary')
    .flatMap((c) => c.fields);

  const foreignKeyFields = entity.constraints
    .filter((c) => c.type === 'foreign')
    .flatMap((c) => c.fields);

  return (
    <div
      className={cn(
        'bg-card border-2 rounded-lg shadow-xl min-w-[280px] max-w-[400px] transition-all',
        selected || isSelected ? 'border-primary shadow-2xl' : 'border-border'
      )}
      onClick={() => onSelect(entity.id)}
    >
      {/* Header */}
      <div
        className={cn(
          'px-4 py-3 border-b rounded-t-lg',
          isSQLEntity ? 'bg-blue-50 dark:bg-blue-950' : 'bg-green-50 dark:bg-green-950'
        )}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Database className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <h3 className="font-semibold text-sm truncate">{entity.displayName || entity.name}</h3>
          </div>
          <button className="p-1 hover:bg-accent rounded flex-shrink-0">
            <MoreVertical className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
        {entity.description && (
          <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
            {entity.description}
          </p>
        )}
      </div>

      {/* Fields */}
      <div className="divide-y divide-border max-h-[400px] overflow-y-auto">
        {entity.fields.slice(0, 20).map((field) => {
          const isPrimary = primaryKeyFields.includes(field.name);
          const isForeign = foreignKeyFields.includes(field.name);

          return (
            <div
              key={field.id}
              className={cn(
                'px-4 py-2 hover:bg-accent/50 transition-colors group',
                isPrimary && 'bg-primary/5'
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {isPrimary && <Key className="w-3 h-3 text-yellow-500 flex-shrink-0" />}
                  {isForeign && <Link className="w-3 h-3 text-blue-500 flex-shrink-0" />}
                  <span className={cn('text-xs font-medium truncate', isPrimary && 'font-bold')}>
                    {field.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-mono">
                    {formatDataType(field)}
                  </span>
                  {!field.nullable && (
                    <span className="text-[10px] font-bold text-red-500">*</span>
                  )}
                </div>
              </div>
              {field.description && (
                <p className="text-[10px] text-muted-foreground mt-1 line-clamp-1 pl-5">
                  {field.description}
                </p>
              )}
            </div>
          );
        })}
        {entity.fields.length > 20 && (
          <div className="px-4 py-2 text-xs text-muted-foreground text-center">
            +{entity.fields.length - 20} more fields
          </div>
        )}
        {entity.fields.length === 0 && (
          <div className="px-4 py-8 text-xs text-muted-foreground text-center">
            No fields defined
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 bg-muted/30 border-t rounded-b-lg flex items-center justify-between">
        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
          {entity.databaseType}
        </span>
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
          {entity.indexes.length > 0 && (
            <span>{entity.indexes.length} {entity.indexes.length === 1 ? 'index' : 'indexes'}</span>
          )}
          {entity.constraints.length > 0 && (
            <span>{entity.constraints.length} {entity.constraints.length === 1 ? 'constraint' : 'constraints'}</span>
          )}
        </div>
      </div>

      {/* Connection Handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="!bg-primary !border-primary"
        style={{ width: 12, height: 12 }}
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!bg-primary !border-primary"
        style={{ width: 12, height: 12 }}
      />
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-primary !border-primary"
        style={{ width: 12, height: 12 }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-primary !border-primary"
        style={{ width: 12, height: 12 }}
      />
    </div>
  );
});

EntityNode.displayName = 'EntityNode';

function formatDataType(field: SQLField | NoSQLField): string {
  const sqlField = field as SQLField;
  const nosqlField = field as NoSQLField;

  let type = field.dataType.toUpperCase();

  if (sqlField.length && ['VARCHAR', 'CHAR'].includes(type)) {
    type += `(${sqlField.length})`;
  } else if (sqlField.precision && ['DECIMAL', 'NUMERIC'].includes(type)) {
    type += sqlField.scale ? `(${sqlField.precision},${sqlField.scale})` : `(${sqlField.precision})`;
  }

  if (sqlField.unsigned) {
    type += ' UNSIGNED';
  }

  if (sqlField.autoIncrement) {
    type += ' AI';
  }

  return type;
}

export default EntityNode;
