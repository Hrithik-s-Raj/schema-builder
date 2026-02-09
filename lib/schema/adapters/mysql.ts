/**
 * MySQL Schema Adapter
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

export class MySQLAdapter extends SchemaAdapter {
  constructor() {
    super('mysql');
  }

  getSupportedDataTypes(): SQLDataType[] {
    return [
      'varchar', 'char', 'text', 'tinytext', 'mediumtext', 'longtext',
      'int', 'bigint', 'smallint', 'tinyint', 'mediumint',
      'decimal', 'numeric', 'float', 'double',
      'boolean', 'bool', 'bit',
      'date', 'datetime', 'timestamp', 'time', 'year',
      'json', 'blob', 'binary', 'varbinary',
      'enum', 'set',
    ];
  }

  getDefaultFieldProperties(dataType: SQLDataType): Partial<Field> {
    const defaults: Record<string, Partial<SQLField>> = {
      'varchar': { length: 255 },
      'char': { length: 50 },
      'int': { length: 11 },
      'bigint': { length: 20 },
      'decimal': { precision: 10, scale: 2 },
      'float': { precision: 10, scale: 2 },
      'double': { precision: 15, scale: 2 },
    };
    return defaults[dataType] || {};
  }

  validateEntity(entity: Entity): ValidationError[] {
    const errors: ValidationError[] = [];

    // Validate entity name
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(entity.name)) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        type: 'error',
        code: 'INVALID_ENTITY_NAME',
        message: `Entity name '${entity.name}' is invalid. Must start with letter or underscore.`,
        path: ['entities', entity.id, 'name'],
        suggestion: 'Use alphanumeric characters and underscores only',
      });
    }

    // Check for primary key
    const hasPrimaryKey = entity.constraints.some(c => c.type === 'primary');
    if (!hasPrimaryKey) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        type: 'warning',
        code: 'MISSING_PRIMARY_KEY',
        message: `Entity '${entity.name}' has no primary key defined.`,
        path: ['entities', entity.id, 'constraints'],
        suggestion: 'Add a primary key constraint for better data integrity',
      });
    }

    // Validate fields exist
    if (entity.fields.length === 0) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        type: 'error',
        code: 'NO_FIELDS',
        message: `Entity '${entity.name}' has no fields defined.`,
        path: ['entities', entity.id, 'fields'],
      });
    }

    return errors;
  }

  validateField(field: Field, entity: Entity): ValidationError[] {
    const errors: ValidationError[] = [];
    const sqlField = field as SQLField;

    // Validate field name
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

    // Validate data type
    if (!this.getSupportedDataTypes().includes(field.dataType as SQLDataType)) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        fieldId: field.id,
        type: 'error',
        code: 'UNSUPPORTED_DATA_TYPE',
        message: `Data type '${field.dataType}' is not supported by MySQL.`,
        path: ['entities', entity.id, 'fields', field.id, 'dataType'],
      });
    }

    // Validate VARCHAR length
    if (['varchar', 'char'].includes(field.dataType) && !sqlField.length) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        fieldId: field.id,
        type: 'error',
        code: 'MISSING_LENGTH',
        message: `Field '${field.name}' requires a length specification.`,
        path: ['entities', entity.id, 'fields', field.id, 'length'],
      });
    }

    // Validate VARCHAR max length
    if (field.dataType === 'varchar' && sqlField.length && sqlField.length > 65535) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        fieldId: field.id,
        type: 'error',
        code: 'INVALID_LENGTH',
        message: `VARCHAR length cannot exceed 65535.`,
        path: ['entities', entity.id, 'fields', field.id, 'length'],
        suggestion: 'Use TEXT type for larger content',
      });
    }

    // Validate ENUM values
    if (field.dataType === 'enum' && (!sqlField.enumValues || sqlField.enumValues.length === 0)) {
      errors.push({
        id: nanoid(),
        entityId: entity.id,
        fieldId: field.id,
        type: 'error',
        code: 'MISSING_ENUM_VALUES',
        message: `ENUM field '${field.name}' requires at least one value.`,
        path: ['entities', entity.id, 'fields', field.id, 'enumValues'],
      });
    }

    return errors;
  }

  validateConstraint(constraint: Constraint, entity: Entity): ValidationError[] {
    const errors: ValidationError[] = [];

    if (constraint.type === 'primary') {
      // Validate primary key fields exist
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

      // Check for duplicate primary keys
      const primaryKeys = entity.constraints.filter(c => c.type === 'primary');
      if (primaryKeys.length > 1) {
        errors.push({
          id: nanoid(),
          entityId: entity.id,
          type: 'error',
          code: 'MULTIPLE_PRIMARY_KEYS',
          message: `Entity '${entity.name}' has multiple primary keys defined.`,
          path: ['entities', entity.id, 'constraints'],
          suggestion: 'Only one primary key constraint is allowed per table',
        });
      }
    }

    if (constraint.type === 'foreign') {
      // Validate foreign key fields exist
      for (const fieldName of constraint.fields) {
        if (!entity.fields.find(f => f.name === fieldName)) {
          errors.push({
            id: nanoid(),
            entityId: entity.id,
            type: 'error',
            code: 'INVALID_FOREIGN_KEY_FIELD',
            message: `Foreign key references non-existent field '${fieldName}'.`,
            path: ['entities', entity.id, 'constraints', constraint.id],
          });
        }
      }
    }

    return errors;
  }

  validateIndex(index: Index, entity: Entity): ValidationError[] {
    const errors: ValidationError[] = [];

    // Validate index fields exist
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

    // Validate fulltext index
    if (index.type === 'fulltext') {
      for (const fieldName of index.fields) {
        const field = entity.fields.find(f => f.name === fieldName) as SQLField;
        if (field && !['varchar', 'char', 'text', 'tinytext', 'mediumtext', 'longtext'].includes(field.dataType)) {
          errors.push({
            id: nanoid(),
            entityId: entity.id,
            type: 'error',
            code: 'INVALID_FULLTEXT_FIELD',
            message: `FULLTEXT index can only be applied to text fields.`,
            path: ['entities', entity.id, 'indexes', index.id],
          });
        }
      }
    }

    return errors;
  }

  getRecommendations(entity: Entity): ValidationError[] {
    const recommendations: ValidationError[] = [];
    const sqlEntity = entity as SQLEntity;

    // Recommend InnoDB engine
    if (!sqlEntity.engine || sqlEntity.engine === 'MyISAM') {
      recommendations.push({
        id: nanoid(),
        entityId: entity.id,
        type: 'info',
        code: 'RECOMMEND_INNODB',
        message: `Consider using InnoDB engine for better transaction support and foreign keys.`,
        path: ['entities', entity.id, 'engine'],
      });
    }

    // Recommend UTF-8 charset
    if (!sqlEntity.charset || sqlEntity.charset !== 'utf8mb4') {
      recommendations.push({
        id: nanoid(),
        entityId: entity.id,
        type: 'info',
        code: 'RECOMMEND_UTF8MB4',
        message: `Consider using utf8mb4 charset for full Unicode support including emojis.`,
        path: ['entities', entity.id, 'charset'],
      });
    }

    // Recommend indexes for foreign keys
    for (const constraint of entity.constraints) {
      if (constraint.type === 'foreign') {
        const hasIndex = entity.indexes.some(idx => 
          idx.fields.length === constraint.fields.length &&
          idx.fields.every((f, i) => f === constraint.fields[i])
        );
        if (!hasIndex) {
          recommendations.push({
            id: nanoid(),
            entityId: entity.id,
            type: 'info',
            code: 'RECOMMEND_FK_INDEX',
            message: `Consider adding an index on foreign key fields for better query performance.`,
            path: ['entities', entity.id, 'indexes'],
          });
        }
      }
    }

    return recommendations;
  }

  generateSchema(schema: Schema, options: ExportOptions = { format: 'ddl', databaseType: 'mysql' }): string {
    const lines: string[] = [];
    const indent = ' '.repeat(options.indentation || 2);

    if (options.includeComments) {
      lines.push(`-- MySQL Schema: ${schema.name}`);
      lines.push(`-- Version: ${schema.version}`);
      lines.push(`-- Generated: ${new Date().toISOString()}`);
      if (schema.description) {
        lines.push(`-- Description: ${schema.description}`);
      }
      lines.push('');
    }

    // Generate DROP statements if requested
    if (options.includeDropStatements) {
      for (const entity of schema.entities) {
        lines.push(`DROP TABLE IF EXISTS \`${entity.name}\`;`);
      }
      lines.push('');
    }

    // Generate CREATE TABLE statements
    for (const entity of schema.entities as SQLEntity[]) {
      const createTable = this.generateCreateTable(entity, options, indent);
      lines.push(createTable);
      lines.push('');
    }

    // Generate ALTER TABLE for foreign keys
    if (options.includeConstraints) {
      for (const entity of schema.entities as SQLEntity[]) {
        const foreignKeys = entity.constraints.filter(c => c.type === 'foreign');
        for (const fk of foreignKeys) {
          const alterTable = this.generateForeignKeyConstraint(entity, fk, options);
          lines.push(alterTable);
        }
      }
    }

    return lines.join('\n');
  }

  private generateCreateTable(entity: SQLEntity, options: ExportOptions, indent: string): string {
    const lines: string[] = [];

    if (options.includeComments && entity.description) {
      lines.push(`-- ${entity.description}`);
    }

    const ifNotExists = options.includeIfNotExists ? 'IF NOT EXISTS ' : '';
    lines.push(`CREATE TABLE ${ifNotExists}\`${entity.name}\` (`);

    // Fields
    const fieldLines: string[] = [];
    for (const field of entity.fields as SQLField[]) {
      fieldLines.push(indent + this.generateFieldDefinition(field, options));
    }

    // Primary Key
    const primaryKey = entity.constraints.find(c => c.type === 'primary');
    if (primaryKey && options.includeConstraints) {
      const pkFields = primaryKey.fields.map(f => `\`${f}\``).join(', ');
      const pkName = primaryKey.name ? `CONSTRAINT \`${primaryKey.name}\` ` : '';
      fieldLines.push(indent + `${pkName}PRIMARY KEY (${pkFields})`);
    }

    // Unique Constraints
    if (options.includeConstraints) {
      const uniqueConstraints = entity.constraints.filter(c => c.type === 'unique');
      for (const constraint of uniqueConstraints) {
        const fields = constraint.fields.map(f => `\`${f}\``).join(', ');
        const name = constraint.name ? `CONSTRAINT \`${constraint.name}\` ` : '';
        fieldLines.push(indent + `${name}UNIQUE KEY (${fields})`);
      }
    }

    // Indexes
    if (options.includeIndexes) {
      for (const index of entity.indexes) {
        if (index.type !== 'primary') {
          const indexType = index.type === 'fulltext' ? 'FULLTEXT ' : index.unique ? 'UNIQUE ' : '';
          const fields = index.fields.map(f => `\`${f}\``).join(', ');
          fieldLines.push(indent + `${indexType}KEY \`${index.name}\` (${fields})`);
        }
      }
    }

    lines.push(fieldLines.join(',\n'));
    lines.push(`)${this.generateTableOptions(entity)};`);

    return lines.join('\n');
  }

  private generateFieldDefinition(field: SQLField, options: ExportOptions): string {
    let def = `\`${field.name}\` ${this.getFieldType(field)}`;

    if (field.unsigned) def += ' UNSIGNED';
    if (field.zerofill) def += ' ZEROFILL';
    if (!field.nullable) def += ' NOT NULL';
    if (field.autoIncrement) def += ' AUTO_INCREMENT';
    if (field.defaultValue !== undefined && field.defaultValue !== null) {
      def += ` DEFAULT ${this.formatDefaultValue(field)}`;
    }

    if (options.includeComments && field.description) {
      def += ` COMMENT '${field.description.replace(/'/g, "''")}'`;
    }

    return def;
  }

  private getFieldType(field: SQLField): string {
    let type = field.dataType.toUpperCase();

    if (field.length && ['VARCHAR', 'CHAR', 'VARBINARY', 'BINARY'].includes(type)) {
      type += `(${field.length})`;
    } else if (field.precision && ['DECIMAL', 'NUMERIC'].includes(type)) {
      type += field.scale ? `(${field.precision},${field.scale})` : `(${field.precision})`;
    } else if (field.enumValues && type === 'ENUM') {
      const values = field.enumValues.map(v => `'${v}'`).join(', ');
      type += `(${values})`;
    } else if (field.enumValues && type === 'SET') {
      const values = field.enumValues.map(v => `'${v}'`).join(', ');
      type += `(${values})`;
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
    return String(field.defaultValue);
  }

  private generateTableOptions(entity: SQLEntity): string {
    const options: string[] = [];

    if (entity.engine) {
      options.push(`ENGINE=${entity.engine}`);
    }
    if (entity.charset) {
      options.push(`DEFAULT CHARSET=${entity.charset}`);
    }
    if (entity.collation) {
      options.push(`COLLATE=${entity.collation}`);
    }

    return options.length > 0 ? ' ' + options.join(' ') : '';
  }

  private generateForeignKeyConstraint(entity: SQLEntity, constraint: Constraint, options: ExportOptions): string {
    if (constraint.type !== 'foreign') return '';

    const fields = constraint.fields.map(f => `\`${f}\``).join(', ');
    const refFields = constraint.referenceFields.map(f => `\`${f}\``).join(', ');
    const constraintName = constraint.name || `fk_${entity.name}_${constraint.referenceEntity}`;

    let sql = `ALTER TABLE \`${entity.name}\` ADD CONSTRAINT \`${constraintName}\` `;
    sql += `FOREIGN KEY (${fields}) REFERENCES \`${constraint.referenceEntity}\` (${refFields})`;

    if (constraint.onDelete) {
      sql += ` ON DELETE ${constraint.onDelete}`;
    }
    if (constraint.onUpdate) {
      sql += ` ON UPDATE ${constraint.onUpdate}`;
    }

    sql += ';';
    return sql;
  }

  generateMigration(oldSchema: Schema, newSchema: Schema, options: ExportOptions = { format: 'migration', databaseType: 'mysql' }): string {
    const lines: string[] = [];

    lines.push(`-- Migration: ${oldSchema.version} -> ${newSchema.version}`);
    lines.push(`-- Generated: ${new Date().toISOString()}`);
    lines.push('');
    lines.push('-- UP');
    lines.push('');

    // Detect changes (simplified)
    const oldEntities = new Map(oldSchema.entities.map(e => [e.name, e]));
    const newEntities = new Map(newSchema.entities.map(e => [e.name, e]));

    // New tables
    for (const [name, entity] of newEntities) {
      if (!oldEntities.has(name)) {
        lines.push(this.generateCreateTable(entity as SQLEntity, options, '  '));
        lines.push('');
      }
    }

    // Dropped tables
    for (const [name, entity] of oldEntities) {
      if (!newEntities.has(name)) {
        lines.push(`DROP TABLE IF EXISTS \`${name}\`;`);
        lines.push('');
      }
    }

    lines.push('');
    lines.push('-- DOWN');
    lines.push('');

    // Reverse operations for rollback
    for (const [name, entity] of newEntities) {
      if (!oldEntities.has(name)) {
        lines.push(`DROP TABLE IF EXISTS \`${name}\`;`);
        lines.push('');
      }
    }

    for (const [name, entity] of oldEntities) {
      if (!newEntities.has(name)) {
        lines.push(this.generateCreateTable(entity as SQLEntity, options, '  '));
        lines.push('');
      }
    }

    return lines.join('\n');
  }
}
