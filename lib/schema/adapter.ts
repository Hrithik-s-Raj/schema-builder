/**
 * Abstract Schema Adapter
 * Base class for all database-specific implementations
 */

import {
  DatabaseType,
  Schema,
  Entity,
  Field,
  Constraint,
  Index,
  ValidationError,
  ExportOptions,
  SQLDataType,
  NoSQLDataType,
} from './types';

export abstract class SchemaAdapter {
  protected databaseType: DatabaseType;

  constructor(databaseType: DatabaseType) {
    this.databaseType = databaseType;
  }

  /**
   * Validate entity structure
   */
  abstract validateEntity(entity: Entity): ValidationError[];

  /**
   * Validate field definition
   */
  abstract validateField(field: Field, entity: Entity): ValidationError[];

  /**
   * Validate constraint
   */
  abstract validateConstraint(constraint: Constraint, entity: Entity): ValidationError[];

  /**
   * Validate index
   */
  abstract validateIndex(index: Index, entity: Entity): ValidationError[];

  /**
   * Validate complete schema
   */
  validateSchema(schema: Schema): ValidationError[] {
    const errors: ValidationError[] = [];

    for (const entity of schema.entities) {
      errors.push(...this.validateEntity(entity));

      for (const field of entity.fields) {
        errors.push(...this.validateField(field, entity));
      }

      for (const constraint of entity.constraints) {
        errors.push(...this.validateConstraint(constraint, entity));
      }

      for (const index of entity.indexes) {
        errors.push(...this.validateIndex(index, entity));
      }
    }

    // Validate relationships
    errors.push(...this.validateRelationships(schema));

    return errors;
  }

  /**
   * Validate relationships
   */
  protected validateRelationships(schema: Schema): ValidationError[] {
    const errors: ValidationError[] = [];

    for (const relationship of schema.relationships) {
      const sourceEntity = schema.entities.find(e => e.id === relationship.sourceEntity);
      const targetEntity = schema.entities.find(e => e.id === relationship.targetEntity);

      if (!sourceEntity) {
        errors.push({
          id: `rel-${relationship.id}-source`,
          relationshipId: relationship.id,
          type: 'error',
          code: 'MISSING_SOURCE_ENTITY',
          message: `Source entity not found for relationship '${relationship.name}'`,
          path: ['relationships', relationship.id, 'sourceEntity'],
        });
      }

      if (!targetEntity) {
        errors.push({
          id: `rel-${relationship.id}-target`,
          relationshipId: relationship.id,
          type: 'error',
          code: 'MISSING_TARGET_ENTITY',
          message: `Target entity not found for relationship '${relationship.name}'`,
          path: ['relationships', relationship.id, 'targetEntity'],
        });
      }

      if (sourceEntity && targetEntity) {
        // Validate source fields exist
        for (const fieldName of relationship.sourceFields) {
          if (!sourceEntity.fields.find(f => f.name === fieldName)) {
            errors.push({
              id: `rel-${relationship.id}-source-field-${fieldName}`,
              relationshipId: relationship.id,
              entityId: sourceEntity.id,
              type: 'error',
              code: 'MISSING_SOURCE_FIELD',
              message: `Source field '${fieldName}' not found in entity '${sourceEntity.name}'`,
              path: ['relationships', relationship.id, 'sourceFields'],
            });
          }
        }

        // Validate target fields exist
        for (const fieldName of relationship.targetFields) {
          if (!targetEntity.fields.find(f => f.name === fieldName)) {
            errors.push({
              id: `rel-${relationship.id}-target-field-${fieldName}`,
              relationshipId: relationship.id,
              entityId: targetEntity.id,
              type: 'error',
              code: 'MISSING_TARGET_FIELD',
              message: `Target field '${fieldName}' not found in entity '${targetEntity.name}'`,
              path: ['relationships', relationship.id, 'targetFields'],
            });
          }
        }
      }
    }

    return errors;
  }

  /**
   * Get supported data types for this database
   */
  abstract getSupportedDataTypes(): (SQLDataType | NoSQLDataType)[];

  /**
   * Get default field properties for a data type
   */
  abstract getDefaultFieldProperties(dataType: SQLDataType | NoSQLDataType): Partial<Field>;

  /**
   * Generate DDL/Schema output
   */
  abstract generateSchema(schema: Schema, options?: ExportOptions): string;

  /**
   * Generate migration scripts
   */
  abstract generateMigration(oldSchema: Schema, newSchema: Schema, options?: ExportOptions): string;

  /**
   * Get database-specific recommendations
   */
  abstract getRecommendations(entity: Entity): ValidationError[];
}
