# Quick Start Guide

## Getting Started

1. **Start the Development Server**
   ```bash
   npm run dev
   ```

2. **Open Your Browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

3. **Create Your First Schema**
   - Click "Create New Schema"
   - Choose a database type (PostgreSQL recommended for SQL, MongoDB for NoSQL)
   - Enter a name like "my-app-schema"
   - Click "Create Schema"

## Basic Workflow

### 1. Add Entities (Tables/Collections)

**Left Sidebar:**
- Click the "+" button
- Enter entity name (e.g., "users", "products", "orders")
- Press Enter or click "Create"

### 2. Define Fields

**Select an entity, then in the right panel:**
- Enter field name (e.g., "email", "price", "status")
- Select data type from dropdown
- Click "+" to add the field
- Repeat for all fields

### 3. Create Relationships

**On the Canvas:**
- Drag from the circular handle on one entity
- Drop onto another entity's handle
- A relationship line appears automatically

### 4. Configure Entity Properties

**Right Panel > Settings Tab:**
- Set display name
- Add description
- Configure database-specific options

### 5. Export Your Schema

**Left Sidebar:**
- Click "Export Schema" button
- SQL: Downloads .sql file with DDL
- NoSQL: Downloads .json with schema definitions

## Tips & Shortcuts

### Canvas Navigation
- **Zoom**: Mouse wheel or zoom buttons (top right)
- **Pan**: Click and drag empty space
- **Fit View**: Click "Fit View" button
- **Auto Layout**: Click "Auto Layout" for organized positioning

### Entity Management
- **Select**: Click on entity card
- **Move**: Drag entity to reposition
- **Delete**: Settings tab > Delete Entity button

### Validation
- **Real-time**: Errors show immediately
- **Status**: Check top bar for error/warning count
- **Details**: Hover over validation indicator

## Example: E-commerce Schema

### Step 1: Create Schema
- Name: "ecommerce-db"
- Database: PostgreSQL

### Step 2: Add Users Entity
```
users
├── id (uuid, primary key)
├── email (varchar 255, not null, unique)
├── password_hash (varchar 255, not null)
├── created_at (timestamp, default CURRENT_TIMESTAMP)
└── updated_at (timestamp)
```

### Step 3: Add Products Entity
```
products
├── id (uuid, primary key)
├── name (varchar 255, not null)
├── description (text)
├── price (decimal 10,2, not null)
├── stock (int, default 0)
└── created_at (timestamp)
```

### Step 4: Add Orders Entity
```
orders
├── id (uuid, primary key)
├── user_id (uuid, foreign key -> users.id)
├── total (decimal 10,2, not null)
├── status (varchar 50)
└── created_at (timestamp)
```

### Step 5: Create Relationships
- orders.user_id → users.id (many-to-one)

### Step 6: Export
- Click "Export Schema"
- Get complete DDL with tables, constraints, and indexes

## MongoDB Example

### Create Product Collection
```
products
├── _id (objectId)
├── name (string, required)
├── price (decimal128)
├── category (string)
├── tags (array of strings)
├── metadata (object)
│   ├── weight (number)
│   └── dimensions (object)
└── created_at (date)
```

## Troubleshooting

### Entity Not Showing?
- Check if entity was created in left sidebar
- Try "Fit View" to locate it
- Use "Auto Layout" to organize

### Can't Add Field?
- Ensure entity is selected (highlighted)
- Check field name is not empty
- Verify data type is selected

### Validation Errors?
- Check top bar for error count
- Review field requirements (e.g., VARCHAR needs length)
- Ensure primary key is defined

### Export Not Working?
- Ensure at least one entity exists
- Check browser console for errors
- Try different export format

## Advanced Features

### Audit Fields
Enable in entity settings to automatically add:
- created_at
- updated_at
- created_by
- updated_by

### Soft Deletes
Enable in settings to add:
- deleted_at
- deleted_by

### Indexes
- Navigate to Indexes tab
- Add indexes for frequently queried fields
- Mark as unique if needed

### Constraints
- Primary keys: Automatically handled
- Foreign keys: Created via relationships
- Unique: Set on individual fields
- Check: Custom validation rules

## Next Steps

1. **Explore Database Types**: Try MySQL vs PostgreSQL differences
2. **NoSQL Modeling**: Create MongoDB schemas with nested objects
3. **Complex Relationships**: Model many-to-many with junction tables
4. **Export & Use**: Generate DDL and use in your projects
5. **Version Control**: Save different versions of your schema

## Need Help?

- Check README.md for detailed documentation
- Review example schemas in `/examples` folder
- Check validation messages for hints
- Explore the UI - most features are discoverable

---

Happy Schema Building! 🚀
