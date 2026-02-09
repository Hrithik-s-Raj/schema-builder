/**
 * Schema State Management with Zustand
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { nanoid } from 'nanoid';
import {
  Schema,
  Entity,
  Field,
  Constraint,
  Index,
  Relationship,
  DatabaseType,
  ValidationError,
  SchemaVersion,
} from '../schema/types';
import { AdapterFactory } from '../schema/factory';

interface SchemaState {
  // Current schema
  schema: Schema | null;
  
  // UI State
  selectedEntityId: string | null;
  selectedFieldId: string | null;
  selectedRelationshipId: string | null;
  
  // Validation
  validationErrors: ValidationError[];
  
  // History
  history: SchemaVersion[];
  historyIndex: number;
  
  // Actions
  createSchema: (name: string, databaseType: DatabaseType) => void;
  loadSchema: (schema: Schema) => void;
  
  // Entity operations
  addEntity: (entity: Omit<Entity, 'id' | 'fields' | 'constraints' | 'indexes'>) => void;
  updateEntity: (entityId: string, updates: Partial<Entity>) => void;
  deleteEntity: (entityId: string) => void;
  selectEntity: (entityId: string | null) => void;
  
  // Field operations
  addField: (entityId: string, field: Omit<Field, 'id'>) => void;
  updateField: (entityId: string, fieldId: string, updates: Partial<Field>) => void;
  deleteField: (entityId: string, fieldId: string) => void;
  selectField: (fieldId: string | null) => void;
  
  // Constraint operations
  addConstraint: (entityId: string, constraint: Omit<Constraint, 'id'>) => void;
  updateConstraint: (entityId: string, constraintId: string, updates: Partial<Constraint>) => void;
  deleteConstraint: (entityId: string, constraintId: string) => void;
  
  // Index operations
  addIndex: (entityId: string, index: Omit<Index, 'id'>) => void;
  updateIndex: (entityId: string, indexId: string, updates: Partial<Index>) => void;
  deleteIndex: (entityId: string, indexId: string) => void;
  
  // Relationship operations
  addRelationship: (relationship: Omit<Relationship, 'id'>) => void;
  updateRelationship: (relationshipId: string, updates: Partial<Relationship>) => void;
  deleteRelationship: (relationshipId: string) => void;
  selectRelationship: (relationshipId: string | null) => void;
  
  // Validation
  validateSchema: () => void;
  
  // Export
  exportSchema: (format: 'ddl' | 'json' | 'migration') => string;
  
  // Version control
  saveVersion: (changeLog?: string) => void;
  loadVersion: (versionId: string) => void;
  
  // Undo/Redo
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

export const useSchemaStore = create<SchemaState>()(
  immer((set, get) => ({
    schema: null,
    selectedEntityId: null,
    selectedFieldId: null,
    selectedRelationshipId: null,
    validationErrors: [],
    history: [],
    historyIndex: -1,

    createSchema: (name, databaseType) => {
      const schema: Schema = {
        id: nanoid(),
        name,
        version: '1.0.0',
        databaseType,
        databaseCategory: ['mysql', 'postgresql', 'sqlserver', 'oracle'].includes(databaseType) ? 'sql' : 'nosql',
        entities: [],
        relationships: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      set({ schema, validationErrors: [] });
    },

    loadSchema: (schema) => {
      set({ schema, validationErrors: [] });
      get().validateSchema();
    },

    addEntity: (entityData) => {
      set((state) => {
        if (!state.schema) return;

        const entity: Entity = {
          ...entityData,
          id: nanoid(),
          fields: [],
          constraints: [],
          indexes: [],
        } as Entity;

        state.schema.entities.push(entity);
        state.schema.updatedAt = new Date();
      });
      get().validateSchema();
    },

    updateEntity: (entityId, updates) => {
      set((state) => {
        if (!state.schema) return;

        const entity = state.schema.entities.find((e) => e.id === entityId);
        if (entity) {
          Object.assign(entity, updates);
          state.schema.updatedAt = new Date();
        }
      });
      get().validateSchema();
    },

    deleteEntity: (entityId) => {
      set((state) => {
        if (!state.schema) return;

        state.schema.entities = state.schema.entities.filter((e) => e.id !== entityId);
        state.schema.relationships = state.schema.relationships.filter(
          (r) => r.sourceEntity !== entityId && r.targetEntity !== entityId
        );
        state.schema.updatedAt = new Date();

        if (state.selectedEntityId === entityId) {
          state.selectedEntityId = null;
        }
      });
      get().validateSchema();
    },

    selectEntity: (entityId) => {
      set({ selectedEntityId: entityId, selectedFieldId: null });
    },

    addField: (entityId, fieldData) => {
      set((state) => {
        if (!state.schema) return;

        const entity = state.schema.entities.find((e) => e.id === entityId);
        if (entity) {
          const field: Field = {
            ...fieldData,
            id: nanoid(),
          } as Field;

          entity.fields.push(field);
          state.schema.updatedAt = new Date();
        }
      });
      get().validateSchema();
    },

    updateField: (entityId, fieldId, updates) => {
      set((state) => {
        if (!state.schema) return;

        const entity = state.schema.entities.find((e) => e.id === entityId);
        if (entity) {
          const field = entity.fields.find((f) => f.id === fieldId);
          if (field) {
            Object.assign(field, updates);
            state.schema.updatedAt = new Date();
          }
        }
      });
      get().validateSchema();
    },

    deleteField: (entityId, fieldId) => {
      set((state) => {
        if (!state.schema) return;

        const entity = state.schema.entities.find((e) => e.id === entityId);
        if (entity) {
          entity.fields = entity.fields.filter((f) => f.id !== fieldId);
          state.schema.updatedAt = new Date();

          if (state.selectedFieldId === fieldId) {
            state.selectedFieldId = null;
          }
        }
      });
      get().validateSchema();
    },

    selectField: (fieldId) => {
      set({ selectedFieldId: fieldId });
    },

    addConstraint: (entityId, constraintData) => {
      set((state) => {
        if (!state.schema) return;

        const entity = state.schema.entities.find((e) => e.id === entityId);
        if (entity) {
          const constraint: Constraint = {
            ...constraintData,
            id: nanoid(),
          } as Constraint;

          entity.constraints.push(constraint);
          state.schema.updatedAt = new Date();
        }
      });
      get().validateSchema();
    },

    updateConstraint: (entityId, constraintId, updates) => {
      set((state) => {
        if (!state.schema) return;

        const entity = state.schema.entities.find((e) => e.id === entityId);
        if (entity) {
          const constraint = entity.constraints.find((c) => c.id === constraintId);
          if (constraint) {
            Object.assign(constraint, updates);
            state.schema.updatedAt = new Date();
          }
        }
      });
      get().validateSchema();
    },

    deleteConstraint: (entityId, constraintId) => {
      set((state) => {
        if (!state.schema) return;

        const entity = state.schema.entities.find((e) => e.id === entityId);
        if (entity) {
          entity.constraints = entity.constraints.filter((c) => c.id !== constraintId);
          state.schema.updatedAt = new Date();
        }
      });
      get().validateSchema();
    },

    addIndex: (entityId, indexData) => {
      set((state) => {
        if (!state.schema) return;

        const entity = state.schema.entities.find((e) => e.id === entityId);
        if (entity) {
          const index: Index = {
            ...indexData,
            id: nanoid(),
          };

          entity.indexes.push(index);
          state.schema.updatedAt = new Date();
        }
      });
      get().validateSchema();
    },

    updateIndex: (entityId, indexId, updates) => {
      set((state) => {
        if (!state.schema) return;

        const entity = state.schema.entities.find((e) => e.id === entityId);
        if (entity) {
          const index = entity.indexes.find((i) => i.id === indexId);
          if (index) {
            Object.assign(index, updates);
            state.schema.updatedAt = new Date();
          }
        }
      });
      get().validateSchema();
    },

    deleteIndex: (entityId, indexId) => {
      set((state) => {
        if (!state.schema) return;

        const entity = state.schema.entities.find((e) => e.id === entityId);
        if (entity) {
          entity.indexes = entity.indexes.filter((i) => i.id !== indexId);
          state.schema.updatedAt = new Date();
        }
      });
      get().validateSchema();
    },

    addRelationship: (relationshipData) => {
      set((state) => {
        if (!state.schema) return;

        const relationship: Relationship = {
          ...relationshipData,
          id: nanoid(),
        };

        state.schema.relationships.push(relationship);
        state.schema.updatedAt = new Date();
      });
      get().validateSchema();
    },

    updateRelationship: (relationshipId, updates) => {
      set((state) => {
        if (!state.schema) return;

        const relationship = state.schema.relationships.find((r) => r.id === relationshipId);
        if (relationship) {
          Object.assign(relationship, updates);
          state.schema.updatedAt = new Date();
        }
      });
      get().validateSchema();
    },

    deleteRelationship: (relationshipId) => {
      set((state) => {
        if (!state.schema) return;

        state.schema.relationships = state.schema.relationships.filter((r) => r.id !== relationshipId);
        state.schema.updatedAt = new Date();

        if (state.selectedRelationshipId === relationshipId) {
          state.selectedRelationshipId = null;
        }
      });
      get().validateSchema();
    },

    selectRelationship: (relationshipId) => {
      set({ selectedRelationshipId: relationshipId });
    },

    validateSchema: () => {
      const { schema } = get();
      if (!schema) {
        set({ validationErrors: [] });
        return;
      }

      const adapter = AdapterFactory.getAdapter(schema.databaseType);
      const errors = adapter.validateSchema(schema);
      set({ validationErrors: errors });
    },

    exportSchema: (format) => {
      const { schema } = get();
      if (!schema) return '';

      const adapter = AdapterFactory.getAdapter(schema.databaseType);
      return adapter.generateSchema(schema, {
        format,
        databaseType: schema.databaseType,
        includeComments: true,
        includeConstraints: true,
        includeIndexes: true,
        includeIfNotExists: true,
        indentation: 2,
      });
    },

    saveVersion: (changeLog) => {
      const { schema } = get();
      if (!schema) return;

      const version: SchemaVersion = {
        id: nanoid(),
        schemaId: schema.id,
        version: schema.version,
        schema: JSON.parse(JSON.stringify(schema)),
        changeLog,
        createdAt: new Date(),
      };

      set((state) => {
        state.history.push(version);
        state.historyIndex = state.history.length - 1;
      });
    },

    loadVersion: (versionId) => {
      const { history } = get();
      const version = history.find((v) => v.id === versionId);
      if (version) {
        set({ schema: JSON.parse(JSON.stringify(version.schema)) });
        get().validateSchema();
      }
    },

    undo: () => {
      const { historyIndex, history } = get();
      if (historyIndex > 0) {
        set({ historyIndex: historyIndex - 1 });
        const version = history[historyIndex - 1];
        set({ schema: JSON.parse(JSON.stringify(version.schema)) });
        get().validateSchema();
      }
    },

    redo: () => {
      const { historyIndex, history } = get();
      if (historyIndex < history.length - 1) {
        set({ historyIndex: historyIndex + 1 });
        const version = history[historyIndex + 1];
        set({ schema: JSON.parse(JSON.stringify(version.schema)) });
        get().validateSchema();
      }
    },

    canUndo: () => {
      const { historyIndex } = get();
      return historyIndex > 0;
    },

    canRedo: () => {
      const { historyIndex, history } = get();
      return historyIndex < history.length - 1;
    },
  }))
);
