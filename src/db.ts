export type Sql = {
  all<T>(query: string, ...params: unknown[]): Promise<T[]>;
  get<T>(query: string, ...params: unknown[]): Promise<T | undefined>;
  run(query: string, ...params: unknown[]): Promise<void>;
};

type D1Result = {
  results?: unknown[];
  meta?: { last_row_id?: number };
};

type Prepared = {
  bind: (...params: unknown[]) => Prepared;
  all: () => Promise<D1Result>;
  first: () => Promise<unknown>;
  run: () => Promise<D1Result>;
};

type D1Like = {
  prepare: (query: string) => Prepared;
};

function bound(statement: Prepared, params: unknown[]): Prepared {
  return params.length > 0 ? statement.bind(...params) : statement;
}

export function fromD1(database: D1Like): Sql {
  return {
    async all(query, ...params) {
      const result = await bound(database.prepare(query), params).all();
      return (result.results ?? []) as never;
    },
    async get(query, ...params) {
      const row = await bound(database.prepare(query), params).first();
      return (row ?? undefined) as never;
    },
    async run(query, ...params) {
      await bound(database.prepare(query), params).run();
    },
  };
}
