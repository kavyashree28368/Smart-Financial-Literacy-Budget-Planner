import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const groceryItemSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required'),
  quantity: z.number().positive('Quantity must be greater than 0'),
  unit: z.string().trim().min(1).default('pcs'),
  unit_price: z.number().min(0, 'Price cannot be negative'),
  category: z.string().trim().default('Other'),
  purchased: z.boolean().optional().default(false),
  plan_period: z.enum(['daily', 'weekly', 'monthly']).optional().default('weekly'),
});

const generateSchema = z.object({
  period: z.enum(['daily', 'weekly', 'monthly']),
  family_members: z.number().int().min(1).max(20),
  available_budget: z.number().min(0),
  preference: z.enum([
    'balanced',
    'vegetarian',
    'student_budget',
    'high_protein',
  ]),
  items: z.array(groceryItemSchema).optional().default([]),
});

// Get only the logged-in user's grocery items.
router.get('/', async (req: AuthRequest, res) => {
  try {
    const items = await db.findAll('grocery_items', {
      user_id: req.userId!,
    });

    const budget = Math.max(0, Number(req.query.budget) || 0);

    const subtotal = items.reduce(
      (sum, item) => sum + item.quantity * item.unit_price,
      0
    );

    const tax = 0;
    const delivery_charge = 0;
    const discount = 0;

    const grand_total = Number(subtotal.toFixed(2));
    const remaining_budget = Number((budget - grand_total).toFixed(2));
    const budget_exceeded = budget > 0 && remaining_budget < 0;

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
        budget_exceeded,
      },
      alternatives: [],
      price_comparison: [],
    });
  } catch (error) {
    console.error('Get grocery items error:', error);
    res.status(500).json({ error: 'Unable to load grocery items.' });
  }
});

// Add a grocery item.
router.post('/', async (req: AuthRequest, res) => {
  try {
    const parsed = groceryItemSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.errors[0]?.message || 'Invalid grocery item',
      });
      return;
    }

    const created = await db.insert('grocery_items', {
      id: crypto.randomUUID(),
      user_id: req.userId!,
      ...parsed.data,
      expense_id: null,
      is_demo_price: false,
      created_at: new Date().toISOString(),
    });

    res.status(201).json({ item: created });
  } catch (error) {
    console.error('Add grocery item error:', error);
    res.status(500).json({ error: 'Unable to add grocery item.' });
  }
});

// Generate a list only from items explicitly supplied by the user.
router.post('/generate', async (req: AuthRequest, res) => {
  try {
    const parsed = generateSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.errors[0]?.message || 'Invalid generator input',
      });
      return;
    }

    const { period, items } = parsed.data;

    if (items.length === 0) {
      const existingItems = await db.findAll('grocery_items', {
        user_id: req.userId!,
      });

      res.json({
        message:
          'Your grocery list is ready for your items. Add products and their prices to build your list.',
        items: existingItems,
      });
      return;
    }

    const createdItems = [];

    for (const itemData of items) {
      const created = await db.insert('grocery_items', {
        id: crypto.randomUUID(),
        user_id: req.userId!,
        ...itemData,
        expense_id: null,
        plan_period: period,
        is_demo_price: false,
        created_at: new Date().toISOString(),
      });

      createdItems.push(created);
    }

    res.status(201).json({
      message: 'Your grocery items have been added.',
      items: createdItems,
    });
  } catch (error) {
    console.error('Generate grocery list error:', error);
    res.status(500).json({ error: 'Unable to generate grocery list.' });
  }
});

// Update a grocery item and synchronize its purchase with Expenses.
router.patch('/:id', async (req: AuthRequest, res) => {
  try {
    const parsed = groceryItemSchema.partial().safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.errors[0]?.message || 'Invalid update',
      });
      return;
    }

    const existing = await db.findOne('grocery_items', {
      id: String(req.params.id),
      user_id: req.userId!,
    });

    if (!existing) {
      res.status(404).json({ error: 'Grocery item not found.' });
      return;
    }

    const changes = parsed.data;
    const isBeingPurchased = changes.purchased === true;
    const isBeingUnpurchased = changes.purchased === false;

    // Mark as purchased: create one linked expense.
    if (isBeingPurchased && !existing.expense_id) {
      const amount = Number(
        (existing.quantity * existing.unit_price).toFixed(2)
      );

      if (amount <= 0) {
        res.status(400).json({
          error: 'Please add a price greater than zero before purchasing.',
        });
        return;
      }

      const expenseId = crypto.randomUUID();

      const expense = await db.insert('expenses', {
        id: expenseId,
        user_id: req.userId!,
        name: existing.name,
        amount,
        date: new Date().toISOString().slice(0, 10),
        category: 'Groceries',
        payment_method: 'UPI',
        description: `Grocery Planner purchase: ${existing.name}`,
        source: 'manual',
        created_at: new Date().toISOString(),
      });

      try {
        const updated = await db.update('grocery_items', existing.id, {
          ...changes,
          purchased: true,
          expense_id: expense.id,
        });

        if (!updated) {
          await db.remove('expenses', expense.id, req.userId!);
          res.status(500).json({
            error: 'Could not update grocery item.',
          });
          return;
        }

        res.json({ item: updated });
        return;
      } catch (error) {
        await db.remove('expenses', expense.id, req.userId!);
        throw error;
      }
    }

    // Unmark as purchased: remove the linked expense.
    if (isBeingUnpurchased) {
      if (existing.expense_id) {
        await db.remove('expenses', existing.expense_id, req.userId!);
      }

      const updated = await db.update('grocery_items', existing.id, {
        ...changes,
        purchased: false,
        expense_id: null,
      });

      res.json({ item: updated });
      return;
    }

    // Update other fields without creating another expense.
    const updated = await db.update(
      'grocery_items',
      existing.id,
      changes
    );

    res.json({ item: updated });
  } catch (error) {
    console.error('Update grocery item error:', error);
    res.status(500).json({
      error: 'Unable to update grocery item.',
    });
  }
});

// Delete a grocery item and its linked expense, if present.
router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const existing = await db.findOne('grocery_items', {
      id: String(req.params.id),
      user_id: req.userId!,
    });

    if (!existing) {
      res.status(404).json({ error: 'Grocery item not found.' });
      return;
    }

    if (existing.expense_id) {
      await db.remove('expenses', existing.expense_id, req.userId!);
    }

    const removed = await db.remove(
      'grocery_items',
      String(req.params.id),
      req.userId!
    );

    if (!removed) {
      res.status(404).json({ error: 'Grocery item not found.' });
      return;
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Delete grocery item error:', error);
    res.status(500).json({
      error: 'Unable to delete grocery item.',
    });
  }
});

export default router;