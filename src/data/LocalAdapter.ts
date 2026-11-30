import type { CollectionName } from '../types';
import type { BatchOperation, DataAdapter, QueryFilter } from './DataAdapter';

const STORAGE_PREFIX = 'mess_v1_';
const CHANNEL_NAME = 'mess-manager-sync';

type Listener = () => void;

function matchesFilters<T extends Record<string, unknown>>(
  item: T,
  filters: QueryFilter[] | null | undefined
): boolean {
  if (!filters || filters.length === 0) return true;
  return filters.every((f) => {
    const val = item[f.field];
    if (f.op === '==') return val === f.value;
    if (f.op === '>=') return typeof val === 'string' && typeof f.value === 'string' && val >= f.value;
    if (f.op === '<=') return typeof val === 'string' && typeof f.value === 'string' && val <= f.value;
    return true;
  });
}

export class LocalAdapter implements DataAdapter {
  readonly mode = 'local' as const;
  private listeners = new Map<CollectionName, Set<Listener>>();
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      if ('BroadcastChannel' in window) {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (event) => {
          const col = event.data?.collection as CollectionName | undefined;
          if (col) {
            this.notify(col);
          } else {
            this.notifyAll();
          }
        };
      }
      window.addEventListener('storage', (event) => {
        if (event.key && event.key.startsWith(STORAGE_PREFIX)) {
          const col = event.key.slice(STORAGE_PREFIX.length) as CollectionName;
          this.notify(col);
        }
      });
    }
  }

  private key(collection: CollectionName): string {
    return `${STORAGE_PREFIX}${collection}`;
  }

  private readRaw<T extends { id: string }>(collection: CollectionName): Record<string, T> {
    try {
      const raw = localStorage.getItem(this.key(collection));
      if (!raw) return {};
      return JSON.parse(raw) as Record<string, T>;
    } catch {
      return {};
    }
  }

  private writeRaw<T extends { id: string }>(
    collection: CollectionName,
    map: Record<string, T>,
    broadcast = true
  ): void {
    localStorage.setItem(this.key(collection), JSON.stringify(map));
    this.notify(collection);
    if (broadcast && this.channel) {
      this.channel.postMessage({ collection });
    }
  }

  private notify(collection: CollectionName): void {
    const set = this.listeners.get(collection);
    if (!set) return;
    for (const cb of set) {
      cb();
    }
  }

  private notifyAll(): void {
    for (const col of this.listeners.keys()) {
      this.notify(col);
    }
  }

  subscribe<T extends { id: string }>(
    collection: CollectionName,
    filters: QueryFilter[] | null,
    callback: (items: T[]) => void
  ): () => void {
    const emit = () => {
      const all = Object.values(this.readRaw<T>(collection));
      const filtered = all.filter((item) =>
        matchesFilters(item as unknown as Record<string, unknown>, filters)
      );
      callback(filtered);
    };

    if (!this.listeners.has(collection)) {
      this.listeners.set(collection, new Set());
    }
    this.listeners.get(collection)!.add(emit);
    // Initial emit
    emit();

    return () => {
      this.listeners.get(collection)?.delete(emit);
    };
  }

  async get<T extends { id: string }>(collection: CollectionName, id: string): Promise<T | null> {
    const map = this.readRaw<T>(collection);
    return map[id] ?? null;
  }

  async getAll<T extends { id: string }>(
    collection: CollectionName,
    filters?: QueryFilter[] | null
  ): Promise<T[]> {
    const all = Object.values(this.readRaw<T>(collection));
    return all.filter((item) =>
      matchesFilters(item as unknown as Record<string, unknown>, filters)
    );
  }

  async set<T extends { id: string }>(
    collection: CollectionName,
    id: string,
    data: T
  ): Promise<void> {
    const map = this.readRaw<T>(collection);
    map[id] = { ...data, id };
    this.writeRaw(collection, map);
  }

  async update<T extends { id: string }>(
    collection: CollectionName,
    id: string,
    partial: Partial<T>
  ): Promise<void> {
    const map = this.readRaw<T>(collection);
    const existing = map[id];
    if (!existing) return;
    map[id] = { ...existing, ...partial, id };
    this.writeRaw(collection, map);
  }

  async delete(collection: CollectionName, id: string): Promise<void> {
    const map = this.readRaw(collection);
    if (id in map) {
      delete map[id];
      this.writeRaw(collection, map);
    }
  }

  async batchWrite(operations: BatchOperation[]): Promise<void> {
    const touched = new Set<CollectionName>();
    const cache = new Map<CollectionName, Record<string, { id: string }>>();

    const getMap = (col: CollectionName) => {
      if (!cache.has(col)) {
        cache.set(col, this.readRaw(col));
      }
      return cache.get(col)!;
    };

    for (const op of operations) {
      const map = getMap(op.collection);
      touched.add(op.collection);
      if (op.type === 'set') {
        map[op.id] = { ...op.data, id: op.id };
      } else if (op.type === 'update') {
        if (map[op.id]) {
          map[op.id] = { ...map[op.id], ...op.partial, id: op.id };
        }
      } else if (op.type === 'delete') {
        delete map[op.id];
      }
    }

    for (const col of touched) {
      this.writeRaw(col, cache.get(col)!);
    }
  }
}
