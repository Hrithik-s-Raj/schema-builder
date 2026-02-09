'use client';

import { useEffect, useState } from 'react';
import { useSchemaStore } from '@/lib/store/schema-store';
import SchemaCanvas from '@/components/canvas/schema-canvas';
import EntitiesListPanel from '@/components/sidebar/entities-list-panel';
import EntityPropertiesPanel from '@/components/sidebar/entity-properties-panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import ThemeToggle from '@/components/theme-toggle';
import {
  Database,
  Plus,
  FolderOpen,
  Settings,
  GitBranch,
  AlertCircle,
  CheckCircle2,
  Menu,
  X,
  Sparkles,
  Zap,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { DatabaseType } from '@/lib/schema/types';

export default function HomePage() {
  const { schema, createSchema, validationErrors } = useSchemaStore();
  const [showWelcome, setShowWelcome] = useState(true);
  const [showSidebar, setShowSidebar] = useState(true);
  const [showPropertiesPanel, setShowPropertiesPanel] = useState(true);

  useEffect(() => {
    if (schema) {
      setShowWelcome(false);
    }
  }, [schema]);

  const handleCreateSchema = (name: string, databaseType: DatabaseType) => {
    createSchema(name, databaseType);
    setShowWelcome(false);
  };

  const errorCount = validationErrors.filter((e) => e.type === 'error').length;
  const warningCount = validationErrors.filter((e) => e.type === 'warning').length;

  if (showWelcome) {
    return <WelcomeScreen onCreateSchema={handleCreateSchema} />;
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Top Navigation */}
      <header className="h-14 border-b bg-card px-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowSidebar(!showSidebar)}
          >
            {showSidebar ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>

          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-primary" />
            <h1 className="text-lg font-bold">Schema Builder</h1>
          </div>

          {schema && (
            <>
              <div className="h-6 w-px bg-border" />
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{schema.name}</span>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                  v{schema.version}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Validation Status */}
          {schema && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border bg-background">
              {errorCount === 0 ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span className="text-xs font-medium">Valid</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-red-500" />
                  <span className="text-xs font-medium text-red-500">
                    {errorCount} {errorCount === 1 ? 'error' : 'errors'}
                  </span>
                </>
              )}
              {warningCount > 0 && (
                <>
                  <div className="h-3 w-px bg-border" />
                  <span className="text-xs font-medium text-yellow-500">
                    {warningCount} {warningCount === 1 ? 'warning' : 'warnings'}
                  </span>
                </>
              )}
            </div>
          )}

          <Button variant="outline" size="sm">
            <GitBranch className="w-4 h-4" />
            Versions
          </Button>

          <Button variant="outline" size="sm">
            <Settings className="w-4 h-4" />
          </Button>

          <Button
            variant={showPropertiesPanel ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setShowPropertiesPanel(!showPropertiesPanel)}
          >
            Properties
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        {showSidebar && <EntitiesListPanel />}

        {/* Canvas */}
        <div className="flex-1 relative">
          <SchemaCanvas />
        </div>

        {/* Right Properties Panel */}
        {showPropertiesPanel && <EntityPropertiesPanel />}
      </div>
    </div>
  );
}

