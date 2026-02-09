/**
 * Entity Properties Panel - Right Sidebar
 */

'use client';

import React, { useState } from 'react';
import { useSchemaStore } from '@/lib/store/schema-store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  X,
  Plus,
  Trash2,
  Save,
  Edit,
  Database,
  List,
  Key,
  Link as LinkIcon,
  FileText,
  Settings,
  GripVertical,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SQLField, NoSQLField, SQLEntity, NoSQLEntity } from '@/lib/schema/types';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export default function EntityPropertiesPanel() {
  const {
    schema,
    selectedEntityId,
    selectEntity,
    updateEntity,
    deleteEntity,
    addField,
    updateField,
    deleteField,
    addIndex,
    addConstraint,
  } = useSchemaStore();

  const [activeTab, setActiveTab] = useState<'fields' | 'indexes' | 'constraints' | 'settings'>('fields');
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState('');
  const [newFieldDescription, setNewFieldDescription] = useState('');
  const [selectedIndexFields, setSelectedIndexFields] = useState<string[]>([]);
  const [indexName, setIndexName] = useState('');
  const [indexType, setIndexType] = useState<'btree' | 'hash' | 'unique'>('btree');
  const [constraintType, setConstraintType] = useState<'unique' | 'check' | 'foreign'>('unique');
  const [constraintFields, setConstraintFields] = useState<string[]>([]);
  const [constraintName, setConstraintName] = useState('');
  const [checkExpression, setCheckExpression] = useState('');
  const [expandedObjects, setExpandedObjects] = useState<Set<string>>(new Set());
  const [addingNestedTo, setAddingNestedTo] = useState<string | null>(null);
  const [nestedFieldName, setNestedFieldName] = useState('');
  const [nestedFieldType, setNestedFieldType] = useState('string');
  const [nestedFieldDescription, setNestedFieldDescription] = useState('');
  const [arrayItemType, setArrayItemType] = useState<Record<string, string>>({});
  const [expandedArrays, setExpandedArrays] = useState<Set<string>>(new Set());

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  if (!schema || !selectedEntityId) {
    return (
      <div className="w-96 border-l bg-muted/20 p-6 flex items-center justify-center">
        <div className="text-center">
          <Database className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Select an entity to view properties</p>
        </div>
      </div>
    );
  }

  const entity = schema.entities.find((e) => e.id === selectedEntityId);
  if (!entity) return null;

  const isSQLEntity = entity.type === 'sql';
  const defaultFieldType = isSQLEntity ? 'varchar' : 'string';
  
  // Set default type if not set
  if (!newFieldType) {
    setNewFieldType(defaultFieldType);
  }

  const handleAddField = () => {
    if (!newFieldName.trim()) return;

    const field: Partial<SQLField | NoSQLField> = {
      name: newFieldName,
      dataType: newFieldType as any,
      nullable: true,
      description: newFieldDescription.trim() || undefined,
    };

    if (isSQLEntity && newFieldType === 'varchar') {
      (field as SQLField).length = 255;
    }

    // Initialize schema array for object types
    if (!isSQLEntity && newFieldType === 'object') {
      (field as NoSQLField).schema = [];
    }

    addField(selectedEntityId, field as any);
    setNewFieldName('');
    setNewFieldType(defaultFieldType);
    setNewFieldDescription('');
  };

  const handleAddNestedField = (parentFieldId: string) => {
    if (!nestedFieldName.trim() || isSQLEntity) return;

    const parentField = entity.fields.find(f => f.id === parentFieldId) as NoSQLField;
    if (!parentField || parentField.dataType !== 'object') return;

    const nestedField: Partial<NoSQLField> = {
      id: `${parentFieldId}_${Date.now()}`,
      name: nestedFieldName,
      dataType: nestedFieldType as any,
      nullable: true,
      description: nestedFieldDescription.trim() || undefined,
    };

    // Initialize schema array for nested objects
    if (nestedFieldType === 'object') {
      nestedField.schema = [];
    }

    const updatedSchema = [...(parentField.schema || []), nestedField as NoSQLField];
    updateField(selectedEntityId, parentFieldId, { schema: updatedSchema });

    setNestedFieldName('');
    setNestedFieldType('string');
    setNestedFieldDescription('');
    setAddingNestedTo(null);
  };

  const handleDeleteNestedField = (parentFieldId: string, nestedFieldId: string) => {
    const parentField = entity.fields.find(f => f.id === parentFieldId) as NoSQLField;
    if (!parentField || !parentField.schema) return;

    const updatedSchema = parentField.schema.filter(f => f.id !== nestedFieldId);
    updateField(selectedEntityId, parentFieldId, { schema: updatedSchema });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = entity.fields.findIndex(f => f.id === active.id);
    const newIndex = entity.fields.findIndex(f => f.id === over.id);

    if (oldIndex !== -1 && newIndex !== -1) {
      const reorderedFields = arrayMove(entity.fields, oldIndex, newIndex);
      updateEntity(selectedEntityId, { fields: reorderedFields });
    }
  };

  const toggleObjectExpansion = (fieldId: string) => {
    setExpandedObjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(fieldId)) {
        newSet.delete(fieldId);
      } else {
        newSet.add(fieldId);
      }
      return newSet;
    });
  };

  const toggleArrayExpansion = (fieldId: string) => {
    setExpandedArrays(prev => {
      const newSet = new Set(prev);
      if (newSet.has(fieldId)) {
        newSet.delete(fieldId);
      } else {
        newSet.add(fieldId);
      }
      return newSet;
    });
  };

  const handleSetArrayItemType = (fieldId: string, itemType: string) => {
    setArrayItemType(prev => ({ ...prev, [fieldId]: itemType }));
    // Also update the field in the store
    const field = entity.fields.find(f => f.id === fieldId) as NoSQLField;
    if (field && field.dataType === 'array') {
      const updates: Partial<NoSQLField> = {};
      if (itemType === 'object') {
        updates.schema = field.schema || [];
      }
      updateField(selectedEntityId, fieldId, updates);
    }
  };

  const handleDeleteEntity = () => {
    if (confirm(`Are you sure you want to delete entity "${entity.name}"?`)) {
      deleteEntity(selectedEntityId);
    }
  };

  const tabs = [
    { id: 'fields', label: 'Fields', icon: List, count: entity.fields.length },
    { id: 'indexes', label: 'Indexes', icon: Key, count: entity.indexes.length },
    { id: 'constraints', label: 'Constraints', icon: LinkIcon, count: entity.constraints.length },
    { id: 'settings', label: 'Settings', icon: Settings, count: 0 },
  ] as const;

  return (
    <div className="w-96 border-l bg-background flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b bg-muted/30">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold truncate">{entity.name}</h2>
            <p className="text-xs text-muted-foreground mt-1">
              {entity.displayName || 'No display name'}
            </p>
          </div>
          <Button size="icon" variant="ghost" onClick={() => selectEntity(null)}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Entity Type Badge */}
        <div className="flex items-center gap-2">
          <span className={cn(
            'text-xs px-2 py-1 rounded-full font-medium',
            isSQLEntity ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300'
          )}>
            {entity.databaseType.toUpperCase()}
          </span>
          <span className="text-xs text-muted-foreground">
            {entity.type === 'sql' ? 'Table' : 'Collection'}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b bg-muted/10">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex-1 px-3 py-2.5 text-xs font-medium transition-colors flex items-center justify-center gap-1.5',
                activeTab === tab.id
                  ? 'border-b-2 border-primary text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
              {tab.count > 0 && (
                <span className="ml-1 text-xs bg-muted px-1.5 py-0.5 rounded">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'fields' && (
          <div className="space-y-3">
            {/* Add Field */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Add Field</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Field Name *
                  </label>
                  <Input
                    placeholder="e.g., email, price, status"
                    value={newFieldName}
                    onChange={(e) => setNewFieldName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleAddField()}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Data Type *
                  </label>
                  <select
                    value={newFieldType}
                    onChange={(e) => setNewFieldType(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {isSQLEntity ? (
                      <>
                        <optgroup label="String Types">
                          <option value="varchar">VARCHAR - Variable length text</option>
                          <option value="char">CHAR - Fixed length text</option>
                          <option value="text">TEXT - Large text content</option>
                        </optgroup>
                        <optgroup label="Numeric Types">
                          <option value="int">INT - Integer number</option>
                          <option value="bigint">BIGINT - Large integer</option>
                          <option value="decimal">DECIMAL - Precise decimal</option>
                          <option value="float">FLOAT - Floating point</option>
                        </optgroup>
                        <optgroup label="Date/Time">
                          <option value="date">DATE - Date only</option>
                          <option value="datetime">DATETIME - Date and time</option>
                          <option value="timestamp">TIMESTAMP - Unix timestamp</option>
                        </optgroup>
                        <optgroup label="Special Types">
                          <option value="boolean">BOOLEAN - True/false</option>
                          <option value="json">JSON - JSON data</option>
                          <option value="uuid">UUID - Unique identifier</option>
                        </optgroup>
                      </>
                    ) : (
                      <>
                        <optgroup label="Basic Types">
                          <option value="string">String - Text data</option>
                          <option value="number">Number - Numeric data</option>
                          <option value="boolean">Boolean - True/false</option>
                          <option value="date">Date - Date/time</option>
                        </optgroup>
                        <optgroup label="MongoDB Types">
                          <option value="objectId">ObjectId - Document reference</option>
                          <option value="array">Array - List of items</option>
                          <option value="object">Object - Nested document</option>
                          <option value="decimal128">Decimal128 - Precise decimal</option>
                        </optgroup>
                      </>
                    )}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Description (Optional)
                  </label>
                  <textarea
                    placeholder="Describe this field's purpose..."
                    value={newFieldDescription}
                    onChange={(e) => setNewFieldDescription(e.target.value)}
                    className="w-full min-h-[60px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <Button size="sm" onClick={handleAddField} className="w-full">
                  <Plus className="w-4 h-4" />
                  Add Field
                </Button>
              </CardContent>
            </Card>

            {/* Best Practices */}
            <Card className="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-500" />
                  Best Practices
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                {isSQLEntity ? (
                  <>
                    <div className="flex gap-2">
                      <span className="text-blue-500 flex-shrink-0">•</span>
                      <span>Always define a primary key for data integrity</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-blue-500 flex-shrink-0">•</span>
                      <span>Use VARCHAR for variable text, TEXT for large content</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-blue-500 flex-shrink-0">•</span>
                      <span>Add indexes on frequently queried fields</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-blue-500 flex-shrink-0">•</span>
                      <span>Use NOT NULL for required fields</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-blue-500 flex-shrink-0">•</span>
                      <span>TIMESTAMP is better than DATETIME for tracking changes</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <span className="text-green-500 flex-shrink-0">•</span>
                      <span>_id field is automatically created by MongoDB</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-green-500 flex-shrink-0">•</span>
                      <span>Use ObjectId for references to other collections</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-green-500 flex-shrink-0">•</span>
                      <span>Embed frequently accessed related data</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-green-500 flex-shrink-0">•</span>
                      <span>Reference rarely accessed or large documents</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-green-500 flex-shrink-0">•</span>
                      <span>Add indexes on fields used in queries</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Fields List */}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={entity.fields.map(f => f.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {entity.fields.map((field) => (
                    <SortableFieldItem
                      key={field.id}
                      field={field}
                      isEditing={editingFieldId === field.id}
                      isSQLEntity={isSQLEntity}
                      isExpanded={expandedObjects.has(field.id)}
                      isArrayExpanded={expandedArrays.has(field.id)}
                      isAddingNested={addingNestedTo === field.id}
                      nestedFieldName={nestedFieldName}
                      nestedFieldType={nestedFieldType}
                      nestedFieldDescription={nestedFieldDescription}
                      arrayItemType={arrayItemType[field.id]}
                      onEdit={() => setEditingFieldId(field.id)}
                      onSave={() => setEditingFieldId(null)}
                      onCancel={() => setEditingFieldId(null)}
                      onDelete={() => deleteField(selectedEntityId, field.id)}
                      onUpdate={(updates) => updateField(selectedEntityId, field.id, updates)}
                      onToggleExpand={() => toggleObjectExpansion(field.id)}
                      onToggleArrayExpand={() => toggleArrayExpansion(field.id)}
                      onStartAddNested={() => setAddingNestedTo(field.id)}
                      onCancelAddNested={() => {
                        setAddingNestedTo(null);
                        setNestedFieldName('');
                        setNestedFieldType('string');
                        setNestedFieldDescription('');
                      }}
                      onNestedFieldNameChange={setNestedFieldName}
                      onNestedFieldTypeChange={setNestedFieldType}
                      onNestedFieldDescriptionChange={setNestedFieldDescription}
                      onSetArrayItemType={(itemType) => handleSetArrayItemType(field.id, itemType)}
                      onAddNested={() => handleAddNestedField(field.id)}
                      onDeleteNested={(nestedId) => handleDeleteNestedField(field.id, nestedId)}
                    />
                  ))}
                  {entity.fields.length === 0 && (
                    <div className="text-center py-8 text-sm text-muted-foreground">
                      No fields defined. Add your first field above.
                    </div>
                  )}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        )}

        {activeTab === 'indexes' && (
          <div className="space-y-3">
            {/* Add Index */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Create Index</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Index Name (Optional)
                  </label>
                  <Input
                    placeholder="Auto-generated if empty"
                    value={indexName}
                    onChange={(e) => setIndexName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Index Type
                  </label>
                  <select
                    value={indexType}
                    onChange={(e) => setIndexType(e.target.value as any)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="btree">B-Tree (Default)</option>
                    <option value="hash">Hash</option>
                    <option value="unique">Unique</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Select Fields
                  </label>
                  <div className="space-y-1 max-h-32 overflow-y-auto border rounded-md p-2">
                    {entity.fields.map((field) => (
                      <label key={field.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/50 p-1 rounded">
                        <input
                          type="checkbox"
                          checked={selectedIndexFields.includes(field.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedIndexFields([...selectedIndexFields, field.id]);
                            } else {
                              setSelectedIndexFields(selectedIndexFields.filter(id => id !== field.id));
                            }
                          }}
                          className="rounded"
                        />
                        <span>{field.name}</span>
                        <span className="text-xs text-muted-foreground">({field.dataType})</span>
                      </label>
                    ))}
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    if (selectedIndexFields.length === 0) return;
                    const name = indexName || `idx_${entity.name.toLowerCase()}_${selectedIndexFields.map(id => entity.fields.find(f => f.id === id)?.name).join('_')}`;
                    addIndex(selectedEntityId, {
                      name,
                      fields: selectedIndexFields,
                      type: indexType,
                      unique: indexType === 'unique',
                    });
                    setSelectedIndexFields([]);
                    setIndexName('');
                    setIndexType('btree');
                  }}
                  disabled={selectedIndexFields.length === 0}
                  className="w-full"
                >
                  <Plus className="w-4 h-4" />
                  Add Index
                </Button>
              </CardContent>
            </Card>

            {/* Existing Indexes */}
            <div className="space-y-2">
              <h3 className="text-sm font-medium px-1">Existing Indexes ({entity.indexes.length})</h3>
              {entity.indexes.map((index) => (
                <Card key={index.name} className="group hover:shadow-md transition-shadow">
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Key className="w-3 h-3 text-yellow-500" />
                          <span className="font-medium text-sm truncate">{index.name}</span>
                          {index.unique && (
                            <span className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded">UNIQUE</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          {index.fields.map((fieldId) => {
                            const field = entity.fields.find(f => f.id === fieldId);
                            return field ? (
                              <span key={fieldId} className="text-xs bg-muted px-2 py-0.5 rounded">
                                {field.name}
                              </span>
                            ) : null;
                          })}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Type: {index.type || 'btree'}</p>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive hover:text-destructive-foreground"
                        onClick={() => {
                          const updatedIndexes = entity.indexes.filter(i => i.name !== index.name);
                          updateEntity(selectedEntityId, { indexes: updatedIndexes });
                        }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {entity.indexes.length === 0 && (
                <div className="text-center py-6 text-sm text-muted-foreground">
                  No indexes defined. Create your first index above.
                </div>
              )}
            </div>

            {/* Smart Suggestions */}
            <Card className="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-500" />
                  Smart Suggestions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {(() => {
                  const suggestions = [];
                  // Suggest index for fields that look like foreign keys
                  const fkFields = entity.fields.filter(f => 
                    f.name.endsWith('_id') || f.name.endsWith('Id') || 
                    f.dataType === 'uuid' || f.dataType === 'objectId'
                  );
                  fkFields.forEach(field => {
                    const hasIndex = entity.indexes.some(idx => idx.fields.includes(field.id));
                    if (!hasIndex) {
                      suggestions.push(
                        <div key={`fk-${field.id}`} className="flex gap-2 items-start">
                          <span className="text-blue-500 flex-shrink-0 mt-0.5">•</span>
                          <span className="text-foreground">Add index on <code className="bg-blue-100 dark:bg-blue-900/50 px-1 py-0.5 rounded">{field.name}</code> (likely a foreign key)</span>
                        </div>
                      );
                    }
                  });
                  
                  // Suggest unique index for email fields
                  const emailFields = entity.fields.filter(f => 
                    f.name.toLowerCase().includes('email')
                  );
                  emailFields.forEach(field => {
                    const hasUniqueIndex = entity.indexes.some(idx => 
                      idx.fields.includes(field.id) && idx.unique
                    );
                    if (!hasUniqueIndex) {
                      suggestions.push(
                        <div key={`email-${field.id}`} className="flex gap-2 items-start">
                          <span className="text-blue-500 flex-shrink-0 mt-0.5">•</span>
                          <span className="text-foreground">Add UNIQUE index on <code className="bg-blue-100 dark:bg-blue-900/50 px-1 py-0.5 rounded">{field.name}</code> to prevent duplicates</span>
                        </div>
                      );
                    }
                  });

                  // Suggest composite index for timestamp fields
                  const timestampFields = entity.fields.filter(f => 
                    f.dataType === 'timestamp' || f.dataType === 'datetime' ||
                    f.name.toLowerCase().includes('date') || f.name.toLowerCase().includes('time')
                  );
                  if (timestampFields.length > 0 && entity.indexes.length < 3) {
                    suggestions.push(
                      <div key="timestamp" className="flex gap-2 items-start">
                        <span className="text-blue-500 flex-shrink-0 mt-0.5">•</span>
                        <span className="text-foreground">Consider indexing timestamp fields for time-based queries</span>
                      </div>
                    );
                  }

                  return suggestions.length > 0 ? suggestions : (
                    <div className="text-muted-foreground">No suggestions at this time. Your indexes look good!</div>
                  );
                })()}
              </CardContent>
            </Card>

            {/* Best Practices */}
            <Card className="bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-900">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-green-500" />
                  Index Best Practices
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <div className="flex gap-2">
                  <span className="text-green-500 flex-shrink-0">•</span>
                  <span>Create indexes on foreign key columns for JOIN performance</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-green-500 flex-shrink-0">•</span>
                  <span>Index columns frequently used in WHERE clauses</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-green-500 flex-shrink-0">•</span>
                  <span>Use composite indexes for multi-column queries</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-green-500 flex-shrink-0">•</span>
                  <span>Don't over-index: each index slows down INSERT/UPDATE</span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'constraints' && (
          <div className="space-y-3">
            {/* Add Constraint */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Create Constraint</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Constraint Type
                  </label>
                  <select
                    value={constraintType}
                    onChange={(e) => setConstraintType(e.target.value as any)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="unique">UNIQUE - Prevent duplicate values</option>
                    <option value="check">CHECK - Custom validation rule</option>
                    <option value="foreign">FOREIGN KEY - Reference another table</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Constraint Name (Optional)
                  </label>
                  <Input
                    placeholder="Auto-generated if empty"
                    value={constraintName}
                    onChange={(e) => setConstraintName(e.target.value)}
                  />
                </div>
                {constraintType !== 'check' && (
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">
                      Select Fields
                    </label>
                    <div className="space-y-1 max-h-32 overflow-y-auto border rounded-md p-2">
                      {entity.fields.map((field) => (
                        <label key={field.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/50 p-1 rounded">
                          <input
                            type="checkbox"
                            checked={constraintFields.includes(field.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setConstraintFields([...constraintFields, field.id]);
                              } else {
                                setConstraintFields(constraintFields.filter(id => id !== field.id));
                              }
                            }}
                            className="rounded"
                          />
                          <span>{field.name}</span>
                          <span className="text-xs text-muted-foreground">({field.dataType})</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                {constraintType === 'check' && (
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">
                      CHECK Expression
                    </label>
                    <Input
                      placeholder="e.g., age >= 18, price > 0"
                      value={checkExpression}
                      onChange={(e) => setCheckExpression(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground mt-1">SQL expression that must be true</p>
                  </div>
                )}
                <Button
                  size="sm"
                  onClick={() => {
                    if (constraintType === 'check' && !checkExpression.trim()) return;
                    if (constraintType !== 'check' && constraintFields.length === 0) return;
                    
                    const name = constraintName || `${constraintType}_${entity.name.toLowerCase()}_${Date.now()}`;
                    
                    if (constraintType === 'unique') {
                      addConstraint(selectedEntityId, {
                        type: 'unique',
                        fields: constraintFields,
                        name,
                      } as any);
                    } else if (constraintType === 'check') {
                      addConstraint(selectedEntityId, {
                        type: 'check',
                        expression: checkExpression,
                        name,
                      } as any);
                    } else if (constraintType === 'foreign') {
                      addConstraint(selectedEntityId, {
                        type: 'foreign',
                        fields: constraintFields,
                        referenceEntity: 'TBD',
                        referenceFields: [],
                        name,
                      } as any);
                    }
                    
                    setConstraintFields([]);
                    setConstraintName('');
                    setCheckExpression('');
                  }}
                  disabled={constraintType === 'check' ? !checkExpression.trim() : constraintFields.length === 0}
                  className="w-full"
                >
                  <Plus className="w-4 h-4" />
                  Add Constraint
                </Button>
              </CardContent>
            </Card>

            {/* Existing Constraints */}
            <div className="space-y-2">
              <h3 className="text-sm font-medium px-1">Existing Constraints ({entity.constraints.length})</h3>
              {entity.constraints.map((constraint, idx) => (
                <Card key={idx} className="group hover:shadow-md transition-shadow">
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <LinkIcon className="w-3 h-3 text-purple-500" />
                          <span className="font-medium text-sm truncate">{constraint.name || 'Unnamed'}</span>
                          <span className="text-xs bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded uppercase">
                            {constraint.type.replace('_', ' ')}
                          </span>
                        </div>
                        {(constraint.type === 'unique' || constraint.type === 'primary' || constraint.type === 'foreign') && (
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            {(constraint as any).fields?.map((fieldId: string) => {
                              const field = entity.fields.find(f => f.id === fieldId);
                              return field ? (
                                <span key={fieldId} className="text-xs bg-muted px-2 py-0.5 rounded">
                                  {field.name}
                                </span>
                              ) : null;
                            })}
                          </div>
                        )}
                        {constraint.type === 'check' && (
                          <p className="text-xs text-muted-foreground mt-1 font-mono">
                            {(constraint as any).expression}
                          </p>
                        )}
                        {constraint.type === 'foreign' && (
                          <p className="text-xs text-muted-foreground mt-1">
                            References: {(constraint as any).referenceEntity || 'TBD'}
                          </p>
                        )}
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive hover:text-destructive-foreground"
                        onClick={() => {
                          const updatedConstraints = entity.constraints.filter((_, i) => i !== idx);
                          updateEntity(selectedEntityId, { constraints: updatedConstraints });
                        }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {entity.constraints.length === 0 && (
                <div className="text-center py-6 text-sm text-muted-foreground">
                  No constraints defined. Create your first constraint above.
                </div>
              )}
            </div>

            {/* Smart Suggestions */}
            <Card className="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-500" />
                  Smart Suggestions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {(() => {
                  const suggestions = [];
                  
                  // Check if primary key exists
                  const hasPrimaryKey = entity.fields.some(f => (f as any).isPrimary);
                  if (!hasPrimaryKey && isSQLEntity) {
                    suggestions.push(
                      <div key="pk" className="flex gap-2 items-start">
                        <span className="text-blue-500 flex-shrink-0 mt-0.5">•</span>
                        <span className="text-foreground">Add a PRIMARY KEY constraint - every table needs one</span>
                      </div>
                    );
                  }

                  // Suggest UNIQUE for email fields
                  const emailFields = entity.fields.filter(f => 
                    f.name.toLowerCase().includes('email')
                  );
                  emailFields.forEach(field => {
                    const hasUniqueConstraint = entity.constraints.some(c => 
                      c.type === 'unique' && c.fields?.includes(field.id)
                    );
                    if (!hasUniqueConstraint) {
                      suggestions.push(
                        <div key={`email-${field.id}`} className="flex gap-2 items-start">
                          <span className="text-blue-500 flex-shrink-0 mt-0.5">•</span>
                          <span className="text-foreground">Add UNIQUE constraint on <code className="bg-blue-100 dark:bg-blue-900/50 px-1 py-0.5 rounded">{field.name}</code></span>
                        </div>
                      );
                    }
                  });

                  // Suggest UNIQUE for username fields
                  const usernameFields = entity.fields.filter(f => 
                    f.name.toLowerCase().includes('username') || f.name.toLowerCase() === 'user_name'
                  );
                  usernameFields.forEach(field => {
                    const hasUniqueConstraint = entity.constraints.some(c => 
                      c.type === 'unique' && c.fields?.includes(field.id)
                    );
                    if (!hasUniqueConstraint) {
                      suggestions.push(
                        <div key={`username-${field.id}`} className="flex gap-2 items-start">
                          <span className="text-blue-500 flex-shrink-0 mt-0.5">•</span>
                          <span className="text-foreground">Add UNIQUE constraint on <code className="bg-blue-100 dark:bg-blue-900/50 px-1 py-0.5 rounded">{field.name}</code></span>
                        </div>
                      );
                    }
                  });

                  // Suggest CHECK for age fields
                  const ageFields = entity.fields.filter(f => 
                    f.name.toLowerCase().includes('age') && 
                    (f.dataType === 'int' || f.dataType === 'number')
                  );
                  if (ageFields.length > 0) {
                    const hasAgeCheck = entity.constraints.some(c => 
                      c.type === 'check' && c.expression?.includes('age')
                    );
                    if (!hasAgeCheck) {
                      suggestions.push(
                        <div key="age-check" className="flex gap-2 items-start">
                          <span className="text-blue-500 flex-shrink-0 mt-0.5">•</span>
                          <span className="text-foreground">Add CHECK constraint for age validation (e.g., age &gt;= 0)</span>
                        </div>
                      );
                    }
                  }

                  // Suggest CHECK for price fields
                  const priceFields = entity.fields.filter(f => 
                    f.name.toLowerCase().includes('price') || f.name.toLowerCase().includes('amount')
                  );
                  if (priceFields.length > 0) {
                    const hasPriceCheck = entity.constraints.some(c => 
                      c.type === 'check' && (c.expression?.includes('price') || c.expression?.includes('amount'))
                    );
                    if (!hasPriceCheck) {
                      suggestions.push(
                        <div key="price-check" className="flex gap-2 items-start">
                          <span className="text-blue-500 flex-shrink-0 mt-0.5">•</span>
                          <span className="text-foreground">Add CHECK constraint for price validation (e.g., price &gt; 0)</span>
                        </div>
                      );
                    }
                  }

                  // Suggest FOREIGN KEY for _id fields
                  const fkFields = entity.fields.filter(f => 
                    (f.name.endsWith('_id') || f.name.endsWith('Id')) && 
                    !(f as any).isPrimary
                  );
                  fkFields.forEach(field => {
                    const hasFKConstraint = entity.constraints.some(c => 
                      c.type === 'foreign' && (c as any).fields?.includes(field.id)
                    );
                    if (!hasFKConstraint) {
                      suggestions.push(
                        <div key={`fk-${field.id}`} className="flex gap-2 items-start">
                          <span className="text-blue-500 flex-shrink-0 mt-0.5">•</span>
                          <span className="text-foreground">Add FOREIGN KEY constraint on <code className="bg-blue-100 dark:bg-blue-900/50 px-1 py-0.5 rounded">{field.name}</code></span>
                        </div>
                      );
                    }
                  });

                  return suggestions.length > 0 ? suggestions : (
                    <div className="text-muted-foreground">No suggestions at this time. Your constraints look good!</div>
                  );
                })()}
              </CardContent>
            </Card>

            {/* Best Practices */}
            <Card className="bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-900">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-purple-500" />
                  Constraint Best Practices
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <div className="flex gap-2">
                  <span className="text-purple-500 flex-shrink-0">•</span>
                  <span>Use PRIMARY KEY for unique row identification</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-purple-500 flex-shrink-0">•</span>
                  <span>FOREIGN KEY ensures referential integrity</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-purple-500 flex-shrink-0">•</span>
                  <span>UNIQUE prevents duplicate values in columns</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-purple-500 flex-shrink-0">•</span>
                  <span>CHECK validates data meets specific conditions</span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">General</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Table/Collection Name</label>
                  <Input
                    value={entity.name}
                    onChange={(e) => updateEntity(selectedEntityId, { name: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Display Name</label>
                  <Input
                    value={entity.displayName || ''}
                    onChange={(e) => updateEntity(selectedEntityId, { displayName: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Description</label>
                  <textarea
                    value={entity.description || ''}
                    onChange={(e) => updateEntity(selectedEntityId, { description: e.target.value })}
                    className="w-full mt-1 min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                    placeholder="Describe this entity..."
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-destructive">Danger Zone</CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleDeleteEntity}
                  className="w-full"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Entity
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

// Sortable Field Item Component
interface SortableFieldItemProps {
  field: SQLField | NoSQLField;
  isEditing: boolean;
  isSQLEntity: boolean;
  isExpanded: boolean;
  isArrayExpanded: boolean;
  isAddingNested: boolean;
  nestedFieldName: string;
  nestedFieldType: string;
  nestedFieldDescription: string;
  arrayItemType?: string;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
  onUpdate: (updates: Partial<SQLField | NoSQLField>) => void;
  onToggleExpand: () => void;
  onToggleArrayExpand: () => void;
  onStartAddNested: () => void;
  onCancelAddNested: () => void;
  onNestedFieldNameChange: (value: string) => void;
  onNestedFieldTypeChange: (value: string) => void;
  onNestedFieldDescriptionChange: (value: string) => void;
  onSetArrayItemType: (itemType: string) => void;
  onAddNested: () => void;
  onDeleteNested: (nestedId: string) => void;
}

function SortableFieldItem({
  field,
  isEditing,
  isSQLEntity,
  isExpanded,
  isArrayExpanded,
  isAddingNested,
  nestedFieldName,
  nestedFieldType,
  nestedFieldDescription,
  arrayItemType,
  onEdit,
  onSave,
  onCancel,
  onDelete,
  onUpdate,
  onToggleExpand,
  onToggleArrayExpand,
  onStartAddNested,
  onCancelAddNested,
  onNestedFieldNameChange,
  onNestedFieldTypeChange,
  onNestedFieldDescriptionChange,
  onSetArrayItemType,
  onAddNested,
  onDeleteNested,
}: SortableFieldItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: field.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const isObject = !isSQLEntity && (field as NoSQLField).dataType === 'object';
  const isArray = !isSQLEntity && (field as NoSQLField).dataType === 'array';
  const nestedFields = isObject ? (field as NoSQLField).schema || [] : [];
  const hasStructure = (isObject || isArray) && nestedFields.length > 0;

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={cn(
        "group hover:shadow-md transition-shadow",
        isDragging && "shadow-lg ring-2 ring-blue-500"
      )}
    >
      <CardContent className="p-3">
        {isEditing ? (
          // Edit Mode
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Field Name
              </label>
              <Input
                value={field.name}
                onChange={(e) => onUpdate({ name: e.target.value })}
                className="h-8 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Data Type
              </label>
              <select
                value={field.dataType}
                onChange={(e) => onUpdate({ dataType: e.target.value as any })}
                className="flex h-8 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {isSQLEntity ? (
                  <>
                    <option value="varchar">VARCHAR</option>
                    <option value="int">INT</option>
                    <option value="bigint">BIGINT</option>
                    <option value="text">TEXT</option>
                    <option value="boolean">BOOLEAN</option>
                    <option value="date">DATE</option>
                    <option value="datetime">DATETIME</option>
                    <option value="timestamp">TIMESTAMP</option>
                    <option value="decimal">DECIMAL</option>
                    <option value="json">JSON</option>
                  </>
                ) : (
                  <>
                    <option value="string">String</option>
                    <option value="number">Number</option>
                    <option value="boolean">Boolean</option>
                    <option value="date">Date</option>
                    <option value="objectid">ObjectId</option>
                    <option value="array">Array</option>
                    <option value="object">Object</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Description
              </label>
              <textarea
                value={field.description || ''}
                onChange={(e) => onUpdate({ description: e.target.value })}
                placeholder="Describe this field..."
                className="w-full min-h-[60px] rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-center gap-4 flex-wrap">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={!field.nullable}
                  onChange={(e) => onUpdate({ nullable: !e.target.checked })}
                  className="rounded border-gray-300"
                />
                <span>Required (NOT NULL)</span>
              </label>
              {isSQLEntity && (
                <>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={field.isPrimary || false}
                      onChange={(e) => onUpdate({ isPrimary: e.target.checked })}
                      className="rounded border-gray-300"
                    />
                    <span>Primary Key</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={(field as SQLField).autoIncrement || false}
                      onChange={(e) => onUpdate({ autoIncrement: e.target.checked })}
                      className="rounded border-gray-300"
                    />
                    <span>Auto Increment</span>
                  </label>
                </>
              )}
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={onSave} className="flex-1">
                <Save className="w-3 h-3 mr-1" />
                Done
              </Button>
              <Button size="sm" variant="ghost" onClick={onCancel}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          // Display Mode
          <>
            <div className="flex items-start gap-2">
              <button
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing mt-1 text-muted-foreground hover:text-foreground transition-colors"
              >
                <GripVertical className="w-4 h-4" />
              </button>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {(isObject || isArray) && (
                    <button
                      onClick={isObject ? onToggleExpand : onToggleArrayExpand}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {(isObject ? isExpanded : isArrayExpanded) ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                    </button>
                  )}
                  <span className="font-medium text-sm truncate">{field.name}</span>
                  {field.isPrimary && <Key className="w-3 h-3 text-yellow-500" />}
                </div>
                
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-muted-foreground font-mono">
                    {field.dataType.toUpperCase()}
                    {isArray && arrayItemType && ` of ${arrayItemType.toUpperCase()}`}
                  </span>
                  {!field.nullable && (
                    <span className="text-xs text-red-500 font-bold">NOT NULL</span>
                  )}
                  {(field as SQLField).autoIncrement && (
                    <span className="text-xs text-blue-500 font-bold">AI</span>
                  )}
                  {hasStructure && (
                    <span className="text-xs text-purple-500">
                      {nestedFields.length} {nestedFields.length === 1 ? 'field' : 'fields'}
                    </span>
                  )}
                </div>
                
                {field.description && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {field.description}
                  </p>
                )}
              </div>
              
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  onClick={onEdit}
                >
                  <Edit className="w-3 h-3" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 hover:bg-destructive hover:text-destructive-foreground"
                  onClick={onDelete}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>

            {/* Nested Fields for Objects */}
            {isObject && isExpanded && (
              <div className="ml-6 mt-3 pl-3 border-l-2 border-purple-200 dark:border-purple-900 space-y-2">
                {nestedFields.map((nestedField) => (
                  <div
                    key={nestedField.id}
                    className="p-2 rounded bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-xs">{nestedField.name}</div>
                        <div className="text-xs text-muted-foreground font-mono mt-0.5">
                          {nestedField.dataType.toUpperCase()}
                        </div>
                        {nestedField.description && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {nestedField.description}
                          </p>
                        )}
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6"
                        onClick={() => onDeleteNested(nestedField.id)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))}

                {isAddingNested ? (
                  <div className="p-2 space-y-2 bg-background rounded border-2 border-dashed border-purple-300 dark:border-purple-700">
                    <Input
                      placeholder="Field name"
                      value={nestedFieldName}
                      onChange={(e) => onNestedFieldNameChange(e.target.value)}
                      className="h-7 text-xs"
                      autoFocus
                    />
                    <select
                      value={nestedFieldType}
                      onChange={(e) => onNestedFieldTypeChange(e.target.value)}
                      className="flex h-7 w-full rounded-md border border-input bg-background px-2 text-xs"
                    >
                      <option value="string">String</option>
                      <option value="number">Number</option>
                      <option value="boolean">Boolean</option>
                      <option value="date">Date</option>
                      <option value="objectid">ObjectId</option>
                      <option value="array">Array</option>
                      <option value="object">Object</option>
                    </select>
                    <textarea
                      placeholder="Description (optional)"
                      value={nestedFieldDescription}
                      onChange={(e) => onNestedFieldDescriptionChange(e.target.value)}
                      className="w-full min-h-[50px] rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                    />
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        onClick={onAddNested}
                        className="flex-1 h-7 text-xs"
                        disabled={!nestedFieldName.trim()}
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Add
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={onCancelAddNested}
                        className="h-7 text-xs"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={onStartAddNested}
                    className="w-full h-7 text-xs border-dashed border-purple-300 dark:border-purple-700"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Add Nested Field
                  </Button>
                )}
              </div>
            )}

            {/* Array Structure Definition */}
            {isArray && isArrayExpanded && (
              <div className="ml-6 mt-3 pl-3 border-l-2 border-blue-200 dark:border-blue-900 space-y-2">
                <div className="text-xs font-medium text-muted-foreground mb-2">Array Item Type</div>
                <select
                  value={arrayItemType || 'string'}
                  onChange={(e) => onSetArrayItemType(e.target.value)}
                  className="flex h-7 w-full rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="string">String</option>
                  <option value="number">Number</option>
                  <option value="boolean">Boolean</option>
                  <option value="date">Date</option>
                  <option value="objectid">ObjectId</option>
                  <option value="object">Object (with nested fields)</option>
                </select>
                
                {arrayItemType === 'object' && (
                  <>
                    <div className="mt-3 space-y-2">
                      <div className="text-xs font-medium text-blue-600 dark:text-blue-400">Object Structure</div>
                      {nestedFields.map((nestedField) => (
                        <div
                          key={nestedField.id}
                          className="p-2 rounded bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-xs">{nestedField.name}</div>
                              <div className="text-xs text-muted-foreground font-mono mt-0.5">
                                {nestedField.dataType.toUpperCase()}
                              </div>
                              {nestedField.description && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  {nestedField.description}
                                </p>
                              )}
                            </div>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6"
                              onClick={() => onDeleteNested(nestedField.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      ))}

                      {isAddingNested ? (
                        <div className="p-2 space-y-2 bg-background rounded border-2 border-dashed border-blue-300 dark:border-blue-700">
                          <Input
                            placeholder="Field name"
                            value={nestedFieldName}
                            onChange={(e) => onNestedFieldNameChange(e.target.value)}
                            className="h-7 text-xs"
                            autoFocus
                          />
                          <select
                            value={nestedFieldType}
                            onChange={(e) => onNestedFieldTypeChange(e.target.value)}
                            className="flex h-7 w-full rounded-md border border-input bg-background px-2 text-xs"
                          >
                            <option value="string">String</option>
                            <option value="number">Number</option>
                            <option value="boolean">Boolean</option>
                            <option value="date">Date</option>
                            <option value="objectid">ObjectId</option>
                          </select>
                          <textarea
                            placeholder="Description (optional)"
                            value={nestedFieldDescription}
                            onChange={(e) => onNestedFieldDescriptionChange(e.target.value)}
                            className="w-full min-h-[50px] rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                          />
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              onClick={onAddNested}
                              className="flex-1 h-7 text-xs"
                              disabled={!nestedFieldName.trim()}
                            >
                              <Plus className="w-3 h-3 mr-1" />
                              Add
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={onCancelAddNested}
                              className="h-7 text-xs"
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={onStartAddNested}
                          className="w-full h-7 text-xs border-dashed border-blue-300 dark:border-blue-700"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Define Object Field
                        </Button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
