import {
  collection as fsCollection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
} from 'firebase/firestore';
import type { CollectionName } from '../types';
import type { BatchOperation, DataAdapter, QueryFilter } from './DataAdapter';
import { getFirebaseInstances } from './firebaseApp';

export function isFirebaseConfigured(): boolean {
  const env = import.meta.env;
  return Boolean(
    env.VITE_FIREBASE_API_KEY &&
      env.VITE_FIREBASE_PROJECT_ID &&
      env.VITE_FIREBASE_APP_ID
  );
}

function buildConstraints(filters: QueryFilter[] | null | undefined): QueryConstraint[] {
  if (!filters || filters.length === 0) return [];
  return filters.map((f) => where(f.field, f.op, f.value));
}

/**
 * Recursively removes keys with `undefined` values so Firestore setDoc / updateDoc
 * never throws "Unsupported field value: undefined".
 */
function cleanForFirestore<T>(data: T): T {
  if (data === null || typeof data !== 'object') {
    return data;
  }
  if (Array.isArray(data)) {
    return data.map(cleanForFirestore) as unknown as T;
  }
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(data as Record<string, unknown>)) {
    if (val !== undefined) {
      result[key] = cleanForFirestore(val);
    }
  }
  return result as T;
}

export class FirebaseAdapter implements DataAdapter {
  readonly mode = 'firebase' as const;

  private get db() {
    return getFirebaseInstances().db;
  }

  subscribe<T extends { id: string }>(
    colName: CollectionName,
    filters: QueryFilter[] | null,
    callback: (items: T[]) => void
  ): () => void {
    const colRef = fsCollection(this.db, colName);
    const q = query(colRef, ...buildConstraints(filters));
    return onSnapshot(q, (snap) => {
      const items = snap.docs.map((d) => ({ ...d.data(), id: d.id } as T));
      callback(items);
    });
  }

  async get<T extends { id: string }>(colName: CollectionName, id: string): Promise<T | null> {
    const snap = await getDoc(doc(this.db, colName, id));
    if (!snap.exists()) return null;
    return { ...snap.data(), id: snap.id } as T;
  }

  async getAll<T extends { id: string }>(
    colName: CollectionName,
    filters?: QueryFilter[] | null
  ): Promise<T[]> {
    const colRef = fsCollection(this.db, colName);
    const q = query(colRef, ...buildConstraints(filters));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...d.data(), id: d.id } as T));
  }

  async set<T extends { id: string }>(
    colName: CollectionName,
    id: string,
    data: T
  ): Promise<void> {
    const cleaned = cleanForFirestore(data);
    await setDoc(doc(this.db, colName, id), cleaned);
  }

  async update<T extends { id: string }>(
    colName: CollectionName,
    id: string,
    partial: Partial<T>
  ): Promise<void> {
    const cleaned = cleanForFirestore(partial);
    await updateDoc(doc(this.db, colName, id), cleaned as Record<string, unknown>);
  }

  async delete(colName: CollectionName, id: string): Promise<void> {
    await deleteDoc(doc(this.db, colName, id));
  }

  async batchWrite(operations: BatchOperation[]): Promise<void> {
    const batch = writeBatch(this.db);
    for (const op of operations) {
      const ref = doc(this.db, op.collection, op.id);
      if (op.type === 'set') {
        batch.set(ref, cleanForFirestore(op.data));
      } else if (op.type === 'update') {
        batch.update(ref, cleanForFirestore(op.partial));
      } else if (op.type === 'delete') {
        batch.delete(ref);
      }
    }
    await batch.commit();
  }
}
