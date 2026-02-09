/**
 * PostgreSQL Schema Adapter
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
  SQLDataType,
  SQLEntity,
  SQLField,
} from '../types';
import { nanoid } from 'nanoid';

export class PostgreSQLAdapter extends SchemaAdapter {
  constructor() {
    super('postgresql');
  }

  getSupportedDataTypes(): SQLDataType[] {
    return [
      'varchar', 'char', 'text',
      'int', 'integer', 'bigint', 'smallint',
      'decimal', 'numeric', 'float', 'double', 'real',
      'boolean', 'bool',
      'date', 'timestamp', 'time',
      'json', 'jsonb', 'xml',
      'uuid', 'serial', 'bigserial',
      'blob', 'binary',
    ];
  }

  getDefaultFieldProperties(dataType: SQLDataType): Partial<Field> {
    const defaults: Record<string, Partial<SQLField>> = {
      'varchar': { length: 255 },
      'char': { length: 50 },
      'decimal': { precision: 10, scale: 2 },
      'numeric': { precision: 10, scale: 2 },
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
        code: 'INVALID_ENTITY_NAME',
        message: `Entity name '${entity.name}' is invalid.`,
        path: ['entities', entity.id, 'name'],
      });
    }

    const hasPrimaryKey = entity.constraints.some(c => c.type === 'primary');
    if (!hasPrimaryKey) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        type: 'warning',
        code: 'MISSING_PRIMARY_KEY',
        message: `Entity '${entity.name}' has no primary key.`,
        path: ['entities', entity.id, 'constraints'],
      });
    }

    return errors;
  }

  validateField(field: Field, entity: Entity): ValidationError[] {
    const errors: ValidationError[] = [];
    const sqlField = field as SQLField;

    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(field.name)) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        fieldId: field.id,
        type: 'error',
        code: 'INVALID_FIELD_NAME',
        message: `Field name '${field.name}' is invalid.`,
        path: ['entities', entity.id, 'fields', field.id, 'name'],
      });
    }

    if (!this.getSupportedDataTypes().includes(field.dataType as SQLDataType)) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        fieldId: field.id,
        type: 'error',
        code: 'UNSUPPORTED_DATA_TYPE',
        message: `Data type '${field.dataType}' is not supported by PostgreSQL.`,
        path: ['entities', entity.id, 'fields', field.id, 'dataType'],
      });
    }

    return errors;
  }

  validateConstraint(constraint: Constraint, entity: Entity): ValidationError[] {
    const errors: ValidationError[] = [];

    if (constraint.type === 'primary') {
      for (const fieldName of constraint.fields) {
        if (!entity.fields.find(f => f.name === fieldName)) {
          errors.push({
            id: nanoid(),
            entityId: entity.id,
            type: 'error',
            code: 'INVALID_PRIMARY_KEY_FIELD',
            message: `Primary key references non-existent field '${fieldName}'.`,
            path: ['entities', entity.id, 'constraints', constraint.id],
          });
        }
      }
    }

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

    // Recommend JSONB over JSON
    for (const field of entity.fields) {
      if (field.dataType === 'json') {
        recommendations.push({
          id: nanoid(),
          entityId: entity.id,
          fieldId: field.id,
          type: 'info',
          code: 'RECOMMEND_JSONB',
          message: `Consider using JSONB instead of JSON for better performance and indexing.`,
          path: ['entities', entity.id, 'fields', field.id, 'dataType'],
        });
      }
    }

    return recommendations;
  }

  generateSchema(schema: Schema, options: ExportOptions = { format: 'ddl', databaseType: 'postgresql' }): string {
    const lines: string[] = [];
    const indent = ' '.repeat(options.indentation || 2);

    if (options.includeComments) {
      lines.push(`-- PostgreSQL Schema: ${schema.name}`);
      lines.push(`-- Version: ${schema.version}`);
      lines.push(`-- Generated: ${new Date().toISOString()}`);
      lines.push('');
    }

    if (options.schemaName) {
      lines.push(`CREATE SCHEMA IF NOT EXISTS ${options.schemaName};`);
      lines.push(`SET search_path TO ${options.schemaName};`);
      lines.push('');
    }

    if (options.includeDropStatements) {
      for (const entity of schema.entities) {
        lines.push(`DROP TABLE IF EXISTS "${entity.name}" CASCADE;`);
      }
      lines.push('');
    }

    for (const entity of schema.entities as SQLEntity[]) {
      lines.push(this.generateCreateTable(entity, options, indent));
      lines.push('');
    }

    return lines.join('\n');
  }

  private generateCreateTable(entity: SQLEntity, options: ExportOptions, indent: string): string {
    const lines: string[] = [];

    if (options.includeComments && entity.description) {
      lines.push(`-- ${entity.description}`);
    }

    const ifNotExists = options.includeIfNotExists ? 'IF NOT EXISTS ' : '';
    lines.push(`CREATE TABLE ${ifNotExists}"${entity.name}" (`);

    const fieldLines: string[] = [];
    for (const field of entity.fields as SQLField[]) {
      fieldLines.push(indent + this.generateFieldDefinition(field));
    }

    const primaryKey = entity.constraints.find(c => c.type === 'primary');
    if (primaryKey && options.includeConstraints) {
      const pkFields = primaryKey.fields.map(f => `"${f}"`).join(', ');
      const pkName = primaryKey.name || `${entity.name}_pkey`;
      fieldLines.push(indent + `CONSTRAINT "${pkName}" PRIMARY KEY (${pkFields})`);
    }

    if (options.includeConstraints) {
      const uniqueConstraints = entity.constraints.filter(c => c.type === 'unique');
      for (const constraint of uniqueConstraints) {
        const fields = constraint.fields.map(f => `"${f}"`).join(', ');
        const name = constraint.name || `${entity.name}_${constraint.fields.join('_')}_key`;
        fieldLines.push(indent + `CONSTRAINT "${name}" UNIQUE (${fields})`);
      }

      const foreignKeys = entity.constraints.filter(c => c.type === 'foreign');
      for (const fk of foreignKeys) {
        const fields = fk.fields.map(f => `"${f}"`).join(', ');
        const refFields = fk.referenceFields.map(f => `"${f}"`).join(', ');
        const name = fk.name || `${entity.name}_${fk.referenceEntity}_fkey`;
        let fkDef = `CONSTRAINT "${name}" FOREIGN KEY (${fields}) REFERENCES "${fk.referenceEntity}" (${refFields})`;
        if (fk.onDelete) fkDef += ` ON DELETE ${fk.onDelete}`;
        if (fk.onUpdate) fkDef += ` ON UPDATE ${fk.onUpdate}`;
        fieldLines.push(indent + fkDef);
      }
    }

    lines.push(fieldLines.join(',\n'));
    lines.push(`);`);

    // Add indexes
    if (options.includeIndexes) {
      for (const index of entity.indexes) {
        if (index.type !== 'primary') {
          lines.push('');
          lines.push(this.generateIndex(entity, index));
        }
      }
    }

    // Add comments
    if (options.includeComments && entity.description) {
      lines.push('');
      lines.push(`COMMENT ON TABLE "${entity.name}" IS '${entity.description.replace(/'/g, "''")}';`);
    }

    return lines.join('\n');
  }

  private generateFieldDefinition(field: SQLField): string {
    let def = `"${field.name}" ${this.getFieldType(field)}`;

    if (!field.nullable) def += ' NOT NULL';
    if (field.defaultValue !== undefined && field.defaultValue !== null) {
      def += ` DEFAULT ${this.formatDefaultValue(field)}`;
    }

    return def;
  }

  private getFieldType(field: SQLField): string {
    let type = field.dataType.toUpperCase();

    if (type === 'SERIAL') return 'SERIAL';
    if (type === 'BIGSERIAL') return 'BIGSERIAL';

    if (field.length && ['VARCHAR', 'CHAR'].includes(type)) {
      type += `(${field.length})`;
    } else if (field.precision && ['DECIMAL', 'NUMERIC'].includes(type)) {
      type += field.scale ? `(${field.precision},${field.scale})` : `(${field.precision})`;
    }

    return type;
  }

  private formatDefaultValue(field: SQLField): string {
    if (typeof field.defaultValue === 'string') {
      if (field.defaultValue.toUpperCase() === 'CURRENT_TIMESTAMP') {
        return 'CURRENT_TIMESTAMP';
      }
      return `'${field.defaultValue.replace(/'/g, "''")}'`;
    }
    if (typeof field.defaultValue === 'boolean') {
      return field.defaultValue ? 'TRUE' : 'FALSE';
    }
    return String(field.defaultValue);
  }

  private generateIndex(entity: SQLEntity, index: Index): string {
    const unique = index.unique ? 'UNIQUE ' : '';
    const fields = index.fields.map(f => `"${f}"`).join(', ');
    return `CREATE ${unique}INDEX "${index.name}" ON "${entity.name}" (${fields});`;
  }

  generateMigration(oldSchema: Schema, newSchema: Schema, options: ExportOptions = { format: 'migration', databaseType: 'postgresql' }): string {
    const lines: string[] = [];

    lines.push(`-- Migration: ${oldSchema.version} -> ${newSchema.version}`);
    lines.push(`-- Generated: ${new Date().toISOString()}`);
    lines.push('');
    lines.push('-- UP');
    lines.push('BEGIN;');
    lines.push('');

    const oldEntities = new Map(oldSchema.entities.map(e => [e.name, e]));
    const newEntities = new Map(newSchema.entities.map(e => [e.name, e]));

    for (const [name, entity] of newEntities) {
      if (!oldEntities.has(name)) {
        lines.push(this.generateCreateTable(entity as SQLEntity, options, '  '));
        lines.push('');
      }
    }

    for (const [name] of oldEntities) {
      if (!newEntities.has(name)) {
        lines.push(`DROP TABLE IF EXISTS "${name}" CASCADE;`);
        lines.push('');
      }
    }

    lines.push('COMMIT;');
    lines.push('');
    lines.push('-- DOWN');
    lines.push('BEGIN;');
    lines.push('');

    for (const [name, entity] of newEntities) {
      if (!oldEntities.has(name)) {
        lines.push(`DROP TABLE IF EXISTS "${name}" CASCADE;`);
        lines.push('');
      }
    }

    for (const [name, entity] of oldEntities) {
      if (!newEntities.has(name)) {
        lines.push(this.generateCreateTable(entity as SQLEntity, options, '  '));
        lines.push('');
      }
    }

    lines.push('COMMIT;');

    return lines.join('\n');
  }
}
