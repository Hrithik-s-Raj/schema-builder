# Schema Builder - Enterprise Database Design Platform

A next-generation, enterprise-grade visual schema design platform built with Next.js 14 that supports both SQL (MySQL, PostgreSQL, SQL Server, Oracle) and NoSQL (MongoDB, DynamoDB, Cassandra) database modeling with an advanced, premium UI.

## 🚀 Features

### Core Capabilities
- **Multi-Database Support**: SQL (MySQL, PostgreSQL) and NoSQL (MongoDB) with extensible architecture for more databases
- **Visual Canvas Designer**: Drag-and-drop entity modeling with zoom, pan, and smart alignment
- **Rich Data Modeling**: Comprehensive support for fields, constraints, indexes, relationships, and advanced features
- **Real-Time Validation**: Instant error highlighting and suggestions with database-specific rules
- **Schema Generation**: Export to DDL (SQL) or JSON schemas (NoSQL) with migration-ready outputs
- **Version Control**: Built-in versioning, history tracking, and environment comparison capabilities

### Advanced Features
- **Relationships**: One-to-one, one-to-many, many-to-many with visual connections
- **NoSQL Features**: Embedded vs referenced documents, sharding configuration
- **Enterprise Options**: Partitioning, soft deletes, audit fields, versioning
- **Smart Validation**: Database-specific validation with helpful recommendations
- **Export Capabilities**: DDL scripts, JSON schemas, migration files

### UI/UX
- **Modern Design**: Premium enterprise UI with design tokens and dark mode
- **Canvas-Based**: React Flow powered canvas with minimap and controls
- **Contextual Panels**: Side panels for entity/field editing with inline validation
- **Responsive Layout**: Collapsible sidebars and adaptive interface
- **Accessibility**: WCAG compliant with keyboard navigation

## 🏗️ Architecture

### Modular Design
```
lib/
├── schema/
│   ├── types.ts           # Core type definitions
│   ├── adapter.ts         # Abstract adapter base class
│   ├── factory.ts         # Adapter factory pattern
│   └── adapters/
│       ├── mysql.ts       # MySQL adapter
│       ├── postgresql.ts  # PostgreSQL adapter
│       └── mongodb.ts     # MongoDB adapter
└── store/
    └── schema-store.ts    # Zustand state management
```

### Extensibility
- **Adapter Pattern**: Easy to add new databases without UI changes
- **Type System**: Comprehensive TypeScript types for all databases
- **Plugin Architecture**: Future-ready for custom validators and generators

## 📦 Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## 🛠️ Technology Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS with design tokens
- **Canvas**: React Flow for visual modeling
- **State Management**: Zustand with Immer
- **Validation**: Zod for schema validation
- **Icons**: Lucide React
- **UI Components**: Custom component library

## 📖 Usage

### Creating a Schema

1. Launch the application and click "Create New Schema"
2. Select your database type (MySQL, PostgreSQL, or MongoDB)
3. Name your schema and click "Create Schema"

### Adding Entities

1. Click the "+" button in the left sidebar
2. Enter the entity name (table/collection)
3. Start adding fields with data types

### Defining Fields

- **SQL**: VARCHAR, INT, DECIMAL, DATETIME, JSON, etc.
- **NoSQL**: String, Number, ObjectId, Array, Object, etc.
- Configure nullable, primary key, unique, auto-increment
- Add descriptions and default values

### Creating Relationships

1. Drag from one entity's handle to another
2. System automatically creates a relationship
3. Edit relationship properties in the canvas

### Exporting Schema

1. Click "Export Schema" in the left sidebar
2. SQL databases: Generates DDL scripts
3. NoSQL databases: Generates JSON schemas
4. Includes indexes, constraints, and metadata

## 🎯 Database Support

### Currently Implemented
- ✅ **MySQL**: Full DDL generation, constraints, indexes, engines
- ✅ **PostgreSQL**: DDL with JSONB, UUIDs, advanced types
- ✅ **MongoDB**: JSON schema validation, indexes, sharding

### Coming Soon
- 🔄 **SQL Server**: T-SQL specific features
- 🔄 **Oracle**: PL/SQL and advanced Oracle features
- 🔄 **DynamoDB**: GSI, LSI, and capacity configuration
- 🔄 **Cassandra**: Clustering columns and materialized views

## 🔧 Configuration

### Environment Variables
Create a `.env.local` file:

```env
NEXT_PUBLIC_APP_NAME=Schema Builder
NEXT_PUBLIC_VERSION=1.0.0
```

### Customization
- Design tokens: `tailwind.config.ts`
- Type definitions: `lib/schema/types.ts`
- Adapters: `lib/schema/adapters/`

## 🤝 Contributing

Contributions are welcome! Areas for improvement:

1. **Additional Database Adapters**: SQL Server, Oracle, DynamoDB, Cassandra
2. **Advanced Features**: Schema diffing, migration generation, reverse engineering
3. **UI Enhancements**: Field-level validation UI, relationship editor, keyboard shortcuts
4. **Export Formats**: GraphQL schemas, Prisma schemas, TypeORM entities
5. **Collaboration**: Real-time editing, comments, team features

## 📝 License

MIT License - feel free to use for commercial projects

## 🎨 Design Philosophy

- **Enterprise-First**: Built for professional use with production-ready features
- **Performance**: Optimized for large schemas with hundreds of entities
- **Accessibility**: WCAG 2.1 AA compliant
- **Extensibility**: Plugin architecture for custom databases and features
- **Modern Stack**: Latest Next.js, React, and TypeScript best practices

## 🔮 Roadmap

### Phase 1 (Current)
- ✅ Core schema modeling
- ✅ MySQL, PostgreSQL, MongoDB support
- ✅ Visual canvas designer
- ✅ Schema export

### Phase 2 (Next)
- Schema diffing and comparison
- Migration generation
- Version history UI
- Additional databases (SQL Server, Oracle)

### Phase 3 (Future)
- Real-time collaboration
- Schema templates and libraries
- Reverse engineering from existing databases
- API integration
- Cloud storage and sharing

## 💡 Examples

### SQL Schema Example
```typescript
// Define a User entity
{
  name: "users",
  type: "sql",
  databaseType: "postgresql",
  fields: [
    { name: "id", dataType: "uuid", isPrimary: true },
    { name: "email", dataType: "varchar", length: 255, nullable: false },
    { name: "created_at", dataType: "timestamp", defaultValue: "CURRENT_TIMESTAMP" }
  ],
  indexes: [
    { name: "idx_email", fields: ["email"], unique: true }
  ]
}
```

### NoSQL Schema Example
```typescript
// Define a Product collection
{
  name: "products",
  type: "nosql",
  databaseType: "mongodb",
  fields: [
    { name: "_id", dataType: "objectId" },
    { name: "name", dataType: "string", required: true },
    { name: "price", dataType: "decimal128" },
    { name: "tags", dataType: "array", schema: [{ dataType: "string" }] }
  ]
}
```

## 🙏 Acknowledgments

- React Flow for canvas functionality
- Tailwind CSS for styling system
- Zustand for state management
- Lucide for beautiful icons

---

Built with ❤️ using Next.js 14, TypeScript, and React Flow
