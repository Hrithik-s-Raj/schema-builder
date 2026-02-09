/**
 * MongoDB Schema Adapter
 */

import { SchemaAdapter } from '../adapter';
import {
  Entity,
  Field,
  Constraint,
  Index,
  ValidationError,
  Schema,
  ExportOptions,
  NoSQLDataType,
  NoSQLEntity,
  NoSQLField,
} from '../types';
import { nanoid } from 'nanoid';

export class MongoDBAdapter extends SchemaAdapter {
  constructor() {
    super('mongodb');
  }

  getSupportedDataTypes(): NoSQLDataType[] {
    return [
      'string', 'number', 'boolean', 'date', 'objectId', 'array', 'object',
      'binary', 'decimal128', 'double', 'int32', 'int64', 'timestamp',
      'null', 'regex',
    ];
  }

  getDefaultFieldProperties(dataType: NoSQLDataType): Partial<Field> {
    const defaults: Record<string, Partial<NoSQLField>> = {
      'string': { required: false },
      'number': { required: false },
      'objectId': { required: false },
      'array': { required: false, schema: [] },
      'object': { required: false, schema: [] },
    };
    return defaults[dataType] || {};
  }

  validateEntity(entity: Entity): ValidationError[] {
    const errors: ValidationError[] = [];

    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(entity.name)) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        type: 'error',
        code: 'INVALID_COLLECTION_NAME',
        message: `Collection name '${entity.name}' is invalid.`,
        path: ['entities', entity.id, 'name'],
      });
    }

    // MongoDB doesn't require primary key but recommend _id
    const hasIdField = entity.fields.some(f => f.name === '_id');
    if (!hasIdField) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        type: 'info',
        code: 'RECOMMEND_ID_FIELD',
        message: `Collection '${entity.name}' will automatically have an _id field added by MongoDB.`,
        path: ['entities', entity.id, 'fields'],
      });
    }

    return errors;
  }

  validateField(field: Field, entity: Entity): ValidationError[] {
    const errors: ValidationError[] = [];
    const nosqlField = field as NoSQLField;

    if (!/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(field.name)) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        fieldId: field.id,
        type: 'error',
        code: 'INVALID_FIELD_NAME',
        message: `Field name '${field.name}' is invalid. Must start with letter, underscore, or $.`,
        path: ['entities', entity.id, 'fields', field.id, 'name'],
      });
    }

    if (!this.getSupportedDataTypes().includes(field.dataType as NoSQLDataType)) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        fieldId: field.id,
        type: 'error',
        code: 'UNSUPPORTED_DATA_TYPE',
        message: `Data type '${field.dataType}' is not supported by MongoDB.`,
        path: ['entities', entity.id, 'fields', field.id, 'dataType'],
      });
    }

    // Validate nested schema for arrays and objects
    if (['array', 'object'].includes(field.dataType) && nosqlField.schema) {
      for (const nestedField of nosqlField.schema) {
        errors.push(...this.validateField(nestedField, entity));
      }
    }

    // Validate ref field exists
    if (nosqlField.ref) {
      // This would need schema context to validate properly
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        fieldId: field.id,
        type: 'info',
        code: 'REFERENCE_VALIDATION',
        message: `Field '${field.name}' references collection '${nosqlField.ref}'. Ensure it exists.`,
        path: ['entities', entity.id, 'fields', field.id, 'ref'],
      });
    }

    return errors;
  }

  validateConstraint(constraint: Constraint, entity: Entity): ValidationError[] {
    const errors: ValidationError[] = [];

    // MongoDB doesn't have traditional constraints
    errors.push({
      id: nanoid(),
      entityId: entity.id,
      type: 'warning',
      code: 'CONSTRAINT_NOT_SUPPORTED',
      message: `MongoDB uses validation rules instead of traditional constraints.`,
      path: ['entities', entity.id, 'constraints', constraint.id],
    });

    return errors;
  }

  validateIndex(index: Index, entity: Entity): ValidationError[] {
    const errors: ValidationError[] = [];

    for (const fieldName of index.fields) {
      if (!entity.fields.find(f => f.name === fieldName)) {
        errors.push({
          id: nanoid(),
          entityId: entity.id,
          type: 'error',
          code: 'INVALID_INDEX_FIELD',
          message: `Index '${index.name}' references non-existent field '${fieldName}'.`,
          path: ['entities', entity.id, 'indexes', index.id],
        });
      }
    }

    return errors;
  }

  getRecommendations(entity: Entity): ValidationError[] {
    const recommendations: ValidationError[] = [];
    const nosqlEntity = entity as NoSQLEntity;

    // Recommend indexes for frequently queried fields
    if (entity.indexes.length === 0) {
      recommendations.push({
        id: nanoid(),
        entityId: entity.id,
        type: 'info',
        code: 'RECOMMEND_INDEXES',
        message: `Consider adding indexes for frequently queried fields.`,
        path: ['entities', entity.id, 'indexes'],
      });
    }

    // Recommend sharding for large collections
    if (!nosqlEntity.sharding && entity.fields.length > 20) {
      recommendations.push({
        id: nanoid(),
        entityId: entity.id,
        type: 'info',
        code: 'CONSIDER_SHARDING',
        message: `Consider sharding for large collections to improve scalability.`,
        path: ['entities', entity.id, 'sharding'],
      });
    }

    return recommendations;
  }

  generateSchema(schema: Schema, options: ExportOptions = { format: 'json', databaseType: 'mongodb' }): string {
    const collections = schema.entities.map(entity => this.generateCollectionSchema(entity as NoSQLEntity, options));
    
    if (options.format === 'json') {
      return JSON.stringify({
        database: schema.name,
        version: schema.version,
        collections: collections.map(c => JSON.parse(c)),
      }, null, options.indentation || 2);
    }

    // Generate MongoDB shell commands
    const lines: string[] = [];

    if (options.includeComments) {
      lines.push(`// MongoDB Schema: ${schema.name}`);
      lines.push(`// Version: ${schema.version}`);
      lines.push(`// Generated: ${new Date().toISOString()}`);
      lines.push('');
    }

    lines.push(`use ${schema.name};`);
    lines.push('');

    for (const entity of schema.entities as NoSQLEntity[]) {
      lines.push(this.generateCollectionCommands(entity, options));
      lines.push('');
    }

    return lines.join('\n');
  }

  private generateCollectionSchema(entity: NoSQLEntity, options: ExportOptions): string {
    const schema: any = {
      collection: entity.name,
      description: entity.description,
      fields: {},
    };

    for (const field of entity.fields as NoSQLField[]) {
      schema.fields[field.name] = this.generateFieldSchema(field);
    }

    if (entity.indexes.length > 0) {
      schema.indexes = entity.indexes.map(idx => ({
        name: idx.name,
        keys: Object.fromEntries(idx.fields.map((f, i) => [f, idx.order?.[i] === 'DESC' ? -1 : 1])),
        unique: idx.unique,
        sparse: idx.sparse,
      }));
    }

    if (entity.sharding) {
      schema.sharding = {
        shardKey: Object.fromEntries(entity.sharding.shardKey.map(k => [k, entity.sharding!.strategy === 'hashed' ? 'hashed' : 1])),
      };
    }

    return JSON.stringify(schema, null, options.indentation || 2);
  }

  private generateFieldSchema(field: NoSQLField): any {
    const fieldSchema: any = {
      type: field.dataType,
      required: field.required || false,
    };

    if (field.description) fieldSchema.description = field.description;
    if (field.defaultValue !== undefined) fieldSchema.default = field.defaultValue;
    if (field.min !== undefined) fieldSchema.min = field.min;
    if (field.max !== undefined) fieldSchema.max = field.max;
    if (field.match) fieldSchema.match = field.match;
    if (field.enum) fieldSchema.enum = field.enum;
    if (field.ref) fieldSchema.ref = field.ref;

    if (field.dataType === 'array' && field.schema) {
      fieldSchema.items = field.schema.length === 1 ? this.generateFieldSchema(field.schema[0]) : field.schema.map(f => this.generateFieldSchema(f));
    }

    if (field.dataType === 'object' && field.schema) {
      fieldSchema.properties = {};
      for (const nestedField of field.schema) {
        fieldSchema.properties[nestedField.name] = this.generateFieldSchema(nestedField);
      }
    }

    return fieldSchema;
  }

  private generateCollectionCommands(entity: NoSQLEntity, options: ExportOptions): string {
    const lines: string[] = [];

    if (options.includeComments && entity.description) {
      lines.push(`// ${entity.description}`);
    }

    // Create collection with validation
    lines.push(`db.createCollection("${entity.name}", {`);
    
    if (entity.validationLevel || entity.validationAction) {
      const validator = this.generateValidator(entity);
      lines.push(`  validator: ${JSON.stringify(validator, null, 2).split('\n').join('\n  ')},`);
      if (entity.validationLevel) {
        lines.push(`  validationLevel: "${entity.validationLevel}",`);
      }
      if (entity.validationAction) {
        lines.push(`  validationAction: "${entity.validationAction}",`);
      }
    }

    lines.push(`});`);

    // Create indexes
    if (options.includeIndexes && entity.indexes.length > 0) {
      lines.push('');
      for (const index of entity.indexes) {
        const keys = Object.fromEntries(index.fields.map((f, i) => [f, index.order?.[i] === 'DESC' ? -1 : 1]));
        const indexOptions: any = { name: index.name };
        if (index.unique) indexOptions.unique = true;
        if (index.sparse) indexOptions.sparse = true;
        lines.push(`db.${entity.name}.createIndex(${JSON.stringify(keys)}, ${JSON.stringify(indexOptions)});`);
      }
    }

    return lines.join('\n');
  }

  private generateValidator(entity: NoSQLEntity): any {
    const properties: any = {};
    const required: string[] = [];

    for (const field of entity.fields as NoSQLField[]) {
      if (field.required) {
        required.push(field.name);
      }
      properties[field.name] = this.generateFieldValidator(field);
    }

    return {
      $jsonSchema: {
        bsonType: 'object',
        required,
        properties,
      },
    };
  }

  private generateFieldValidator(field: NoSQLField): any {
    const validator: any = {
      bsonType: this.mapDataTypeToBsonType(field.dataType),
    };

    if (field.description) validator.description = field.description;
    if (field.min !== undefined) validator.minimum = field.min;
    if (field.max !== undefined) validator.maximum = field.max;
    if (field.match) validator.pattern = field.match;
    if (field.enum) validator.enum = field.enum;

    return validator;
  }

  private mapDataTypeToBsonType(dataType: NoSQLDataType): string {
    const mapping: Record<NoSQLDataType, string> = {
      'string': 'string',
      'number': 'number',
      'boolean': 'bool',
      'date': 'date',
      'objectId': 'objectId',
      'array': 'array',
      'object': 'object',
      'binary': 'binData',
      'decimal128': 'decimal',
      'double': 'double',
      'int32': 'int',
      'int64': 'long',
      'timestamp': 'timestamp',
      'null': 'null',
      'regex': 'regex',
      'map': 'object',
      'list': 'array',
      'set': 'array',
    };
    return mapping[dataType] || 'string';
  }

  generateMigration(oldSchema: Schema, newSchema: Schema, options: ExportOptions = { format: 'migration', databaseType: 'mongodb' }): string {
    const lines: string[] = [];

    lines.push(`// Migration: ${oldSchema.version} -> ${newSchema.version}`);
    lines.push(`// Generated: ${new Date().toISOString()}`);
    lines.push('');
    lines.push(`use ${newSchema.name};`);
    lines.push('');
    lines.push('// UP');
    lines.push('');

    const oldCollections = new Map(oldSchema.entities.map(e => [e.name, e]));
    const newCollections = new Map(newSchema.entities.map(e => [e.name, e]));

    for (const [name, entity] of newCollections) {
      if (!oldCollections.has(name)) {
        lines.push(this.generateCollectionCommands(entity as NoSQLEntity, options));
        lines.push('');
      }
    }

    for (const [name] of oldCollections) {
      if (!newCollections.has(name)) {
        lines.push(`db.${name}.drop();`);
        lines.push('');
      }
    }

    lines.push('');
    lines.push('// DOWN');
    lines.push('');

    for (const [name, entity] of newCollections) {
      if (!oldCollections.has(name)) {
        lines.push(`db.${name}.drop();`);
        lines.push('');
      }
    }

    for (const [name, entity] of oldCollections) {
      if (!newCollections.has(name)) {
        lines.push(this.generateCollectionCommands(entity as NoSQLEntity, options));
        lines.push('');
      }
    }

    return lines.join('\n');
  }
}
