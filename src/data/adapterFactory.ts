import type { DataAdapter } from './DataAdapter';
import { FirebaseAdapter, isFirebaseConfigured } from './FirebaseAdapter';
import { LocalAdapter } from './LocalAdapter';

let instance: DataAdapter | null = null;

export function getDataAdapter(): DataAdapter {
  if (!instance) {
    instance = isFirebaseConfigured() ? new FirebaseAdapter() : new LocalAdapter();
  }
  return instance;
}
