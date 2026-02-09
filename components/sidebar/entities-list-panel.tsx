/**
 * Entities List Panel - Left Sidebar
 */

'use client';

import React, { useState } from 'react';
import { useSchemaStore } from '@/lib/store/schema-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import ValidationPanel from '@/components/validation/validation-panel';
import {
  Plus,
  Database,
  Table,
  Search,
  AlertCircle,
  CheckCircle,
  FileJson,
  Download,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { DatabaseType } from '@/lib/schema/types';

export default function EntitiesListPanel() {
  const {
    schema,
    addEntity,
    selectEntity,
    selectedEntityId,
    validationErrors,
    exportSchema,
  } = useSchemaStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [showNewEntityDialog, setShowNewEntityDialog] = useState(false);
  const [newEntityName, setNewEntityName] = useState('');

  const filteredEntities = schema?.entities.filter((entity) =>
    entity.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entity.displayName?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const handleAddEntity = () => {
    if (!newEntityName.trim() || !schema) return;

    const entityData: any = {
      name: newEntityName,
      type: schema.databaseCategory === 'sql' ? 'sql' : 'nosql',
      databaseType: schema.databaseType,
    };

    addEntity(entityData);
    setNewEntityName('');
    setShowNewEntityDialog(false);
  };

  const getEntityErrors = (entityId: string) => {
    return validationErrors.filter((e) => e.entityId === entityId && e.type === 'error').length;
  };

  const handleExportDDL = () => {
    if (!schema) return;
    const ddl = exportSchema(schema.databaseCategory === 'sql' ? 'ddl' : 'json');
    const blob = new Blob([ddl], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${schema.name}-schema.${schema.databaseCategory === 'sql' ? 'sql' : 'json'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!schema) {
    return (
      <div className="w-80 border-r bg-muted/20 p-6 flex items-center justify-center">
        <div className="text-center">
          <Database className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No schema loaded</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-80 border-r bg-background flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Entities</h2>
          <Button
            size="icon"
            variant="default"
            onClick={() => setShowNewEntityDialog(true)}
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search entities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* New Entity Dialog */}
      {showNewEntityDialog && (
        <div className="p-4 border-b bg-accent/50">
          <h3 className="text-sm font-medium mb-3">New Entity</h3>
          <div className="space-y-2">
            <Input
              placeholder="Entity name (e.g., users, products)"
              value={newEntityName}
              onChange={(e) => setNewEntityName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddEntity()}
              autoFocus
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAddEntity} className="flex-1">
                Create
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowNewEntityDialog(false);
                  setNewEntityName('');
                }}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Entities List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {filteredEntities.map((entity) => {
          const errorCount = getEntityErrors(entity.id);
          const isSelected = entity.id === selectedEntityId;

          return (
            <Card
              key={entity.id}
              className={cn(
                'cursor-pointer transition-all hover:shadow-md',
                isSelected && 'ring-2 ring-primary shadow-lg'
              )}
              onClick={() => selectEntity(entity.id)}
            >
              <CardContent className="p-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Table className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <span className="font-medium text-sm truncate">{entity.name}</span>
                    </div>
                    {entity.displayName && (
                      <p className="text-xs text-muted-foreground mt-1 truncate">
                        {entity.displayName}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-muted-foreground">
                        {entity.fields.length} fields
                      </span>
                      {entity.indexes.length > 0 && (
                        <>
                          <span className="text-xs text-muted-foreground">•</span>
                          <span className="text-xs text-muted-foreground">
                            {entity.indexes.length} indexes
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex-shrink-0 ml-2">
                    {errorCount > 0 ? (
                      <AlertCircle className="w-4 h-4 text-red-500" />
                    ) : (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {filteredEntities.length === 0 && searchQuery && (
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground">No entities found</p>
          </div>
        )}

        {schema.entities.length === 0 && (
          <div className="text-center py-12">
            <Database className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground mb-4">
              No entities yet. Create your first entity to get started.
            </p>
            <Button size="sm" onClick={() => setShowNewEntityDialog(true)}>
              <Plus className="w-4 h-4" />
              Create Entity
            </Button>
          </div>
        )}
      </div>

      {/* Validation Panel */}
      {validationErrors.length > 0 && (
        <div className="p-4 border-t max-h-64 overflow-y-auto">
          <ValidationPanel errors={validationErrors} />
        </div>
      )}

      {/* Footer Actions */}
      <div className="p-4 border-t space-y-2">
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={handleExportDDL}
          disabled={schema.entities.length === 0}
        >
          <Download className="w-4 h-4" />
          Export Schema
        </Button>

        {/* Stats */}
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
          <span>{schema.entities.length} entities</span>
          <span>{schema.relationships.length} relationships</span>
        </div>
      </div>
    </div>
  );
}
