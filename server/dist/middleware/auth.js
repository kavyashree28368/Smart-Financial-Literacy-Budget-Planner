import jwt from 'jsonwebtoken';
const JWT_SECRET = process.env.JWT_SECRET || 'smart-financial-literacy-dev-secret-change-in-prod';
export function signToken(userId) {
    return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}
export function requireAuth(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Authentication required. Please log in.' });
        return;
    }
    const token = header.slice(7);
    try {
        const payload = jwt.verify(token, JWT_SECRET);
        req.userId = payload.userId;
        next();
    }
    catch {
        res.status(401).json({ error: 'Invalid or expired session token. Please log in again.' });
    }
}
