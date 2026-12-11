import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
const router = Router();
router.use(requireAuth);
const invoiceSchema = z.object({
    customer_name: z.string().trim().min(2, 'Customer name is required'),
    customer_email: z.string().optional().default(''),
    items: z
        .array(z.object({
        name: z.string().min(1),
        quantity: z.number().positive(),
        unit: z.string().default('pcs'),
        unit_price: z.number().min(0),
        total: z.number().min(0),
    }))
        .min(1, 'At least one item is required to generate an invoice'),
    tax: z.number().min(0).default(0),
    delivery_charge: z.number().min(0).default(0),
    discount: z.number().min(0).default(0),
});
router.get('/', async (req, res) => {
    const invoices = await db.findAll('invoices', { user_id: req.userId });
    invoices.sort((a, b) => b.created_at.localeCompare(a.created_at));
    res.json({ invoices });
});
router.post('/', async (req, res) => {
    const parsed = invoiceSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid invoice payload' });
        return;
    }
    const subtotal = Number(parsed.data.items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0).toFixed(2));
    const grand_total = Number(Math.max(0, subtotal + parsed.data.tax + parsed.data.delivery_charge - parsed.data.discount).toFixed(2));
    const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const created = await db.insert('invoices', {
        id: crypto.randomUUID(),
        user_id: req.userId,
        invoice_number: invoiceNumber,
        customer_name: parsed.data.customer_name,
        customer_email: parsed.data.customer_email,
        items: parsed.data.items,
        subtotal,
        tax: parsed.data.tax,
        delivery_charge: parsed.data.delivery_charge,
        discount: parsed.data.discount,
        grand_total,
        created_at: new Date().toISOString(),
    });
    res.status(201).json({ invoice: created });
});
router.delete('/:id', async (req, res) => {
    const removed = await db.remove('invoices', String(req.params.id), req.userId);
    if (!removed) {
        res.status(404).json({ error: 'Invoice not found.' });
        return;
    }
    res.json({ success: true });
});
export default router;
