import { useEffect, useState } from 'react';
import { getDataAdapter } from '../data/adapterFactory';
import type { QueryFilter } from '../data/DataAdapter';
import type { CollectionName } from '../types';

export function useCollection<T extends { id: string }>(
  collection: CollectionName,
  filters: QueryFilter[] | null = null
): { data: T[]; loading: boolean } {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const filterKey = JSON.stringify(filters ?? null);

  useEffect(() => {
    setLoading(true);
    const adapter = getDataAdapter();
    const parsedFilters = JSON.parse(filterKey) as QueryFilter[] | null;
    const unsub = adapter.subscribe<T>(collection, parsedFilters, (items) => {
      setData(items);
      setLoading(false);
    });
    return () => unsub();
  }, [collection, filterKey]);

  return { data, loading };
}
