import type { CollectionName } from '../types';

export interface QueryFilter {
  field: string;
  op: '==' | '>=' | '<=';
  value: string | number | boolean;
}

export type BatchOperation =
  | { type: 'set'; collection: CollectionName; id: string; data: Record<string, unknown> }
  | { type: 'update'; collection: CollectionName; id: string; partial: Record<string, unknown> }
  | { type: 'delete'; collection: CollectionName; id: string };

export interface DataAdapter {
  readonly mode: 'local' | 'firebase';
  subscribe<T extends { id: string }>(
    collection: CollectionName,
    filters: QueryFilter[] | null,
    callback: (items: T[]) => void
  ): () => void;
  get<T extends { id: string }>(collection: CollectionName, id: string): Promise<T | null>;
  getAll<T extends { id: string }>(
    collection: CollectionName,
    filters?: QueryFilter[] | null
  ): Promise<T[]>;
  set<T extends { id: string }>(collection: CollectionName, id: string, data: T): Promise<void>;
  update<T extends { id: string }>(
    collection: CollectionName,
    id: string,
    partial: Partial<T>
  ): Promise<void>;
  delete(collection: CollectionName, id: string): Promise<void>;
  batchWrite(operations: BatchOperation[]): Promise<void>;
}
