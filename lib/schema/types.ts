/**
 * Core Schema Engine - Type Definitions
 * Enterprise-grade type system for multi-database schema modeling
 */

export type DatabaseType = 'mysql' | 'postgresql' | 'sqlserver' | 'oracle' | 'mongodb' | 'dynamodb' | 'cassandra';

export type DatabaseCategory = 'sql' | 'nosql';

export type RelationType = 'one-to-one' | 'one-to-many' | 'many-to-many';

export type IndexType = 'primary' | 'unique' | 'index' | 'fulltext' | 'spatial' | 'hash' | 'btree';

export type ReferenceStrategy = 'embedded' | 'referenced';

// SQL Data Types
export type SQLDataType = 
  | 'varchar' | 'char' | 'text' | 'tinytext' | 'mediumtext' | 'longtext'
  | 'int' | 'bigint' | 'smallint' | 'tinyint' | 'mediumint' | 'integer'
  | 'decimal' | 'numeric' | 'float' | 'double' | 'real'
  | 'boolean' | 'bool' | 'bit'
  | 'date' | 'datetime' | 'timestamp' | 'time' | 'year'
  | 'json' | 'jsonb' | 'xml'
  | 'blob' | 'binary' | 'varbinary'
  | 'enum' | 'set'
  | 'uuid' | 'serial' | 'bigserial';

// NoSQL Data Types
export type NoSQLDataType = 
  | 'string' | 'number' | 'boolean' | 'date' | 'objectId' | 'array' | 'object'
  | 'binary' | 'decimal128' | 'double' | 'int32' | 'int64' | 'timestamp'
  | 'null' | 'regex' | 'map' | 'list' | 'set';

// Constraint Types
export interface BaseConstraint {
  id: string;
  type: 'primary' | 'foreign' | 'unique' | 'check' | 'default' | 'not_null';
  name?: string;
}

export interface PrimaryKeyConstraint extends BaseConstraint {
  type: 'primary';
  fields: string[];
  autoIncrement?: boolean;
}

export interface ForeignKeyConstraint extends BaseConstraint {
  type: 'foreign';
  fields: string[];
  referenceEntity: string;
  referenceFields: string[];
  onDelete?: 'CASCADE' | 'SET NULL' | 'RESTRICT' | 'NO ACTION' | 'SET DEFAULT';
  onUpdate?: 'CASCADE' | 'SET NULL' | 'RESTRICT' | 'NO ACTION' | 'SET DEFAULT';
}

export interface UniqueConstraint extends BaseConstraint {
  type: 'unique';
  fields: string[];
}

export interface CheckConstraint extends BaseConstraint {
  type: 'check';
  expression: string;
}

export interface DefaultConstraint extends BaseConstraint {
  type: 'default';
  field: string;
  value: any;
}

export interface NotNullConstraint extends BaseConstraint {
  type: 'not_null';
  field: string;
}

export type Constraint = 
  | PrimaryKeyConstraint 
  | ForeignKeyConstraint 
  | UniqueConstraint 
  | CheckConstraint 
  | DefaultConstraint 
  | NotNullConstraint;

// Field Definition
export interface BaseField {
  id: string;
  name: string;
  dataType: SQLDataType | NoSQLDataType;
  nullable?: boolean;
  defaultValue?: any;
  description?: string;
  isPrimary?: boolean;
  isUnique?: boolean;
  autoIncrement?: boolean;
  unsigned?: boolean;
  zerofill?: boolean;
}

export interface SQLField extends BaseField {
  dataType: SQLDataType;
  length?: number;
  precision?: number;
  scale?: number;
  enumValues?: string[];
  charset?: string;
  collation?: string;
}

export interface NoSQLField extends BaseField {
  dataType: NoSQLDataType;
  required?: boolean;
  min?: number;
  max?: number;
  match?: string; // regex pattern
  enum?: any[];
  ref?: string; // reference to another collection
  schema?: NoSQLField[]; // nested schema
}

export type Field = SQLField | NoSQLField;

// Index Definition
export interface Index {
  id: string;
  name: string;
  type: IndexType;
  fields: string[];
  unique?: boolean;
  sparse?: boolean;
  partial?: string; // partial index condition
  include?: string[]; // covering index
  order?: ('ASC' | 'DESC')[];
  storageParameters?: Record<string, any>;
}

