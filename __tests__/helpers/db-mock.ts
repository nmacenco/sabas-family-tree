// __tests__/helpers/db-mock.ts
// Chainable Proxy standing in for the Drizzle client (AGENTS.md > Testing Minimums).
// Any builder chain (`db.select().from().where()...`) records its calls; awaiting a chain
// resolves to the next queued result (or rejects if it is an Error). `transaction(fn)` runs
// `fn` with the same mock, so the real core logic runs against queued results.

type Call = { method: string; args: unknown[] };
type Settle = (resolve: (value: unknown) => void, reject: (reason: unknown) => void) => void;

function createDbMock() {
  const results: unknown[] = [];
  const calls: Call[] = [];

  const settle: Settle = (resolve, reject) => {
    const next = results.length > 0 ? results.shift() : [];
    if (next instanceof Error) reject(next);
    else resolve(next);
  };

  const record = (method: string) => {
    return (...args: unknown[]) => {
      calls.push({ method, args });
      return chain;
    };
  };

  const chain: unknown = new Proxy(() => undefined, {
    get(_target, prop) {
      if (prop === "then") return settle;
      if (typeof prop === "symbol") return undefined;
      return record(prop);
    },
  });

  const db: unknown = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "transaction") {
          return (fn: (tx: unknown) => unknown) => {
            calls.push({ method: "transaction", args: [] });
            return fn(db);
          };
        }
        if (typeof prop === "symbol" || prop === "then") return undefined;
        return record(prop);
      },
    },
  );

  return {
    db,
    calls,
    /** Queue the results of the next awaited queries, in order. */
    queue: (...values: unknown[]) => {
      results.push(...values);
    },
    methods: () => calls.map((call) => call.method),
    reset: () => {
      results.length = 0;
      calls.length = 0;
    },
  };
}

export const dbMock = createDbMock();
