'use client';

import React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import type { ModuleQuestion } from './types';

interface ExistingQuestionsProps {
  items: ModuleQuestion[];
  state: 'loading' | 'ready' | 'error';
  onRefresh: () => void;
  /** Deletes one question. The portal also writes it to the audit log. */
  onDelete?: (question: ModuleQuestion) => Promise<{ ok: true } | { ok: false; error: string }>;
}

export function ExistingQuestions({ items, state, onRefresh, onDelete }: ExistingQuestionsProps) {
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  const confirmDelete = async (question: ModuleQuestion) => {
    if (!onDelete) return;
    setDeleteError(null);
    const result = await onDelete(question);
    if (!result.ok) setDeleteError(result.error);
  };

  return (
    <div className="p-4 rounded-lg bg-navy-900 border border-steel-700/60 space-y-4">
      <div className="flex items-center justify-between border-b border-steel-700/40 pb-3">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-steel-100">
            Module Question Bank ({items.length})
          </h2>
          <p className="text-[11px] text-steel-300">
            Stored questions linked to the active module ID
          </p>
        </div>

        <Button type="button" variant="secondary" size="sm" onClick={onRefresh}>
          🔄 Refresh
        </Button>
      </div>

      {deleteError && (
        <div role="alert" className="p-3 rounded bg-red-950/40 border border-red-500/40 text-xs font-mono text-red-300">
          Could not delete: {deleteError}
        </div>
      )}

      {state === 'loading' && (
        <div className="p-8 text-center text-xs font-mono text-steel-300">
          Loading module question inventory...
        </div>
      )}

      {state === 'error' && (
        <div className="p-4 rounded bg-red-950/40 border border-red-500/40 text-xs font-mono text-red-300 text-center">
          Failed to load questions from database.
        </div>
      )}

      {state === 'ready' && items.length === 0 && (
        <div className="p-8 text-center text-xs font-mono text-steel-500">
          No questions in this module yet. Use Single Entry or Bulk Parser to add some.
        </div>
      )}

      {state === 'ready' && items.length > 0 && (
        <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
          {items.map((q, idx) => (
            <div
              key={q.id || idx}
              className="p-3 rounded bg-navy-950 border border-steel-700 space-y-2 text-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="font-mono font-bold text-emerald-400">
                  #{q.position ?? idx + 1}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-400/10 border border-emerald-400/40 text-emerald-300">
                    Correct: Option {q.correct_option}
                  </span>
                  {onDelete && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" aria-label={`Delete question ${q.position ?? idx + 1}`}>
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent tone="danger">
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete question #{q.position ?? idx + 1}?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This removes the question from the module for good. The action is saved in the audit log.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Keep it</AlertDialogCancel>
                          <AlertDialogAction onClick={() => void confirmDelete(q)}>Delete question</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </div>

              <p className="font-mono text-steel-100 leading-relaxed whitespace-pre-wrap">
                {q.question_text}
              </p>

              {q.explanation && (
                <p className="text-[11px] font-mono text-steel-300 border-t border-steel-700 pt-2">
                  <strong className="text-steel-100">Solution:</strong> {q.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}