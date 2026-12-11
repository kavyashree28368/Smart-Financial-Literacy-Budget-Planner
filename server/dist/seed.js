import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { db } from './db/index.js';
function isoDateOffset(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return d.toISOString().slice(0, 10);
}
export async function seedUserWorkspace(userId, profileType = 'student') {
    const now = new Date().toISOString();
    // Goals: Emergency Fund, Laptop Savings, Higher Education
    const existingGoals = await db.findAll('goals', { user_id: userId });
    if (existingGoals.length === 0) {
        const goals = [
            {
                id: crypto.randomUUID(),
                user_id: userId,
                title: 'Laptop Savings',
                category: 'Laptop Savings',
                target_amount: 45000,
                saved_amount: profileType === 'student' ? 12000 : 18000,
                deadline: isoDateOffset(180),
                icon: 'laptop',
                created_at: now,
            },
            {
                id: crypto.randomUUID(),
                user_id: userId,
                title: 'Emergency Fund',
                category: 'Emergency Fund',
                target_amount: profileType === 'student' ? 15000 : 60000,
                saved_amount: profileType === 'student' ? 4500 : 20000,
                deadline: isoDateOffset(240),
                icon: 'shield',
                created_at: now,
            },
            {
                id: crypto.randomUUID(),
                user_id: userId,
                title: 'Higher Education',
                category: 'Higher Education',
                target_amount: profileType === 'student' ? 80000 : 120000,
                saved_amount: profileType === 'student' ? 10000 : 25000,
                deadline: isoDateOffset(365),
                icon: 'graduation-cap',
                created_at: now,
            },
        ];
        for (const g of goals)
            await db.insert('goals', g);
    }
    // Budget limits (Fixed + Variable)
    const existingLimits = await db.findAll('budget_limits', { user_id: userId });
    if (existingLimits.length === 0) {
        const limits = [
            { category: 'Rent', expense_type: 'fixed', monthly_limit: 2000 },
            { category: 'Utilities', expense_type: 'fixed', monthly_limit: 500 },
            { category: 'Education', expense_type: 'fixed', monthly_limit: 1000 },
            { category: 'Internet/Mobile', expense_type: 'fixed', monthly_limit: 400 },
            { category: 'Groceries', expense_type: 'variable', monthly_limit: 1500 },
            { category: 'Dining', expense_type: 'variable', monthly_limit: 600 },
            { category: 'Transportation', expense_type: 'variable', monthly_limit: 700 },
            { category: 'Entertainment', expense_type: 'variable', monthly_limit: 500 },
            { category: 'Online Shopping', expense_type: 'variable', monthly_limit: 800 },
        ];
        for (const l of limits) {
            await db.insert('budget_limits', {
                id: crypto.randomUUID(),
                user_id: userId,
                ...l,
            });
        }
    }
    // Consistent Student Financial Data (Total = ₹6,500)
    const existingExpenses = await db.findAll('expenses', { user_id: userId });
    if (existingExpenses.length === 0) {
        const expenses = [
            {
                name: 'Hostel / PG Monthly Rent',
                amount: 2000,
                date: isoDateOffset(-14),
                category: 'Rent',
                payment_method: 'UPI',
                description: 'Monthly shared accommodation rent',
                source: 'manual',
            },
            {
                name: 'Monthly Grocery & Staples',
                amount: 1200,
                date: isoDateOffset(-10),
                category: 'Groceries',
                payment_method: 'UPI',
                description: 'Rice, dal, milk, vegetables, and essentials',
                source: 'manual',
            },
            {
                name: 'Metro & Bus Pass',
                amount: 600,
                date: isoDateOffset(-8),
                category: 'Transportation',
                payment_method: 'Debit Card',
                description: 'Student monthly commute pass',
                source: 'bank_sync',
            },
            {
                name: 'Course Books & Lab Notes',
                amount: 800,
                date: isoDateOffset(-6),
                category: 'Education',
                payment_method: 'UPI',
                description: 'Semester reference materials',
                source: 'manual',
            },
            {
                name: 'Online Shopping - Headphones & Cable',
                amount: 1000,
                date: isoDateOffset(-4),
                category: 'Online Shopping',
                payment_method: 'UPI',
                description: 'E-commerce purchase (exceeded ₹800 budget)',
                source: 'bank_sync',
            },
            {
                name: 'Canteen & Weekend Dining',
                amount: 500,
                date: isoDateOffset(-2),
                category: 'Dining',
                payment_method: 'Cash',
                description: 'Meals with college friends',
                source: 'manual',
            },
            {
                name: 'Laundry & Stationery',
                amount: 400,
                date: isoDateOffset(-1),
                category: 'Other',
                payment_method: 'Cash',
                description: 'Miscellaneous campus expenses',
                source: 'manual',
            },
        ];
        for (const e of expenses) {
            await db.insert('expenses', {
                id: crypto.randomUUID(),
                user_id: userId,
                ...e,
                created_at: now,
            });
        }
    }
    // Sample Grocery Items (Demo prices in ₹)
    const existingGrocery = await db.findAll('grocery_items', { user_id: userId });
    if (existingGrocery.length === 0) {
        const groceries = [
            { name: 'Basmati Rice (5 kg)', quantity: 1, unit: 'pack', unit_price: 340, category: 'Staples', purchased: true },
            { name: 'Toor Dal (1 kg)', quantity: 1, unit: 'kg', unit_price: 165, category: 'Staples', purchased: true },
            { name: 'Fresh Milk (1 L)', quantity: 4, unit: 'L', unit_price: 64, category: 'Dairy', purchased: false },
            { name: 'Whole Wheat Atta (5 kg)', quantity: 1, unit: 'pack', unit_price: 235, category: 'Staples', purchased: false },
            { name: 'Cooking Oil (1 L)', quantity: 1, unit: 'L', unit_price: 145, category: 'Staples', purchased: false },
            { name: 'Seasonal Vegetables Mix', quantity: 2, unit: 'kg', unit_price: 75, category: 'Produce', purchased: false },
        ];
        for (const g of groceries) {
            await db.insert('grocery_items', {
                id: crypto.randomUUID(),
                user_id: userId,
                ...g,
                plan_period: 'weekly',
                is_demo_price: true,
                created_at: now,
            });
        }
    }
    // Sample Expiry Products (EXPIRED, EXPIRING SOON, SAFE, UNKNOWN)
    const existingExpiry = await db.findAll('expiry_products', { user_id: userId });
    if (existingExpiry.length === 0) {
        const products = [
            {
                name: 'Amul Taaza Toned Milk',
                category: 'Dairy',
                manufacturing_date: isoDateOffset(-12),
                expiry_date: isoDateOffset(-2),
                batch_number: 'AM2611A',
                ocr_confirmed: true,
                notes: 'Opened carton in hostel fridge',
            },
            {
                name: 'Whole Wheat Bread',
                category: 'Bakery',
                manufacturing_date: isoDateOffset(-3),
                expiry_date: isoDateOffset(2),
                batch_number: 'BR902',
                ocr_confirmed: true,
                notes: 'Best before 5 days from mfg',
            },
            {
                name: 'Tata Sampann Toor Dal',
                category: 'Staples',
                manufacturing_date: isoDateOffset(-30),
                expiry_date: isoDateOffset(145),
                batch_number: 'TS4418',
                ocr_confirmed: true,
                notes: 'Sealed 1kg pack',
            },
            {
                name: 'Local Spice Mix Packet',
                category: 'Condiments',
                manufacturing_date: null,
                expiry_date: null,
                batch_number: '',
                ocr_confirmed: false,
                notes: 'Label smudged - expiry date not verified yet',
            },
        ];
        for (const p of products) {
            await db.insert('expiry_products', {
                id: crypto.randomUUID(),
                user_id: userId,
                ...p,
                image_data: null,
                created_at: now,
            });
        }
    }
    // Sample Invoice
    const existingInvoices = await db.findAll('invoices', { user_id: userId });
    if (existingInvoices.length === 0) {
        await db.insert('invoices', {
            id: crypto.randomUUID(),
            user_id: userId,
            invoice_number: 'INV-2026-1001',
            customer_name: 'Student User',
            customer_email: 'student@smartbudget.in',
            items: [
                { name: 'Basmati Rice (5 kg)', quantity: 1, unit: 'pack', unit_price: 340, total: 340 },
                { name: 'Toor Dal (1 kg)', quantity: 1, unit: 'kg', unit_price: 165, total: 165 },
                { name: 'Fresh Milk (1 L)', quantity: 4, unit: 'L', unit_price: 64, total: 256 },
            ],
            subtotal: 761,
            tax: 38.05,
            delivery_charge: 25,
            discount: 40,
            grand_total: 784.05,
            created_at: now,
        });
    }
    // Sample Subscriptions & Bills
    const existingSubs = await db.findAll('subscriptions', { user_id: userId });
    if (existingSubs.length === 0) {
        await db.insert('subscriptions', {
            id: crypto.randomUUID(),
            user_id: userId,
            name: 'Student Music Plan',
            amount: 59,
            billing_cycle: 'monthly',
            next_renewal_date: isoDateOffset(5),
            category: 'Entertainment',
            is_active: true,
        });
        await db.insert('subscriptions', {
            id: crypto.randomUUID(),
            user_id: userId,
            name: 'Cloud Storage 100GB',
            amount: 130,
            billing_cycle: 'monthly',
            next_renewal_date: isoDateOffset(12),
            category: 'Utilities',
            is_active: true,
        });
    }
    const existingBills = await db.findAll('bills', { user_id: userId });
    if (existingBills.length === 0) {
        await db.insert('bills', {
            id: crypto.randomUUID(),
            user_id: userId,
            name: 'Mobile Prepaid Recharge',
            amount: 299,
            due_date: isoDateOffset(4),
            category: 'Internet/Mobile',
            is_paid: false,
        });
        await db.insert('bills', {
            id: crypto.randomUUID(),
            user_id: userId,
            name: 'Hostel Electricity Share',
            amount: 350,
            due_date: isoDateOffset(9),
            category: 'Utilities',
            is_paid: false,
        });
    }
    // Notifications
    const existingNotifs = await db.findAll('notifications', { user_id: userId });
    if (existingNotifs.length === 0) {
        const notifs = [
            {
                type: 'budget_exceeded',
                title: 'Online Shopping Budget Exceeded',
                message: 'You spent ₹1,000 on Online Shopping against your ₹800 monthly limit (+₹200 over).',
                severity: 'warning',
            },
            {
                type: 'product_expired',
                title: 'Expired Product Alert',
                message: 'Amul Taaza Toned Milk has expired. Do not consume it and discard safely.',
                severity: 'danger',
            },
            {
                type: 'product_expiring',
                title: 'Product Expiring Soon',
                message: 'Whole Wheat Bread expires in 2 days. Plan to use it soon.',
                severity: 'warning',
            },
            {
                type: 'bill_due',
                title: 'Upcoming Bill Payment',
                message: 'Mobile Prepaid Recharge (₹299) is due in 4 days.',
                severity: 'info',
            },
            {
                type: 'savings_milestone',
                title: 'Laptop Savings Milestone',
                message: 'You have saved ₹12,000 (26.7%) towards your ₹45,000 Laptop goal!',
                severity: 'success',
            },
        ];
        for (const n of notifs) {
            await db.insert('notifications', {
                id: crypto.randomUUID(),
                user_id: userId,
                ...n,
                is_read: false,
                created_at: now,
            });
        }
    }
    // Learning Progress
    const existingLearn = await db.findOne('learning_progress', { user_id: userId });
    if (!existingLearn) {
        await db.insert('learning_progress', {
            id: crypto.randomUUID(),
            user_id: userId,
            completed_articles: ['emergency-fund-101'],
            watched_videos: [],
            completed_awareness: [],
            quiz_scores: {},
            badges: ['Smart Starter'],
            challenges_completed: ['no-impulse-day'],
            updated_at: now,
        });
    }
}
export async function ensureDemoStudentAccount() {
    const existing = await db.findOne('users', { email: 'student@smartbudget.in' });
    if (existing)
        return;
    const now = new Date().toISOString();
    const passwordHash = await bcrypt.hash('student123', 10);
    const userId = crypto.randomUUID();
    await db.insert('users', {
        id: userId,
        email: 'student@smartbudget.in',
        password_hash: passwordHash,
        name: 'Student User',
        profile_type: 'student',
        monthly_income: 8000,
        spending_limit: 6500,
        savings_target: 45000,
        current_savings: 12000,
        currency: 'INR',
        dark_mode: false,
        notifications_enabled: true,
        onboarding_completed: true,
        created_at: now,
        updated_at: now,
    });
    await seedUserWorkspace(userId, 'student');
}
