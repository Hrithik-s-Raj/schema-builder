/**
 * Schema Export Index
 * Central export for all schema-related types and utilities
 */

export * from './types';
export * from './adapter';
export * from './factory';

// Re-export commonly used types
export type {
  Schema,
  Entity,
  SQLEntity,
  NoSQLEntity,
  Field,
  SQLField,
  NoSQLField,
  Relationship,
  Index,
  Constraint,
  DatabaseType,
  ValidationError,
  ExportOptions,
} from './types';

// Re-export adapter factory
export { AdapterFactory } from './factory';
