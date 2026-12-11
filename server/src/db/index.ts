import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { localStore } from './localStore.js';
import type { DatabaseSchema } from '../types.js';

type TableName = keyof DatabaseSchema;

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabaseClient: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseKey!, {
      auth: { persistSession: false },
    })
  : null;

/**
 * Unified repository helper that uses Supabase PostgreSQL when configured,
 * and falls back to persistent local JSON storage for zero-config local runs.
 */
export const db = {
  mode: isSupabaseConfigured ? 'supabase' : 'local_persistent',

  async findAll<T extends TableName>(
    table: T,
    filter?: Partial<DatabaseSchema[T][number]>
  ): Promise<DatabaseSchema[T]> {
    if (supabaseClient) {
      let query = supabaseClient.from(table).select('*');
      if (filter) {
        for (const [k, v] of Object.entries(filter)) {
          if (v !== undefined) {
            query = query.eq(k, v);
          }
        }
      }
      const { data, error } = await query;
      if (error) throw new Error(`Supabase query failed (${table}): ${error.message}`);
      return (data ?? []) as DatabaseSchema[T];
    }

    const rows = localStore.read()[table] as DatabaseSchema[T];
    if (!filter) return structuredClone(rows);
    return structuredClone(
      rows.filter((row) =>
        Object.entries(filter).every(([k, v]) => (row as unknown as Record<string, unknown>)[k] === v)
      )
    ) as DatabaseSchema[T];
  },

  async findOne<T extends TableName>(
    table: T,
    filter: Partial<DatabaseSchema[T][number]>
  ): Promise<DatabaseSchema[T][number] | null> {
    const rows = await this.findAll(table, filter);
    return rows[0] ?? null;
  },

  async insert<T extends TableName>(
    table: T,
    record: DatabaseSchema[T][number]
  ): Promise<DatabaseSchema[T][number]> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient.from(table).insert(record).select().single();
      if (error) throw new Error(`Supabase insert failed (${table}): ${error.message}`);
      return data as DatabaseSchema[T][number];
    }

    localStore.write((store) => {
      (store[table] as DatabaseSchema[T][number][]).push(record);
    });
    return structuredClone(record);
  },

  async update<T extends TableName>(
    table: T,
    id: string,
    patch: Partial<DatabaseSchema[T][number]>
  ): Promise<DatabaseSchema[T][number] | null> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from(table)
        .update(patch as never)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(`Supabase update failed (${table}): ${error.message}`);
      return data as DatabaseSchema[T][number];
    }

    let updated: DatabaseSchema[T][number] | null = null;
    localStore.write((store) => {
      const list = store[table] as Array<DatabaseSchema[T][number] & { id: string }>;
      const idx = list.findIndex((item) => item.id === id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...patch };
        updated = structuredClone(list[idx]);
      }
    });
    return updated;
  },

  async remove<T extends TableName>(table: T, id: string, userId?: string): Promise<boolean> {
    if (supabaseClient) {
      let query = supabaseClient.from(table).delete().eq('id', id);
      if (userId) query = query.eq('user_id', userId);
      const { error } = await query;
      if (error) throw new Error(`Supabase delete failed (${table}): ${error.message}`);
      return true;
    }

    let removed = false;
    localStore.write((store) => {
      const list = store[table] as Array<{ id: string; user_id?: string }>;
      const idx = list.findIndex(
        (item) => item.id === id && (!userId || item.user_id === userId)
      );
      if (idx !== -1) {
        list.splice(idx, 1);
        removed = true;
      }
    });
    return removed;
  },
};
