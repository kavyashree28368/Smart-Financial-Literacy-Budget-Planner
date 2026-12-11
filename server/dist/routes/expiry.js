import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
const router = Router();
router.use(requireAuth);
export function classifyExpiry(product) {
    // Never mark products as safe when expiry information is missing or unconfirmed
    if (!product.expiry_date || !product.ocr_confirmed) {
        return {
            status: 'UNKNOWN',
            days_remaining: null,
            warning_message: !product.expiry_date
                ? 'Missing expiry date. Inspect physical packaging before consuming.'
                : 'OCR expiry date is unconfirmed. Please verify and confirm the date.',
        };
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(`${product.expiry_date}T00:00:00`);
    if (Number.isNaN(exp.getTime())) {
        return {
            status: 'UNKNOWN',
            days_remaining: null,
            warning_message: 'Invalid expiry date format. Please verify packaging.',
        };
    }
    const diffDays = Math.round((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
        return {
            status: 'EXPIRED',
            days_remaining: diffDays,
            warning_message: 'Warning! This product has expired. Do not consume it.',
        };
    }
    if (diffDays <= 5) {
        return {
            status: 'EXPIRING SOON',
            days_remaining: diffDays,
            warning_message: diffDays === 0
                ? 'Expires today! Use immediately or discard.'
                : `Expiring in ${diffDays} day${diffDays === 1 ? '' : 's'}. Prioritize consumption.`,
        };
    }
    return {
        status: 'SAFE',
        days_remaining: diffDays,
        warning_message: `Safe for ${diffDays} more days.`,
    };
}
const expirySchema = z.object({
    name: z.string().trim().min(2, 'Product name is required'),
    category: z.string().trim().default('Food & Dairy'),
    manufacturing_date: z.string().nullable().optional().default(null),
    expiry_date: z.string().nullable().optional().default(null),
    batch_number: z.string().optional().default(''),
    ocr_confirmed: z.boolean().default(true),
    image_data: z.string().nullable().optional().default(null),
    notes: z.string().optional().default(''),
});
router.get('/', async (req, res) => {
    const products = await db.findAll('expiry_products', { user_id: req.userId });
    const enriched = products.map((p) => ({
        ...p,
        ...classifyExpiry(p),
    }));
    const summary = {
        total: enriched.length,
        expired: enriched.filter((p) => p.status === 'EXPIRED').length,
        expiring_soon: enriched.filter((p) => p.status === 'EXPIRING SOON').length,
        safe: enriched.filter((p) => p.status === 'SAFE').length,
        unknown: enriched.filter((p) => p.status === 'UNKNOWN').length,
    };
    res.json({ products: enriched, summary });
});
router.post('/', async (req, res) => {
    const parsed = expirySchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid product data' });
        return;
    }
    const created = await db.insert('expiry_products', {
        id: crypto.randomUUID(),
        user_id: req.userId,
        ...parsed.data,
        created_at: new Date().toISOString(),
    });
    const classified = { ...created, ...classifyExpiry(created) };
    if (classified.status === 'EXPIRED' || classified.status === 'EXPIRING SOON') {
        await db.insert('notifications', {
            id: crypto.randomUUID(),
            user_id: req.userId,
            type: classified.status === 'EXPIRED' ? 'product_expired' : 'product_expiring',
            title: classified.status === 'EXPIRED'
                ? `Expired: ${created.name}`
                : `Expiring Soon: ${created.name}`,
            message: classified.warning_message,
            severity: classified.status === 'EXPIRED' ? 'danger' : 'warning',
            is_read: false,
            created_at: new Date().toISOString(),
        });
    }
    res.status(201).json({ product: classified });
});
router.post('/ocr-scan', async (req, res) => {
    const schema = z.object({
        filename: z.string().optional().default('label.jpg'),
        labelText: z.string().optional().default(''),
    });
    const parsed = schema.safeParse(req.body);
    const text = parsed.success ? parsed.data.labelText : '';
    const expMatch = text.match(/(\d{4}-\d{2}-\d{2})/);
    const batchMatch = text.match(/batch[:\s#-]*([A-Z0-9-]+)/i);
    const future = new Date();
    future.setDate(future.getDate() + 14);
    res.json({
        simulated_ocr: true,
        requires_confirmation: true,
        notice: 'Simulated Label OCR: Please verify the extracted dates and batch number before saving.',
        extracted: {
            name: text.trim() ? text.split('\n')[0].slice(0, 40) : 'Scanned Packaged Item',
            manufacturing_date: new Date().toISOString().slice(0, 10),
            expiry_date: expMatch ? expMatch[1] : future.toISOString().slice(0, 10),
            batch_number: batchMatch ? batchMatch[1] : 'BN-2026-88',
            ocr_confirmed: false,
        },
    });
});
router.patch('/:id', async (req, res) => {
    const parsed = expirySchema.partial().safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid product update' });
        return;
    }
    const existing = await db.findOne('expiry_products', { id: String(req.params.id), user_id: req.userId });
    if (!existing) {
        res.status(404).json({ error: 'Product not found.' });
        return;
    }
    const updated = await db.update('expiry_products', existing.id, parsed.data);
    res.json({ product: { ...updated, ...classifyExpiry(updated) } });
});
router.delete('/:id', async (req, res) => {
    const removed = await db.remove('expiry_products', String(req.params.id), req.userId);
    if (!removed) {
        res.status(404).json({ error: 'Product not found.' });
        return;
    }
    res.json({ success: true });
});
export default router;
