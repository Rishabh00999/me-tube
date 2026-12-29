import { and, desc, eq, lt, or, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { z } from "zod";

export const dateCursorSchema = z
  .object({ id: z.string().uuid(), date: z.date() })
  .nullish();

export const limitSchema = z.number().min(1).max(100);

type DateCursor = z.infer<typeof dateCursorSchema>;

// Postgres stores microseconds but a JS Date only keeps milliseconds, so compare
// at millisecond precision. Otherwise rows can be skipped between pages.
const toMs = (column: PgColumn) => sql`date_trunc('milliseconds', ${column})`;

export const afterCursor = (
  dateColumn: PgColumn,
  idColumn: PgColumn,
  cursor: DateCursor
) => {
  if (!cursor) return undefined;

  const date = sql`${cursor.date.toISOString()}::timestamp`;

  return or(
    lt(toMs(dateColumn), date),
    and(eq(toMs(dateColumn), date), lt(idColumn, cursor.id))
  );
};

export const newestFirst = (dateColumn: PgColumn, idColumn: PgColumn) => [
  desc(toMs(dateColumn)),
  desc(idColumn),
];

// Queries fetch limit + 1 rows; the extra row only tells us there is a next page.
export const toPage = <T, C>(
  rows: T[],
  limit: number,
  getCursor: (lastItem: T) => C
) => {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;

  return {
    items,
    nextCursor: hasMore ? getCursor(items[items.length - 1]) : null,
  };
};
