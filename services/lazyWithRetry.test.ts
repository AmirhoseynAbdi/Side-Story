import test from 'node:test';
import assert from 'node:assert/strict';
import { importWithRetry, isDynamicImportError } from './lazyWithRetry';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, val: string) => {
      store.set(key, val);
    },
  };
}

test('isDynamicImportError identifies browser dynamic import fetch failures accurately', () => {
  assert.equal(
    isDynamicImportError(
      new TypeError('Failed to fetch dynamically imported module: https://example.com/EntityManager.tsx')
    ),
    true
  );
  assert.equal(
    isDynamicImportError(new Error('Importing a module script failed.')),
    true
  );
  assert.equal(
    isDynamicImportError(new Error('Cannot read properties of undefined')),
    false
  );
});

test('importWithRetry recovers automatically when a transient dynamic import failure succeeds on retry', async () => {
  let attempts = 0;
  const delays: number[] = [];
  const result = await importWithRetry(
    async () => {
      attempts++;
      if (attempts < 3) {
        throw new TypeError(
          'Failed to fetch dynamically imported module: https://example.com/components/editor/EntityManager.tsx'
        );
      }
      return { default: 'EntityManagerComponent' };
    },
    {
      retries: 2,
      baseDelayMs: 100,
      delayFn: async (ms) => {
        delays.push(ms);
      },
      storage: createMemoryStorage(),
      reloadPage: () => {
        throw new Error('Should not reload when retry succeeds');
      },
    }
  );

  assert.equal(attempts, 3);
  assert.deepEqual(delays, [100, 200]);
  assert.equal(result.default, 'EntityManagerComponent');
});

test('importWithRetry does not retry non-network runtime errors', async () => {
  let attempts = 0;
  await assert.rejects(
    () =>
      importWithRetry(
        async () => {
          attempts++;
          throw new ReferenceError('unexpected runtime bug');
        },
        {
          retries: 2,
          delayFn: async () => {},
          storage: createMemoryStorage(),
        }
      ),
    /unexpected runtime bug/
  );
  assert.equal(attempts, 1);
});

test('importWithRetry triggers at most one guarded reload within cooldown when retries exhaust', async () => {
  const storage = createMemoryStorage();
  let reloads = 0;
  const fakeTime = 1_000_000;

  // First exhaustion triggers reload (we race against a short timer since it intentionally stays pending while reloading)
  const firstCall = importWithRetry(
    async () => {
      throw new TypeError('Failed to fetch dynamically imported module: /EntityManager.tsx');
    },
    {
      retries: 1,
      delayFn: async () => {},
      storage,
      now: () => fakeTime,
      reloadPage: () => {
        reloads++;
      },
    }
  );

  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(reloads, 1);

  // Second exhaustion within 15s cooldown must NOT trigger another reload and must reject cleanly
  await assert.rejects(
    () =>
      importWithRetry(
        async () => {
          throw new TypeError('Failed to fetch dynamically imported module: /EntityManager.tsx');
        },
        {
          retries: 1,
          delayFn: async () => {},
          storage,
          now: () => fakeTime + 5_000,
          reloadPage: () => {
            reloads++;
          },
        }
      ),
    /Failed to fetch dynamically imported module/
  );

  assert.equal(reloads, 1);
  void firstCall;
});
