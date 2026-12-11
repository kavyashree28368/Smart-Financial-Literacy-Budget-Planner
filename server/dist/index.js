import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { db } from './db/index.js';
import { ensureDemoStudentAccount } from './seed.js';
import authRoutes from './routes/auth.js';
import goalsRoutes from './routes/goals.js';
import expensesRoutes from './routes/expenses.js';
import budgetsRoutes from './routes/budgets.js';
import groceryRoutes from './routes/grocery.js';
import expiryRoutes from './routes/expiry.js';
import invoicesRoutes from './routes/invoices.js';
import notificationsRoutes from './routes/notifications.js';
import wellbeingRoutes from './routes/wellbeing.js';
import literacyRoutes from './routes/literacy.js';
import analyticsRoutes from './routes/analytics.js';
const app = express();
const PORT = Number(process.env.PORT) || 5000;
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({
    origin: process.env.CLIENT_URL || true,
    credentials: true,
}));
app.use(express.json({ limit: '5mb' }));
app.get('/api/health', (_req, res) => {
    res.json({
        status: 'ok',
        app: 'Smart Financial Literacy and Budget Planner',
        database_mode: db.mode,
        timestamp: new Date().toISOString(),
    });
});
app.use('/api/auth', authRoutes);
app.use('/api/goals', goalsRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/budgets', budgetsRoutes);
app.use('/api/grocery', groceryRoutes);
app.use('/api/expiry', expiryRoutes);
app.use('/api/invoices', invoicesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/wellbeing', wellbeingRoutes);
app.use('/api/literacy', literacyRoutes);
app.use('/api/analytics', analyticsRoutes);
async function start() {
    await ensureDemoStudentAccount();
    app.listen(PORT, () => {
        console.log(`[server] Smart Budget API running on http://localhost:${PORT} (db: ${db.mode})`);
    });
}
start().catch((err) => {
    console.error('[server] Failed to start:', err);
    process.exit(1);
});
