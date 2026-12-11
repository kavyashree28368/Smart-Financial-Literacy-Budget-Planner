import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { seedUserWorkspace } from '../seed.js';
const router = Router();
const registerSchema = z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    profile_type: z.enum(['student', 'common']).optional().default('student'),
    monthly_income: z.number().min(0).optional(),
    spending_limit: z.number().min(0).optional(),
    savings_target: z.number().min(0).optional(),
    current_savings: z.number().min(0).optional(),
});
const loginSchema = z.object({
    email: z.string().trim().email('Please enter a valid email address'),
    password: z.string().min(1, 'Password is required'),
});
const profilePatchSchema = z.object({
    name: z.string().trim().min(2).optional(),
    profile_type: z.enum(['student', 'common']).optional(),
    monthly_income: z.number().min(0).optional(),
    spending_limit: z.number().min(0).optional(),
    savings_target: z.number().min(0).optional(),
    current_savings: z.number().min(0).optional(),
    dark_mode: z.boolean().optional(),
    notifications_enabled: z.boolean().optional(),
    onboarding_completed: z.boolean().optional(),
});
function sanitizeUser(user) {
    const { password_hash: _, ...safe } = user;
    return safe;
}
router.post('/register', async (req, res) => {
    try {
        const parsed = registerSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid registration data' });
            return;
        }
        const email = parsed.data.email.toLowerCase();
        const existing = await db.findOne('users', { email });
        if (existing) {
            res.status(409).json({ error: 'An account with this email already exists.' });
            return;
        }
        const now = new Date().toISOString();
        const isStudent = parsed.data.profile_type === 'student';
        const userId = crypto.randomUUID();
        const passwordHash = await bcrypt.hash(parsed.data.password, 10);
        const newUser = {
            id: userId,
            email,
            password_hash: passwordHash,
            name: parsed.data.name,
            profile_type: parsed.data.profile_type,
            monthly_income: parsed.data.monthly_income ?? (isStudent ? 8000 : 35000),
            spending_limit: parsed.data.spending_limit ?? (isStudent ? 6500 : 25000),
            savings_target: parsed.data.savings_target ?? (isStudent ? 45000 : 100000),
            current_savings: parsed.data.current_savings ?? (isStudent ? 12000 : 25000),
            currency: 'INR',
            dark_mode: false,
            notifications_enabled: true,
            onboarding_completed: false,
            created_at: now,
            updated_at: now,
        };
        await db.insert('users', newUser);
        await seedUserWorkspace(userId, parsed.data.profile_type);
        const token = signToken(userId);
        res.status(201).json({ token, user: sanitizeUser(newUser) });
    }
    catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Registration failed' });
    }
});
router.post('/login', async (req, res) => {
    try {
        const parsed = loginSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid login credentials' });
            return;
        }
        const email = parsed.data.email.toLowerCase();
        const user = await db.findOne('users', { email });
        if (!user) {
            res.status(401).json({ error: 'Invalid email or password.' });
            return;
        }
        const valid = await bcrypt.compare(parsed.data.password, user.password_hash);
        if (!valid) {
            res.status(401).json({ error: 'Invalid email or password.' });
            return;
        }
        const token = signToken(user.id);
        res.json({ token, user: sanitizeUser(user) });
    }
    catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Login failed' });
    }
});
router.post('/demo-login', async (_req, res) => {
    try {
        const user = await db.findOne('users', { email: 'student@smartbudget.in' });
        if (!user) {
            res.status(404).json({ error: 'Demo student account not initialized.' });
            return;
        }
        const token = signToken(user.id);
        res.json({ token, user: sanitizeUser(user) });
    }
    catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Demo login failed' });
    }
});
router.get('/me', requireAuth, async (req, res) => {
    const user = await db.findOne('users', { id: req.userId });
    if (!user) {
        res.status(404).json({ error: 'User not found.' });
        return;
    }
    res.json({ user: sanitizeUser(user) });
});
router.patch('/profile', requireAuth, async (req, res) => {
    try {
        const parsed = profilePatchSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid profile update' });
            return;
        }
        const updated = await db.update('users', req.userId, {
            ...parsed.data,
            updated_at: new Date().toISOString(),
        });
        if (!updated) {
            res.status(404).json({ error: 'User not found.' });
            return;
        }
        res.json({ user: sanitizeUser(updated) });
    }
    catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Profile update failed' });
    }
});
export default router;
