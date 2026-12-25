import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, signToken, type AuthRequest } from '../middleware/auth.js';
import type { User } from '../types.js';

const router = Router();

// Common registration with strong password validation
const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),

  email: z.string().trim().email('Please enter a valid email address'),

  password: z
    .string()
    .min(10, 'Password must contain at least 10 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(
      /[^A-Za-z0-9]/,
      'Password must contain at least one special character'
    ),

  profile_type: z.enum(['student', 'common']).optional(),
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

function sanitizeUser(user: User) {
  const { password_hash: _, ...safe } = user;
  return safe;
}

// REGISTER
router.post('/register', async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error:
          parsed.error.errors[0]?.message ||
          'Invalid registration data',
      });
      return;
    }

    const email = parsed.data.email.toLowerCase();

    // Prevent duplicate accounts
    const existing = await db.findOne('users', { email });
    console.log('REGISTER EMAIL:', email);
console.log('EXISTING USER:', existing);
console.log('DATABASE MODE:', db.mode);
    if (existing) {
      res.status(409).json({
        error: 'An account with this email already exists.',
      });
      return;
    }

    const now = new Date().toISOString();
    const userId = crypto.randomUUID();

    const passwordHash = await bcrypt.hash(
      parsed.data.password,
      10
    );

    // Every new account starts with zero financial data
    const newUser: User = {
      id: userId,
      email,
      password_hash: passwordHash,
      name: parsed.data.name,

      profile_type: 'common',

      monthly_income: 0,
      spending_limit: 0,
      savings_target: 0,
      current_savings: 0,

      currency: 'INR',
      dark_mode: false,
      notifications_enabled: true,
      onboarding_completed: false,

      created_at: now,
      updated_at: now,
    };

    // Save only the new user.
    // Do not generate demo expenses, budgets or goals.
    await db.insert('users', newUser);

    const token = signToken(userId);

    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
    });
  } catch (err) {
    console.error('Registration error:', err);

    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Registration failed',
    });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error:
          parsed.error.errors[0]?.message ||
          'Invalid login credentials',
      });
      return;
    }

    const email = parsed.data.email.toLowerCase();

    const user = await db.findOne('users', { email });

    if (!user) {
      res.status(401).json({
        error: 'Invalid email or password.',
      });
      return;
    }

    const valid = await bcrypt.compare(
      parsed.data.password,
      user.password_hash
    );

    if (!valid) {
      res.status(401).json({
        error: 'Invalid email or password.',
      });
      return;
    }

    const token = signToken(user.id);

    res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('Login error:', err);

    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Login failed',
    });
  }
});

// GET LOGGED-IN USER
router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await db.findOne('users', {
      id: req.userId!,
    });

    if (!user) {
      res.status(404).json({
        error: 'User not found.',
      });
      return;
    }

    res.json({
      user: sanitizeUser(user),
    });
  } catch (err) {
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Unable to load user.',
    });
  }
});

// UPDATE PROFILE
router.patch(
  '/profile',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const parsed = profilePatchSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          error:
            parsed.error.errors[0]?.message ||
            'Invalid profile update',
        });
        return;
      }

      const updated = await db.update(
        'users',
        req.userId!,
        {
          ...parsed.data,
          updated_at: new Date().toISOString(),
        }
      );

      if (!updated) {
        res.status(404).json({
          error: 'User not found.',
        });
        return;
      }

      res.json({
        user: sanitizeUser(updated),
      });
    } catch (err) {
      console.error('Profile update error:', err);

      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Profile update failed',
      });
    }
  }
);

export default router;