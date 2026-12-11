import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const EMPTY_DB = {
    users: [],
    goals: [],
    expenses: [],
    budget_limits: [],
    grocery_items: [],
    expiry_products: [],
    invoices: [],
    notifications: [],
    subscriptions: [],
    bills: [],
    learning_progress: [],
};
class LocalFileStore {
    data;
    constructor() {
        if (!fs.existsSync(DATA_DIR)) {
            fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        if (!fs.existsSync(DB_FILE)) {
            this.data = structuredClone(EMPTY_DB);
            this.persist();
        }
        else {
            try {
                const raw = fs.readFileSync(DB_FILE, 'utf-8');
                const parsed = JSON.parse(raw);
                this.data = {
                    ...structuredClone(EMPTY_DB),
                    ...parsed,
                };
            }
            catch {
                this.data = structuredClone(EMPTY_DB);
                this.persist();
            }
        }
    }
    persist() {
        const tmpFile = `${DB_FILE}.tmp`;
        fs.writeFileSync(tmpFile, JSON.stringify(this.data, null, 2), 'utf-8');
        fs.renameSync(tmpFile, DB_FILE);
    }
    read() {
        return this.data;
    }
    write(updater) {
        updater(this.data);
        this.persist();
    }
}
export const localStore = new LocalFileStore();
