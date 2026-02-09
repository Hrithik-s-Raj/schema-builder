/**
 * Best Practices Guide - Comprehensive reference
 */

'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Database, FileText, Key, Link, GitBranch, Shield, Zap } from 'lucide-react';

export default function BestPracticesGuide() {
  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">Database Design Best Practices</h1>
        <p className="text-muted-foreground">
          Enterprise-grade guidelines for SQL and NoSQL schema design
        </p>
      </div>

      {/* SQL Database Best Practices */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5 text-blue-500" />
            SQL Database Design
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-500" />
              Table Naming Conventions
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>Use singular nouns (User, Product, Order)</li>
              <li>Be descriptive and consistent (UserProfile, not UP)</li>
              <li>Avoid reserved SQL keywords</li>
              <li>Use PascalCase for entity names</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <Key className="w-4 h-4 text-yellow-500" />
              Primary Keys
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>Every table must have a primary key</li>
              <li>Use auto-incrementing integers for simple cases</li>
              <li>Consider UUIDs for distributed systems</li>
              <li>Avoid composite keys unless necessary for junction tables</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <Link className="w-4 h-4 text-green-500" />
              Foreign Keys & Relationships
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>Always define foreign key constraints for referential integrity</li>
              <li>Use ON DELETE CASCADE carefully (can cause data loss)</li>
              <li>ON DELETE SET NULL for optional relationships</li>
              <li>Index all foreign key columns for JOIN performance</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <Zap className="w-4 h-4 text-purple-500" />
              Indexing Strategy
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>Index columns used in WHERE, JOIN, and ORDER BY</li>
              <li>Create composite indexes for multi-column queries</li>
              <li>Don't over-index - each index slows INSERT/UPDATE</li>
              <li>Use UNIQUE indexes to enforce uniqueness constraints</li>
              <li>Monitor query performance and add indexes as needed</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-500" />
              Data Types
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>VARCHAR for variable-length text (email, name)</li>
              <li>TEXT for large content (descriptions, articles)</li>
              <li>INT for whole numbers, BIGINT for large ranges</li>
              <li>DECIMAL for precise monetary values</li>
              <li>TIMESTAMP for audit fields (created_at, updated_at)</li>
              <li>BOOLEAN for true/false flags</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* NoSQL Database Best Practices */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5 text-green-500" />
            NoSQL Database Design (MongoDB)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4 text-green-500" />
              Collection Naming
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>Use plural nouns (users, products, orders)</li>
              <li>Use camelCase or snake_case consistently</li>
              <li>Be descriptive (userProfiles, not up)</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-blue-500" />
              Embed vs Reference
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li><strong>Embed</strong> when data is always accessed together</li>
              <li><strong>Embed</strong> for one-to-few relationships</li>
              <li><strong>Reference</strong> for one-to-many relationships</li>
              <li><strong>Reference</strong> when data is accessed independently</li>
              <li><strong>Reference</strong> to avoid document size limits (16MB)</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <Key className="w-4 h-4 text-yellow-500" />
              Document Structure
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>_id field is automatically created - use ObjectId</li>
              <li>Design documents for your query patterns</li>
              <li>Avoid deep nesting (max 3-4 levels)</li>
              <li>Use arrays for one-to-many embedded relationships</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <Zap className="w-4 h-4 text-purple-500" />
              Indexing in MongoDB
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>Create indexes on fields used in queries</li>
              <li>Use compound indexes for multi-field queries</li>
              <li>Index fields used in sort operations</li>
              <li>Monitor index usage with explain() plans</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* General Best Practices */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-purple-500" />
            Universal Best Practices
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold text-sm mb-2">Data Integrity</h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>Use NOT NULL for required fields</li>
              <li>Add CHECK constraints for data validation</li>
              <li>Use UNIQUE constraints to prevent duplicates</li>
              <li>Implement soft deletes with is_deleted flags</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2">Audit Fields</h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>created_at: When the record was created</li>
              <li>updated_at: When the record was last modified</li>
              <li>created_by: User who created the record</li>
              <li>updated_by: User who last modified the record</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2">Documentation</h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>Add descriptions to all entities and fields</li>
              <li>Document business rules and constraints</li>
              <li>Explain non-obvious design decisions</li>
              <li>Keep schema diagrams up to date</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2">Performance</h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>Normalize to avoid data redundancy (SQL)</li>
              <li>Denormalize for read performance when needed</li>
              <li>Use connection pooling</li>
              <li>Implement caching strategies</li>
              <li>Monitor slow queries and optimize</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2">Security</h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6 list-disc">
              <li>Never store passwords in plain text - use bcrypt</li>
              <li>Hash sensitive data where appropriate</li>
              <li>Use prepared statements to prevent SQL injection</li>
              <li>Implement proper access control at database level</li>
              <li>Encrypt data at rest for sensitive information</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
