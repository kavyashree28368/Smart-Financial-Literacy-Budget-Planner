import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
const router = Router();
router.use(requireAuth);
router.get('/', async (req, res) => {
    let progress = await db.findOne('learning_progress', { user_id: req.userId });
    if (!progress) {
        progress = await db.insert('learning_progress', {
            id: crypto.randomUUID(),
            user_id: req.userId,
            completed_articles: [],
            watched_videos: [],
            completed_awareness: [],
            quiz_scores: {},
            badges: ['Smart Starter'],
            challenges_completed: [],
            updated_at: new Date().toISOString(),
        });
    }
    res.json({ progress });
});
router.post('/complete', async (req, res) => {
    const schema = z.object({
        section: z.enum(['article', 'video', 'awareness', 'challenge']),
        item_id: z.string().min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid completion payload' });
        return;
    }
    let progress = await db.findOne('learning_progress', { user_id: req.userId });
    if (!progress) {
        progress = await db.insert('learning_progress', {
            id: crypto.randomUUID(),
            user_id: req.userId,
            completed_articles: [],
            watched_videos: [],
            completed_awareness: [],
            quiz_scores: {},
            badges: ['Smart Starter'],
            challenges_completed: [],
            updated_at: new Date().toISOString(),
        });
    }
    const fieldMap = {
        article: 'completed_articles',
        video: 'watched_videos',
        awareness: 'completed_awareness',
        challenge: 'challenges_completed',
    };
    const field = fieldMap[parsed.data.section];
    const currentList = new Set(progress[field]);
    currentList.add(parsed.data.item_id);
    const badges = new Set(progress.badges);
    if (parsed.data.section === 'article' && currentList.size >= 2)
        badges.add('Avid Reader');
    if (parsed.data.section === 'video' && currentList.size >= 2)
        badges.add('Market Explorer');
    if (parsed.data.section === 'challenge' && currentList.size >= 2)
        badges.add('Savings Challenger');
    const updated = await db.update('learning_progress', progress.id, {
        [field]: Array.from(currentList),
        badges: Array.from(badges),
        updated_at: new Date().toISOString(),
    });
    res.json({ progress: updated });
});
router.post('/quiz-score', async (req, res) => {
    const schema = z.object({
        quiz_id: z.string().min(1),
        score: z.number().min(0).max(100),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid quiz score' });
        return;
    }
    let progress = await db.findOne('learning_progress', { user_id: req.userId });
    if (!progress) {
        progress = await db.insert('learning_progress', {
            id: crypto.randomUUID(),
            user_id: req.userId,
            completed_articles: [],
            watched_videos: [],
            completed_awareness: [],
            quiz_scores: {},
            badges: ['Smart Starter'],
            challenges_completed: [],
            updated_at: new Date().toISOString(),
        });
    }
    const quizScores = { ...progress.quiz_scores, [parsed.data.quiz_id]: parsed.data.score };
    const badges = new Set(progress.badges);
    if (parsed.data.score >= 80)
        badges.add('Quiz Champion');
    const updated = await db.update('learning_progress', progress.id, {
        quiz_scores: quizScores,
        badges: Array.from(badges),
        updated_at: new Date().toISOString(),
    });
    res.json({ progress: updated });
});
export default router;
