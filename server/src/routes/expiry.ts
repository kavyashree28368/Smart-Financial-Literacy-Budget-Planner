
import { Router } from 'express';
import crypto from 'node:crypto';
import multer from 'multer';
import { createWorker } from 'tesseract.js';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import type { ExpiryProduct } from '../types.js';

const router = Router();
router.use(requireAuth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

export type ExpiryStatus = 'EXPIRED' | 'EXPIRING SOON' | 'SAFE' | 'UNKNOWN';

// --------------------------------------------------
// EXPIRY CLASSIFICATION
// --------------------------------------------------

export function classifyExpiry(product: ExpiryProduct): {
  status: ExpiryStatus;
  days_remaining: number | null;
  warning_message: string;
} {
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

  const diffDays = Math.round(
    (exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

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
      warning_message:
        diffDays === 0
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

// --------------------------------------------------
// DYNAMIC PRODUCT NAME DETECTION
// No fixed product names
// --------------------------------------------------

function extractProductNameFromOCR(text: string): string {
  const ignoredPatterns = [
    /^(mfg|mfd|manufactured|manufacturing|exp|expiry|expires|best before|use by|packed on|pkd)\b/i,
    /^(batch|lot|b\.?no|net weight|net wt|mrp|price|rs\.?)\b/i,
    /^(ingredients|nutrition|nutritional information|storage|directions|warning|caution)\b/i,
    /^(customer care|manufactured by|marketed by|address|phone|www\.|https?:)/i,
    /^\d+([.,]\d+)?\s*(g|kg|mg|ml|l|litre|liters)\b/i,
    /^\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}$/,
    /^[\d\s.,:/-]+$/,
  ];

  const lines = text
    .split(/\r?\n/)
    .map(line => line.replace(/[|_~]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(line => line.length >= 3)
    .filter(line => /[a-zA-Z]/.test(line))
    .filter(line => !ignoredPatterns.some(pattern => pattern.test(line)))
    .filter(line => line.length <= 60);

  if (lines.length === 0) return '';

  const candidate = lines.slice(0, 5).sort((a, b) => {
    const score = (value: string) => {
      let points = 0;

      if (/[a-zA-Z]{3,}/.test(value)) points += 2;
      if (value.length >= 5 && value.length <= 35) points += 2;
      if (/^[A-Z0-9\s&'-]+$/.test(value)) points += 1;
      if (/\d{2,}/.test(value)) points -= 2;

      return points;
    };

    return score(b) - score(a);
  })[0];

  return candidate || '';
}

// --------------------------------------------------
// DATE EXTRACTION
// --------------------------------------------------

function normalizeDate(value: string): string | null {
  const cleaned = value.trim();

  const match = cleaned.match(
    /^(\d{1,4})[\/.-](\d{1,2})[\/.-](\d{2,4})$/
  );

  if (!match) return null;

  let year: number;
  let month: number;
  let day: number;

  if (match[1].length === 4) {
    year = Number(match[1]);
    month = Number(match[2]);
    day = Number(match[3]);
  } else {
    day = Number(match[1]);
    month = Number(match[2]);
    year = Number(match[3]);

    if (year < 100) {
      year += year >= 50 ? 1900 : 2000;
    }
  }

  if (
    year < 1900 ||
    year > 2200 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function findDateInLine(line: string): string | null {
  const matches = line.match(
    /\b(?:\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}|\d{4}[\/.-]\d{1,2}[\/.-]\d{1,2})\b/g
  );

  if (!matches) return null;

  for (const value of matches) {
    const normalized = normalizeDate(value);
    if (normalized) return normalized;
  }

  return null;
}

// --------------------------------------------------
// EXTRACT PRODUCT LABEL INFORMATION
// --------------------------------------------------

function extractLabelInformation(text: string) {
  const lines = text.split(/\r?\n/);

  let manufacturingDate: string | null = null;
  let expiryDate: string | null = null;
  let batchNumber = '';

  for (const line of lines) {
    const cleaned = line.trim();
    if (!cleaned) continue;

    const date = findDateInLine(cleaned);

    if (
      !manufacturingDate &&
      /\b(mfg|mfd|manufactured|manufacturing|pkd|packed on|date of manufacture)\b/i.test(cleaned)
    ) {
      manufacturingDate = date;
    }

    if (
      !expiryDate &&
      /\b(exp|expiry|expires|use by|best before|bb|date of expiry)\b/i.test(cleaned)
    ) {
      expiryDate = date;
    }

    if (!batchNumber) {
      const batchMatch = cleaned.match(
        /\b(?:batch(?:\s*(?:no|number))?|lot(?:\s*(?:no|number))?|b\.?\s*no\.?)\s*[:#-]?\s*([A-Z0-9][A-Z0-9/-]{2,})/i
      );

      if (batchMatch) {
        batchNumber = batchMatch[1];
      }
    }
  }

  return {
    name: extractProductNameFromOCR(text),
    manufacturing_date: manufacturingDate,
    expiry_date: expiryDate,
    batch_number: batchNumber,
    ocr_confirmed: false,
  };
}

// --------------------------------------------------
// VALIDATION
// --------------------------------------------------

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

// --------------------------------------------------
// GET ALL PRODUCTS
// --------------------------------------------------

router.get('/', async (req: AuthRequest, res) => {
  const products = await db.findAll('expiry_products', {
    user_id: req.userId!,
  });

  const enriched = products.map(p => ({
    ...p,
    ...classifyExpiry(p),
  }));

  const summary = {
    total: enriched.length,
    expired: enriched.filter(p => p.status === 'EXPIRED').length,
    expiring_soon: enriched.filter(p => p.status === 'EXPIRING SOON').length,
    safe: enriched.filter(p => p.status === 'SAFE').length,
    unknown: enriched.filter(p => p.status === 'UNKNOWN').length,
  };

  res.json({ products: enriched, summary });
});

// --------------------------------------------------
// REAL IMAGE OCR SCAN
// Frontend FormData field must be named "image"
// --------------------------------------------------

router.post(
  '/ocr-scan',
  upload.single('image'),
  async (req: AuthRequest, res) => {
    if (!req.file) {
      res.status(400).json({
        error: 'Please upload or capture a product label image.',
      });
      return;
    }

    if (!req.file.mimetype.startsWith('image/')) {
      res.status(400).json({
        error: 'Only image files are supported.',
      });
      return;
    }

    let worker;

    try {
      worker = await createWorker('eng');

      const result = await worker.recognize(req.file.buffer);
      const recognizedText = result.data.text || '';

      if (!recognizedText.trim()) {
        res.status(422).json({
          error: 'No readable text found. Please take a clearer photo of the product label.',
        });
        return;
      }

      const extracted = extractLabelInformation(recognizedText);

      res.json({
        simulated_ocr: false,
        requires_confirmation: true,
        notice: extracted.name
          ? 'Product label scanned. Please verify the detected information before saving.'
          : 'Text scanned, but the product name could not be identified confidently. Please enter it manually.',
        extracted,
      });
    } catch (error) {
      console.error('OCR scan error:', error);

      res.status(500).json({
        error: 'Unable to scan this image. Please try a clearer photo.',
      });
    } finally {
      if (worker) {
        await worker.terminate();
      }
    }
  }
);

// --------------------------------------------------
// ADD PRODUCT
// --------------------------------------------------

router.post('/', async (req: AuthRequest, res) => {
  const parsed = expirySchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.errors[0]?.message || 'Invalid product data',
    });
    return;
  }

  const created = await db.insert('expiry_products', {
    id: crypto.randomUUID(),
    user_id: req.userId!,
    ...parsed.data,
    created_at: new Date().toISOString(),
  });

  const classified = {
    ...created,
    ...classifyExpiry(created),
  };

  if (
    classified.status === 'EXPIRED' ||
    classified.status === 'EXPIRING SOON'
  ) {
    await db.insert('notifications', {
      id: crypto.randomUUID(),
      user_id: req.userId!,
      type:
        classified.status === 'EXPIRED'
          ? 'product_expired'
          : 'product_expiring',
      title:
        classified.status === 'EXPIRED'
          ? `Expired: ${created.name}`
          : `Expiring Soon: ${created.name}`,
      message: classified.warning_message,
      severity:
        classified.status === 'EXPIRED' ? 'danger' : 'warning',
      is_read: false,
      created_at: new Date().toISOString(),
    });
  }

  res.status(201).json({ product: classified });
});

// --------------------------------------------------
// UPDATE / CONFIRM PRODUCT
// --------------------------------------------------

router.patch('/:id', async (req: AuthRequest, res) => {
  const parsed = expirySchema.partial().safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.errors[0]?.message || 'Invalid product update',
    });
    return;
  }

  const existing = await db.findOne('expiry_products', {
    id: String(req.params.id),
    user_id: req.userId!,
  });

  if (!existing) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const updated = await db.update(
    'expiry_products',
    existing.id,
    parsed.data
  );

  res.json({
    product: {
      ...updated!,
      ...classifyExpiry(updated!),
    },
  });
});

// --------------------------------------------------
// DELETE PRODUCT
// --------------------------------------------------

router.delete('/:id', async (req: AuthRequest, res) => {
  const removed = await db.remove(
    'expiry_products',
    String(req.params.id),
    req.userId!
  );

  if (!removed) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  res.json({ success: true });
});

export default router;