function WelcomeScreen({
  onCreateSchema,
}: {
  onCreateSchema: (name: string, databaseType: DatabaseType) => void;
}) {
  const [schemaName, setSchemaName] = useState('');
  const [selectedDatabase, setSelectedDatabase] = useState<DatabaseType>('postgresql');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const databases: { 
    type: DatabaseType; 
    label: string; 
    category: 'sql' | 'nosql'; 
    available: boolean;
    description: string;
    icon: string;
  }[] = [
    { type: 'mysql', label: 'MySQL', category: 'sql', available: true, description: 'Most popular open-source', icon: '🐬' },
    { type: 'postgresql', label: 'PostgreSQL', category: 'sql', available: true, description: 'Advanced features & standards', icon: '🐘' },
    { type: 'sqlserver', label: 'SQL Server', category: 'sql', available: false, description: 'Microsoft enterprise DB', icon: '🗄️' },
    { type: 'oracle', label: 'Oracle', category: 'sql', available: false, description: 'Enterprise-grade RDBMS', icon: '🏛️' },
    { type: 'mongodb', label: 'MongoDB', category: 'nosql', available: true, description: 'Flexible document storage', icon: '🍃' },
    { type: 'dynamodb', label: 'DynamoDB', category: 'nosql', available: false, description: 'AWS NoSQL database', icon: '⚡' },
    { type: 'cassandra', label: 'Cassandra', category: 'nosql', available: false, description: 'Distributed NoSQL', icon: '📊' },
  ];

  const handleCreate = () => {
    if (schemaName.trim()) {
      onCreateSchema(schemaName, selectedDatabase);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4 md:p-8 relative">
      <ThemeToggle />
      <div className="max-w-5xl w-full">
        {!showCreateForm ? (
          <>
            {/* Hero Section */}
            <div className="text-center mb-10 animate-in fade-in slide-in-from-bottom-4 duration-1000">
              <div className="relative inline-block mb-5">
                <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-blue-400 via-indigo-500 to-purple-500 rounded-2xl blur-xl opacity-20"></div>
                <div className="relative inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 dark:from-blue-600 dark:via-indigo-700 dark:to-purple-700 shadow-xl shadow-blue-500/20 dark:shadow-blue-600/30">
                  <Database className="w-8 h-8 text-white" />
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-100 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 mb-4">
                <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span className="text-xs font-medium text-blue-700 dark:text-blue-300">Enterprise-Grade Schema Designer</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-black mb-3 bg-gradient-to-r from-slate-900 via-blue-800 to-indigo-900 dark:from-white dark:via-blue-200 dark:to-indigo-200 bg-clip-text text-transparent leading-tight">
                Schema Builder
              </h1>
              <p className="text-base md:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed mb-2">
                Visual schema design platform for <span className="font-semibold text-slate-800 dark:text-slate-200">SQL</span> and <span className="font-semibold text-slate-800 dark:text-slate-200">NoSQL</span> databases.
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-500 max-w-xl mx-auto">
                <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold">
                  <Shield className="w-3.5 h-3.5" />
                  Design with confidence
                </span>
                {' '}using built-in best practices and real-time validation.
              </p>
            </div>

            {/* Feature Cards */}
            <div className="grid md:grid-cols-3 gap-4 mb-10 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200">
              <Card className="group border-0 shadow-lg bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm hover:shadow-xl transition-all hover:-translate-y-1 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent dark:from-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <CardContent className="p-4 text-center relative z-10">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center mx-auto mb-3 shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
                    <CheckCircle2 className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-bold text-sm mb-1.5 text-slate-900 dark:text-slate-100">Best Practices</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Built-in guidance for naming, indexing, and data modeling</p>
                </CardContent>
              </Card>
              
              <Card className="group border-0 shadow-lg bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm hover:shadow-xl transition-all hover:-translate-y-1 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent dark:from-green-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <CardContent className="p-4 text-center relative z-10">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center mx-auto mb-3 shadow-md shadow-green-500/20 group-hover:scale-105 transition-transform">
                    <Zap className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-bold text-sm mb-1.5 text-slate-900 dark:text-slate-100">Real-time Validation</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Catch errors early with instant schema validation</p>
                </CardContent>
              </Card>
              
              <Card className="group border-0 shadow-lg bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm hover:shadow-xl transition-all hover:-translate-y-1 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent dark:from-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <CardContent className="p-4 text-center relative z-10">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center mx-auto mb-3 shadow-md shadow-purple-500/20 group-hover:scale-105 transition-transform">
                    <Database className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-bold text-sm mb-1.5 text-slate-900 dark:text-slate-100">Multi-Database</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Support for MySQL, PostgreSQL, MongoDB, and more</p>
                </CardContent>
              </Card>
            </div>

            {/* Action Cards */}
            <div className="grid md:grid-cols-2 gap-4 max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300">
              <Card 
                className="group border-0 shadow-lg bg-gradient-to-br from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 cursor-pointer transition-all hover:shadow-xl hover:scale-[1.02] text-white overflow-hidden relative"
                onClick={() => setShowCreateForm(true)}
              >
                <div className="absolute inset-0 bg-grid-white/10 [mask-image:radial-gradient(white,transparent_85%)]"></div>
                <CardHeader className="relative z-10 p-5">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <Plus className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-lg text-white mb-1">Create New Schema</CardTitle>
                  <CardDescription className="text-blue-100 text-xs">
                    Start designing a new database schema from scratch with our visual canvas
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="border-2 border-dashed border-slate-300 dark:border-slate-700 shadow-lg bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm cursor-not-allowed relative overflow-hidden">
                <div className="absolute top-3 right-3 px-2 py-1 rounded-full bg-slate-200 dark:bg-slate-700 text-xs font-medium text-slate-600 dark:text-slate-400">
                  Coming Soon
                </div>
                <CardHeader className="p-5">
                  <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center mb-3">
                    <FolderOpen className="w-6 h-6 text-slate-400 dark:text-slate-600" />
                  </div>
                  <CardTitle className="text-lg text-slate-400 dark:text-slate-600 mb-1">Open Existing Schema</CardTitle>
                  <CardDescription className="text-slate-500 dark:text-slate-600 text-xs">
                    Load and continue working on a previously saved schema
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </>
        ) : (
          <Card className="max-w-2xl mx-auto border-0 shadow-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm animate-in fade-in zoom-in-95 duration-500">
            <CardHeader className="border-b bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-900 p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
                  <Database className="w-5 h-5 text-white" />
                </div>
                <div>
                  <CardTitle className="text-xl">Create New Schema</CardTitle>
                  <CardDescription className="text-sm">
                    Choose your database type and give your schema a name
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Schema Name */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-bold">1</span>
                  Schema Name
                </label>
                <Input
                  placeholder="e.g., ecommerce-db, user-service-schema"
                  value={schemaName}
                  onChange={(e) => setSchemaName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                  className="h-10 text-sm border-2 focus:border-blue-500 dark:focus:border-blue-400"
                  autoFocus
                />
              </div>

              {/* Database Selection */}
              <div className="space-y-3">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-bold">2</span>
                  Database Type
                </label>

                {/* SQL Databases */}
                <div>
                  <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700"></div>
                    SQL Databases
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700"></div>
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {databases
                      .filter((db) => db.category === 'sql')
                      .map((db) => (
                        <button
                          key={db.type}
                          disabled={!db.available}
                          onClick={() => setSelectedDatabase(db.type)}
                          className={cn(
                            'p-3 rounded-lg border-2 text-left transition-all',
                            selectedDatabase === db.type
                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/50 shadow-md shadow-blue-500/20'
                              : 'border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 bg-white dark:bg-slate-800/50',
                            !db.available && 'opacity-40 cursor-not-allowed'
                          )}
                        >
                          <div className="flex items-start gap-2">
                            <div className="text-xl">{db.icon}</div>
                            <div className="flex-1 min-w-0">
                              <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">{db.label}</div>
                              <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                {db.available ? db.description : 'Coming soon'}
                              </div>
                            </div>
                            {selectedDatabase === db.type && (
                              <CheckCircle2 className="w-4 h-4 text-blue-500 flex-shrink-0" />
                            )}
                          </div>
                        </button>
                      ))}
                  </div>
                </div>

                {/* NoSQL Databases */}
                <div>
                  <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700"></div>
                    NoSQL Databases
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700"></div>
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {databases
                      .filter((db) => db.category === 'nosql')
                      .map((db) => (
                        <button
                          key={db.type}
                          disabled={!db.available}
                          onClick={() => setSelectedDatabase(db.type)}
                          className={cn(
                            'p-3 rounded-lg border-2 text-left transition-all',
                            selectedDatabase === db.type
                              ? 'border-green-500 bg-green-50 dark:bg-green-950/50 shadow-md shadow-green-500/20'
                              : 'border-slate-200 dark:border-slate-700 hover:border-green-300 dark:hover:border-green-700 bg-white dark:bg-slate-800/50',
                            !db.available && 'opacity-40 cursor-not-allowed'
                          )}
                        >
                          <div className="flex items-start gap-2">
                            <div className="text-xl">{db.icon}</div>
                            <div className="flex-1 min-w-0">
                              <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">{db.label}</div>
                              <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                {db.available ? db.description : 'Coming soon'}
                              </div>
                            </div>
                            {selectedDatabase === db.type && (
                              <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                            )}
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-3">
                <Button 
                  onClick={handleCreate} 
                  disabled={!schemaName.trim()} 
                  size="default"
                  className="flex-1 h-10 text-sm font-semibold shadow-lg shadow-blue-500/30 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Schema
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowCreateForm(false)}
                  size="default"
                  className="px-6 h-10 text-sm font-semibold border-2"
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
