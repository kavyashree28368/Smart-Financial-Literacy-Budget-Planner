import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
const router = Router();
router.use(requireAuth);
export const VALID_EXPENSE_CATEGORIES = [
    'Food',
    'Groceries',
    'Dining',
    'Transportation',
    'Education',
    'Shopping',
    'Online Shopping',
    'Entertainment',
    'Rent',
    'Utilities',
    'Internet/Mobile',
    'Healthcare',
    'Other',
];
export function autoCategorize(name, description = '') {
    const text = `${name} ${description}`.toLowerCase();
    if (/(milk|rice|dal|grocery|groceries|vegetable|fruit|supermarket|kirana|atta)/.test(text)) {
        return 'Groceries';
    }
    if (/(canteen|restaurant|cafe|pizza|biryani|lunch|dinner|breakfast|coffee|zomato|swiggy|dining)/.test(text)) {
        return 'Dining';
    }
    if (/(food|snack|bakery)/.test(text))
        return 'Food';
    if (/(metro|bus|uber|ola|auto|cab|petrol|fuel|train|ticket|commute)/.test(text)) {
        return 'Transportation';
    }
    if (/(book|tuition|course|exam|college|lab|udemy|coursera|stationery|notes)/.test(text)) {
        return 'Education';
    }
    if (/(amazon|flipkart|myntra|meesho|online|headphone|gadget)/.test(text)) {
        return 'Online Shopping';
    }
    if (/(clothes|shoes|mall|shopping)/.test(text))
        return 'Shopping';
    if (/(movie|netflix|spotify|game|concert|entertainment|ott)/.test(text)) {
        return 'Entertainment';
    }
    if (/(rent|hostel|pg|room|flat|deposit)/.test(text))
        return 'Rent';
    if (/(electricity|water|gas|bill|utility)/.test(text))
        return 'Utilities';
    if (/(wifi|broadband|jio|airtel|recharge|mobile|internet)/.test(text)) {
        return 'Internet/Mobile';
    }
    if (/(medicine|pharmacy|doctor|clinic|hospital|health)/.test(text)) {
        return 'Healthcare';
    }
    return 'Other';
}
const expenseSchema = z.object({
    name: z.string().trim().min(2, 'Expense name is required'),
    amount: z.number().positive('Amount must be greater than ₹0'),
    date: z.string().min(4, 'Date is required'),
    category: z.string().trim().optional(),
    payment_method: z.string().trim().min(1).default('UPI'),
    description: z.string().optional().default(''),
    source: z.enum(['manual', 'bank_sync', 'receipt_ocr']).optional().default('manual'),
});
router.get('/', async (req, res) => {
    const expenses = await db.findAll('expenses', { user_id: req.userId });
    expenses.sort((a, b) => b.date.localeCompare(a.date));
    res.json({ expenses });
});
router.post('/', async (req, res) => {
    const parsed = expenseSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid expense data' });
        return;
    }
    const category = parsed.data.category && parsed.data.category !== 'Auto'
        ? parsed.data.category
        : autoCategorize(parsed.data.name, parsed.data.description);
    const created = await db.insert('expenses', {
        id: crypto.randomUUID(),
        user_id: req.userId,
        name: parsed.data.name,
        amount: parsed.data.amount,
        date: parsed.data.date,
        category,
        payment_method: parsed.data.payment_method,
        description: parsed.data.description,
        source: parsed.data.source,
        created_at: new Date().toISOString(),
    });
    // Check if category budget exceeded and emit notification
    const limits = await db.findAll('budget_limits', { user_id: req.userId });
    const limit = limits.find((l) => l.category === category);
    if (limit) {
        const allExpenses = await db.findAll('expenses', { user_id: req.userId });
        const catTotal = allExpenses
            .filter((e) => e.category === category)
            .reduce((sum, e) => sum + e.amount, 0);
        if (catTotal > limit.monthly_limit) {
            await db.insert('notifications', {
                id: crypto.randomUUID(),
                user_id: req.userId,
                type: 'budget_exceeded',
                title: `${category} Budget Exceeded`,
                message: `Total ${category} spending is ₹${catTotal.toLocaleString('en-IN')}, exceeding your ₹${limit.monthly_limit.toLocaleString('en-IN')} limit.`,
                severity: 'warning',
                is_read: false,
                created_at: new Date().toISOString(),
            });
        }
    }
    res.status(201).json({ expense: created });
});
router.post('/bank-sync-preview', async (_req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const simulated = [
        {
            temp_id: 'sim-upi-1',
            name: 'UPI - Campus Coffee House',
            amount: 120,
            date: today,
            category: 'Dining',
            payment_method: 'UPI (Simulated Bank Feed)',
            description: 'Simulated bank/card sync transaction for demonstration',
            source: 'bank_sync',
        },
        {
            temp_id: 'sim-upi-2',
            name: 'Metro Smart Card Top-up',
            amount: 200,
            date: today,
            category: 'Transportation',
            payment_method: 'Debit Card (Simulated Bank Feed)',
            description: 'Simulated card transaction - not a live bank connection',
            source: 'bank_sync',
        },
        {
            temp_id: 'sim-upi-3',
            name: 'Local Pharmacy - First Aid',
            amount: 185,
            date: today,
            category: 'Healthcare',
            payment_method: 'UPI (Simulated Bank Feed)',
            description: 'Simulated bank/card sync transaction for demonstration',
            source: 'bank_sync',
        },
    ];
    res.json({
        simulated: true,
        notice: 'Simulated Bank/Card Sync: Live bank APIs are not connected. Review and import demo transactions below.',
        transactions: simulated,
    });
});
router.post('/ocr-receipt-parse', async (req, res) => {
    const schema = z.object({
        filename: z.string().optional().default('receipt.jpg'),
        rawText: z.string().optional().default(''),
    });
    const parsed = schema.safeParse(req.body);
    const text = parsed.success ? parsed.data.rawText : '';
    // Extract amount if user pasted or filename hints, otherwise return simulated OCR candidate requiring confirmation
    const amountMatch = text.match(/(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d{1,2})?)/i);
    const extractedAmount = amountMatch ? Number(amountMatch[1]) : 245;
    const extractedName = text.trim()
        ? text.split('\n')[0].slice(0, 48)
        : `Receipt Scan (${parsed.success ? parsed.data.filename : 'receipt.jpg'})`;
    res.json({
        simulated_ocr: true,
        requires_confirmation: true,
        notice: 'Simulated OCR extraction: Please verify and confirm all fields before saving.',
        extracted: {
            name: extractedName,
            amount: extractedAmount,
            date: new Date().toISOString().slice(0, 10),
            category: autoCategorize(extractedName, text),
            payment_method: 'UPI',
            description: 'Extracted from uploaded receipt image (user-confirmed)',
            source: 'receipt_ocr',
        },
    });
});
router.patch('/:id', async (req, res) => {
    const parsed = expenseSchema.partial().safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid update' });
        return;
    }
    const existing = await db.findOne('expenses', { id: String(req.params.id), user_id: req.userId });
    if (!existing) {
        res.status(404).json({ error: 'Expense not found.' });
        return;
    }
    const updated = await db.update('expenses', existing.id, parsed.data);
    res.json({ expense: updated });
});
router.delete('/:id', async (req, res) => {
    const removed = await db.remove('expenses', String(req.params.id), req.userId);
    if (!removed) {
        res.status(404).json({ error: 'Expense not found.' });
        return;
    }
    res.json({ success: true });
});
export default router;
