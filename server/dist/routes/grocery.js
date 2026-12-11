import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
const router = Router();
router.use(requireAuth);
const groceryItemSchema = z.object({
    name: z.string().trim().min(2, 'Product name is required'),
    quantity: z.number().positive('Quantity must be greater than 0'),
    unit: z.string().trim().min(1).default('pcs'),
    unit_price: z.number().min(0, 'Price cannot be negative'),
    category: z.string().trim().default('Staples'),
    purchased: z.boolean().optional().default(false),
    plan_period: z.enum(['daily', 'weekly', 'monthly']).optional().default('weekly'),
});
const generateSchema = z.object({
    period: z.enum(['daily', 'weekly', 'monthly']),
    family_members: z.number().int().min(1).max(20),
    available_budget: z.number().positive(),
    preference: z.enum(['balanced', 'vegetarian', 'student_budget', 'high_protein']).default('balanced'),
});
const SHOP_PRICE_COMPARISON = [
    { item: 'Basmati Rice (5 kg)', localKirana: 330, dmart: 315, onlineMart: 345 },
    { item: 'Toor Dal (1 kg)', localKirana: 165, dmart: 155, onlineMart: 175 },
    { item: 'Fresh Milk (1 L)', localKirana: 64, dmart: 62, onlineMart: 66 },
    { item: 'Whole Wheat Atta (5 kg)', localKirana: 235, dmart: 220, onlineMart: 245 },
    { item: 'Cooking Oil (1 L)', localKirana: 145, dmart: 138, onlineMart: 152 },
];
router.get('/', async (req, res) => {
    const items = await db.findAll('grocery_items', { user_id: req.userId });
    const budget = Number(req.query.budget) || 1500;
    const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);
    const tax = Number((subtotal * 0.05).toFixed(2));
    const delivery_charge = subtotal > 0 && subtotal < 500 ? 30 : 0;
    const discount = subtotal >= 1000 ? 50 : 0;
    const grand_total = Number((subtotal + tax + delivery_charge - discount).toFixed(2));
    const remaining_budget = Number((budget - grand_total).toFixed(2));
    const alternatives = remaining_budget < 0
        ? [
            { suggestion: 'Switch Basmati Rice (5 kg) to Regular Sona Masoori (5 kg)', estimated_saving: 95 },
            { suggestion: 'Buy Toor Dal in loose 1 kg pack at local kirana instead of branded pouch', estimated_saving: 30 },
            { suggestion: 'Shop at wholesale/DMart for staples to save ~7% on bill', estimated_saving: Math.round(subtotal * 0.07) },
        ]
        : [];
    res.json({
        items,
        summary: {
            budget,
            subtotal: Number(subtotal.toFixed(2)),
            tax,
            delivery_charge,
            discount,
            grand_total,
            remaining_budget,
            budget_exceeded: remaining_budget < 0,
        },
        alternatives,
        price_comparison: SHOP_PRICE_COMPARISON,
    });
});
router.post('/', async (req, res) => {
    const parsed = groceryItemSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid grocery item' });
        return;
    }
    const created = await db.insert('grocery_items', {
        id: crypto.randomUUID(),
        user_id: req.userId,
        ...parsed.data,
        is_demo_price: true,
        created_at: new Date().toISOString(),
    });
    res.status(201).json({ item: created });
});
router.post('/generate', async (req, res) => {
    const parsed = generateSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid generator input' });
        return;
    }
    const { period, family_members, preference } = parsed.data;
    const multiplier = period === 'daily' ? 0.25 : period === 'weekly' ? 1 : 4;
    const scale = Math.max(1, Math.round(family_members * multiplier * 0.6));
    const baseTemplates = [
        { name: 'Rice / Grains (1 kg)', unit: 'kg', unit_price: 68, category: 'Staples', qty: scale },
        { name: 'Toor / Moong Dal (500 g)', unit: 'pack', unit_price: 82, category: 'Staples', qty: scale },
        { name: 'Fresh Milk (1 L)', unit: 'L', unit_price: 64, category: 'Dairy', qty: period === 'daily' ? 1 : 2 * family_members },
        { name: 'Seasonal Vegetables Mix (1 kg)', unit: 'kg', unit_price: 65, category: 'Produce', qty: scale },
        { name: 'Fresh Fruits (Bananas / Apples)', unit: 'kg', unit_price: 80, category: 'Produce', qty: Math.max(1, Math.floor(scale / 2)) },
    ];
    if (preference === 'high_protein') {
        baseTemplates.push({ name: 'Paneer / Eggs Protein Pack', unit: 'pack', unit_price: 95, category: 'Protein', qty: scale });
    }
    else if (preference === 'student_budget') {
        baseTemplates.push({ name: 'Oats & Poha Breakfast Pack', unit: 'pack', unit_price: 55, category: 'Breakfast', qty: 1 });
    }
    // Replace existing items for a clean generated list
    const existing = await db.findAll('grocery_items', { user_id: req.userId });
    for (const e of existing) {
        await db.remove('grocery_items', e.id, req.userId);
    }
    const createdItems = [];
    for (const tpl of baseTemplates) {
        const item = await db.insert('grocery_items', {
            id: crypto.randomUUID(),
            user_id: req.userId,
            name: tpl.name,
            quantity: tpl.qty,
            unit: tpl.unit,
            unit_price: tpl.unit_price,
            category: tpl.category,
            purchased: false,
            plan_period: period,
            is_demo_price: true,
            created_at: new Date().toISOString(),
        });
        createdItems.push(item);
    }
    res.status(201).json({ items: createdItems });
});
router.patch('/:id', async (req, res) => {
    const parsed = groceryItemSchema.partial().safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid update' });
        return;
    }
    const existing = await db.findOne('grocery_items', { id: String(req.params.id), user_id: req.userId });
    if (!existing) {
        res.status(404).json({ error: 'Grocery item not found.' });
        return;
    }
    const updated = await db.update('grocery_items', existing.id, parsed.data);
    res.json({ item: updated });
});
router.delete('/:id', async (req, res) => {
    const removed = await db.remove('grocery_items', String(req.params.id), req.userId);
    if (!removed) {
        res.status(404).json({ error: 'Grocery item not found.' });
        return;
    }
    res.json({ success: true });
});
export default router;
