/**
 * Validation Panel - Shows errors and suggestions
 */

'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, AlertTriangle, Info, Lightbulb } from 'lucide-react';
import { ValidationError } from '@/lib/schema/types';
import { cn } from '@/lib/utils';

interface ValidationPanelProps {
  errors: ValidationError[];
  className?: string;
}

export default function ValidationPanel({ errors, className }: ValidationPanelProps) {
  const errorItems = errors.filter((e) => e.type === 'error');
  const warningItems = errors.filter((e) => e.type === 'warning');
  const infoItems = errors.filter((e) => e.type === 'info');

  // Best practice suggestions based on common patterns
  const suggestions = [
    {
      icon: Lightbulb,
      color: 'text-blue-500',
      title: 'Primary Key Required',
      description: 'Every SQL table should have a primary key for data integrity',
      trigger: (errors: ValidationError[]) =>
        errors.some((e) => e.message.includes('primary key')),
    },
    {
      icon: Lightbulb,
      color: 'text-green-500',
      title: 'Index Performance',
      description: 'Add indexes to fields frequently used in WHERE, JOIN, and ORDER BY clauses',
      trigger: () => true, // Always show
    },
    {
      icon: Lightbulb,
      color: 'text-purple-500',
      title: 'Naming Convention',
      description: 'Use consistent naming: PascalCase for entities, camelCase/snake_case for fields',
      trigger: () => true, // Always show
    },
  ];

  const activeSuggestions = suggestions.filter((s) => s.trigger(errors));

  if (errors.length === 0 && activeSuggestions.length === 0) {
    return null;
  }

  return (
    <div className={cn('space-y-3', className)}>
      {/* Errors */}
      {errorItems.length > 0 && (
        <Card className="border-red-200 dark:border-red-900">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertCircle className="w-4 h-4" />
              Errors ({errorItems.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {errorItems.map((error, index) => (
              <div
                key={index}
                className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-red-900 dark:text-red-100">
                      {error.message}
                    </p>
                    {error.fieldId && (
                      <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                        Field ID: <code className="bg-red-100 dark:bg-red-900/50 px-1 py-0.5 rounded">{error.fieldId}</code>
                      </p>
                    )}
                    {error.suggestion && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-2 flex items-start gap-1">
                        <Info className="w-3 h-3 flex-shrink-0 mt-0.5" />
                        <span>{error.suggestion}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Warnings */}
      {warningItems.length > 0 && (
        <Card className="border-yellow-200 dark:border-yellow-900">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2 text-yellow-600 dark:text-yellow-400">
              <AlertTriangle className="w-4 h-4" />
              Warnings ({warningItems.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {warningItems.map((warning, index) => (
              <div
                key={index}
                className="p-3 rounded-lg bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-900"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-yellow-900 dark:text-yellow-100">
                      {warning.message}
                    </p>
                    {warning.fieldId && (
                      <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                        Field ID: <code className="bg-yellow-100 dark:bg-yellow-900/50 px-1 py-0.5 rounded">{warning.fieldId}</code>
                      </p>
                    )}
                    {warning.suggestion && (
                      <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-2 flex items-start gap-1">
                        <Info className="w-3 h-3 flex-shrink-0 mt-0.5" />
                        <span>{warning.suggestion}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Best Practice Suggestions */}
      {activeSuggestions.length > 0 && (
        <Card className="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2 text-blue-600 dark:text-blue-400">
              <Lightbulb className="w-4 h-4" />
              Suggestions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {activeSuggestions.map((suggestion, index) => (
              <div key={index} className="flex items-start gap-2 text-sm">
                <suggestion.icon className={cn('w-4 h-4 flex-shrink-0 mt-0.5', suggestion.color)} />
                <div>
                  <p className="font-medium text-foreground">{suggestion.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">{suggestion.description}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
