import { Injectable } from '@angular/core';

export interface DraftAccessory {
  type: string;
  file: File;
}

export interface TryOnDraft {
  user: File | null;
  outfit: File | null;
  top: File | null;
  bottom: File | null;
  shoes: File | null;
  accessories: DraftAccessory[];
}

/**
 * Keeps the uploaded (already compressed) photos across the full-page redirect
 * to Stripe Checkout. Stored in IndexedDB on this device only, restored once
 * when the user returns, then deleted. Every method fails soft: a draft that
 * can't be saved or read must never block checkout.
 */
@Injectable({ providedIn: 'root' })
export class TryOnDraftService {
  private readonly DB = 'adattamento-draft';
  private readonly STORE = 'draft';
  private readonly KEY = 'current';
  private readonly MAX_AGE_MS = 60 * 60 * 1000; // ignore drafts older than 1 hour

  private open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(this.STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async save(draft: TryOnDraft): Promise<void> {
    try {
      const db = await this.open();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(this.STORE, 'readwrite');
        tx.objectStore(this.STORE).put({ ...draft, savedAt: Date.now() }, this.KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      db.close();
    } catch {
      /* storage unavailable (private mode, quota): carry on without a draft */
    }
  }

  /** Returns the saved draft (if recent) and deletes it. */
  async take(): Promise<TryOnDraft | null> {
    try {
      const db = await this.open();
      const record = await new Promise<any>((resolve, reject) => {
        const tx = db.transaction(this.STORE, 'readwrite');
        const store = tx.objectStore(this.STORE);
        const get = store.get(this.KEY);
        store.delete(this.KEY);
        tx.oncomplete = () => resolve(get.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      db.close();
      if (!record || Date.now() - (record.savedAt ?? 0) > this.MAX_AGE_MS) return null;
      return record as TryOnDraft;
    } catch {
      return null;
    }
  }

  async clear(): Promise<void> {
    await this.take();
  }
}
