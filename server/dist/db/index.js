import { createClient } from '@supabase/supabase-js';
import { localStore } from './localStore.js';
const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
export const supabaseClient = isSupabaseConfigured
    ? createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false },
    })
    : null;
/**
 * Unified repository helper that uses Supabase PostgreSQL when configured,
 * and falls back to persistent local JSON storage for zero-config local runs.
 */
export const db = {
    mode: isSupabaseConfigured ? 'supabase' : 'local_persistent',
    async findAll(table, filter) {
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
            if (error)
                throw new Error(`Supabase query failed (${table}): ${error.message}`);
            return (data ?? []);
        }
        const rows = localStore.read()[table];
        if (!filter)
            return structuredClone(rows);
        return structuredClone(rows.filter((row) => Object.entries(filter).every(([k, v]) => row[k] === v)));
    },
    async findOne(table, filter) {
        const rows = await this.findAll(table, filter);
        return rows[0] ?? null;
    },
    async insert(table, record) {
        if (supabaseClient) {
            const { data, error } = await supabaseClient.from(table).insert(record).select().single();
            if (error)
                throw new Error(`Supabase insert failed (${table}): ${error.message}`);
            return data;
        }
        localStore.write((store) => {
            store[table].push(record);
        });
        return structuredClone(record);
    },
    async update(table, id, patch) {
        if (supabaseClient) {
            const { data, error } = await supabaseClient
                .from(table)
                .update(patch)
                .eq('id', id)
                .select()
                .single();
            if (error)
                throw new Error(`Supabase update failed (${table}): ${error.message}`);
            return data;
        }
        let updated = null;
        localStore.write((store) => {
            const list = store[table];
            const idx = list.findIndex((item) => item.id === id);
            if (idx !== -1) {
                list[idx] = { ...list[idx], ...patch };
                updated = structuredClone(list[idx]);
            }
        });
        return updated;
    },
    async remove(table, id, userId) {
        if (supabaseClient) {
            let query = supabaseClient.from(table).delete().eq('id', id);
            if (userId)
                query = query.eq('user_id', userId);
            const { error } = await query;
            if (error)
                throw new Error(`Supabase delete failed (${table}): ${error.message}`);
            return true;
        }
        let removed = false;
        localStore.write((store) => {
            const list = store[table];
            const idx = list.findIndex((item) => item.id === id && (!userId || item.user_id === userId));
            if (idx !== -1) {
                list.splice(idx, 1);
                removed = true;
            }
        });
        return removed;
    },
};
