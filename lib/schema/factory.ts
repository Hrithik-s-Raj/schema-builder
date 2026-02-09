/**
 * Schema Adapter Factory
 */

import { DatabaseType } from './types';
import { SchemaAdapter } from './adapter';
import { MySQLAdapter } from './adapters/mysql';
import { PostgreSQLAdapter } from './adapters/postgresql';
import { MongoDBAdapter } from './adapters/mongodb';

export class AdapterFactory {
  private static adapters: Map<DatabaseType, SchemaAdapter> = new Map();

  static getAdapter(databaseType: DatabaseType): SchemaAdapter {
    if (!this.adapters.has(databaseType)) {
      const adapter = this.createAdapter(databaseType);
      this.adapters.set(databaseType, adapter);
    }
    return this.adapters.get(databaseType)!;
  }

  private static createAdapter(databaseType: DatabaseType): SchemaAdapter {
    switch (databaseType) {
      case 'mysql':
        return new MySQLAdapter();
      case 'postgresql':
        return new PostgreSQLAdapter();
      case 'mongodb':
        return new MongoDBAdapter();
      case 'sqlserver':
        // TODO: Implement SQL Server adapter
        throw new Error('SQL Server adapter not yet implemented');
      case 'oracle':
        // TODO: Implement Oracle adapter
        throw new Error('Oracle adapter not yet implemented');
      case 'dynamodb':
        // TODO: Implement DynamoDB adapter
        throw new Error('DynamoDB adapter not yet implemented');
      case 'cassandra':
        // TODO: Implement Cassandra adapter
        throw new Error('Cassandra adapter not yet implemented');
      default:
        throw new Error(`Unsupported database type: ${databaseType}`);
    }
  }

  static getSupportedDatabases(): DatabaseType[] {
    return ['mysql', 'postgresql', 'mongodb', 'sqlserver', 'oracle', 'dynamodb', 'cassandra'];
  }

  static getImplementedDatabases(): DatabaseType[] {
    return ['mysql', 'postgresql', 'mongodb'];
  }
}