// Relationship Definition
export interface Relationship {
  id: string;
  name: string;
  type: RelationType;
  sourceEntity: string;
  targetEntity: string;
  sourceFields: string[];
  targetFields: string[];
  strategy?: ReferenceStrategy; // NoSQL only
  onDelete?: 'CASCADE' | 'SET NULL' | 'RESTRICT' | 'NO ACTION';
  onUpdate?: 'CASCADE' | 'SET NULL' | 'RESTRICT' | 'NO ACTION';
}

// Partitioning
export interface Partition {
  type: 'range' | 'list' | 'hash' | 'key';
  fields: string[];
  partitions?: {
    name: string;
    value?: any;
    description?: string;
  }[];
}

// Sharding (NoSQL)
export interface Sharding {
  shardKey: string[];
  strategy: 'hashed' | 'ranged';
  numShards?: number;
}

// Audit Fields
export interface AuditFields {
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
  deletedAt?: string; // soft delete
  deletedBy?: string;
  version?: string;
}

// Entity/Table/Collection
export interface BaseEntity {
  id: string;
  name: string;
  displayName?: string;
  description?: string;
  fields: Field[];
  constraints: Constraint[];
  indexes: Index[];
  position?: { x: number; y: number };
  auditFields?: AuditFields;
  softDelete?: boolean;
  versioning?: boolean;
  metadata?: Record<string, any>;
}

export interface SQLEntity extends BaseEntity {
  type: 'sql';
  databaseType: Extract<DatabaseType, 'mysql' | 'postgresql' | 'sqlserver' | 'oracle'>;
  schema?: string;
  tablespace?: string;
  partition?: Partition;
  engine?: string; // MySQL: InnoDB, MyISAM
  charset?: string;
  collation?: string;
}

export interface NoSQLEntity extends BaseEntity {
  type: 'nosql';
  databaseType: Extract<DatabaseType, 'mongodb' | 'dynamodb' | 'cassandra'>;
  collection?: string;
  sharding?: Sharding;
  replicationFactor?: number;
  readConcern?: string;
  writeConcern?: string;
  validationLevel?: 'off' | 'strict' | 'moderate';
  validationAction?: 'error' | 'warn';
}

export type Entity = SQLEntity | NoSQLEntity;

// Schema Definition
export interface Schema {
  id: string;
  name: string;
  version: string;
  databaseType: DatabaseType;
  databaseCategory: DatabaseCategory;
  entities: Entity[];
  relationships: Relationship[];
  createdAt: Date;
  updatedAt: Date;
  createdBy?: string;
  updatedBy?: string;
  description?: string;
  environment?: 'dev' | 'test' | 'staging' | 'prod';
  metadata?: Record<string, any>;
}

// Schema Version History
export interface SchemaVersion {
  id: string;
  schemaId: string;
  version: string;
  schema: Schema;
  changeLog?: string;
  createdAt: Date;
  createdBy?: string;
  tags?: string[];
}

// Validation Error
export interface ValidationError {
  id: string;
  entityId?: string;
  fieldId?: string;
  relationshipId?: string;
  type: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  path?: string[];
  suggestion?: string;
}

// Schema Diff
export interface SchemaDiff {
  id: string;
  sourceVersion: string;
  targetVersion: string;
  changes: SchemaChange[];
  createdAt: Date;
}

export interface SchemaChange {
  id: string;
  type: 'add' | 'modify' | 'delete';
  category: 'entity' | 'field' | 'constraint' | 'index' | 'relationship';
  entityId?: string;
  entityName?: string;
  path: string;
  oldValue?: any;
  newValue?: any;
  description: string;
  breaking?: boolean;
}

// Migration
export interface Migration {
  id: string;
  name: string;
  version: string;
  up: string;
  down: string;
  createdAt: Date;
  appliedAt?: Date;
  status: 'pending' | 'applied' | 'failed' | 'rolled_back';
}

// Export Configuration
export interface ExportOptions {
  format: 'ddl' | 'json' | 'migration' | 'diagram';
  databaseType: DatabaseType;
  includeDropStatements?: boolean;
  includeIfNotExists?: boolean;
  includeComments?: boolean;
  includeIndexes?: boolean;
  includeConstraints?: boolean;
  schemaName?: string;
  indentation?: number;
}
