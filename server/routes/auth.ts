import express, { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import { error } from 'node:console';
import { logError } from '../utils/logger.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

export default router;

// routes

router.get('/me', authMiddleware, (req: Request, res: Response) => {
    res.json({ user: req.user });
});

router.post('/logout', (req: Request, res: Response) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
    });

    res.json({ message: 'Logged out' });
});

router.post('/register', async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    try {
        const existing = await pool.query('SELECT id FROM users WHERE email =$1', [email]);
        if (existing.rows.length > 0) {
            return res.status(409).json('Email already registered');
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO users (email, password_hash)
             VALUES ($1,$2)
             RETURNING id, email, created_at`,
            [email, passwordHash],
        );

        res.status(201).json({ user: result.rows[0] });
    } catch (err: unknown) {
        logError('Register', err);
    }
});

router.post('/login', async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
        res.status(400).json({ error: 'Email and Password are required' });
    }

    try {
        const result = await pool.query(
            'SELECT id, email, password_hash, created_at FROM users WHERE email=$1',
            [email],
        );
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const user = result.rows[0];
        const passwordMatches = await bcrypt.compare(password, user.password_hash);

        if (!passwordMatches) {
            res.status(401).json({ error: 'Invalid email or password' });
        }

        // create a json web token (jwt)
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            process.env.JWT_SECRET as string,
            { expiresIn: '1h' },
        );

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 60 * 60 * 1000,
        });

        res.json({
            user: {
                id: user.id,
                email: user.email,
                created_at: user.created_at,
            },
        });
    } catch (err) {
        logError('Login', err);
        res.status(500).json({ error: 'Something is wrong' });
    }
});
