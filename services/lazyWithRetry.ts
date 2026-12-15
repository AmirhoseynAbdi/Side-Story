import React, { ComponentType, LazyExoticComponent } from 'react';

const RELOAD_GUARD_KEY = 'sidestory_dynamic_import_reload_at';
const RELOAD_COOLDOWN_MS = 15_000;

export function isDynamicImportError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === 'string'
        ? error
        : '';
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [\d\w-]+ failed|Unable to preload CSS/i.test(
    message
  );
}

export interface RetryImportOptions {
  retries?: number;
  baseDelayMs?: number;
  delayFn?: (ms: number) => Promise<void>;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  now?: () => number;
  reloadPage?: () => void;
}

const defaultDelay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function importWithRetry<T>(
  importer: () => Promise<T>,
  options: RetryImportOptions = {}
): Promise<T> {
  const retries = options.retries ?? 2;
  const baseDelayMs = options.baseDelayMs ?? 250;
  const delayFn = options.delayFn ?? defaultDelay;
  const now = options.now ?? (() => Date.now());
  const storage =
    options.storage !== undefined
      ? options.storage
      : typeof window !== 'undefined'
        ? window.sessionStorage
        : null;
  const reloadPage =
    options.reloadPage ??
    (typeof window !== 'undefined' ? () => window.location.reload() : undefined);

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await importer();
    } catch (err) {
      lastError = err;
      if (!isDynamicImportError(err)) {
        throw err;
      }
      if (attempt < retries) {
        await delayFn(baseDelayMs * (attempt + 1));
      }
    }
  }

  // All transient retries failed on a dynamic import error (e.g., stale Vite dep hash after server restart).
  // Trigger a single guarded reload to fetch the fresh module graph without risking a reload loop.
  if (reloadPage && storage) {
    try {
      const lastReloadRaw = storage.getItem(RELOAD_GUARD_KEY);
      const lastReloadAt = lastReloadRaw ? Number(lastReloadRaw) : 0;
      const current = now();
      if (!Number.isFinite(lastReloadAt) || current - lastReloadAt > RELOAD_COOLDOWN_MS) {
        storage.setItem(RELOAD_GUARD_KEY, String(current));
        reloadPage();
        // Keep Suspense pending briefly while the browser reloads so ErrorBoundary doesn't flash.
        return new Promise<T>(() => {});
      }
    } catch {
      // Ignore storage errors (e.g. restricted iframe storage) and fall through to throw.
    }
  }

  throw lastError;
}

export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  options?: RetryImportOptions
): LazyExoticComponent<T> {
  return React.lazy(() => importWithRetry(importer, options));
}
