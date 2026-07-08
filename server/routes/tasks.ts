import express, { Request, Response } from 'express';
import pool from '../db.js';

const router = express.Router();

router.get('/', async (req: Request, res: Response) => {
    try {
        // this should always have a user available because middleware should catch if
        // there is no user to this request
        const result = await pool.query(
            'SELECT * FROM tasks WHERE user_id = $1 ORDER BY created_at DESC',
            [req.user!.userId],
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Get tasks error:', (err as Error).message);
        res.status(500).json({ error: 'Something went wrong' });
    }
});

router.post('/', async (req: Request, res: Response) => {
    const { title, description } = req.body;
    if (!title) {
        return res.status(400).json({ error: 'Title is required' });
    }

    try {
        const result = await pool.query(
            `INSERT INTO tasks (user_id, title, description) 
            VALUES ($1, $2, $3) RETURNING *`,
            [req.user!.userId, title, description || null],
        );

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Create task error:', (err as Error).message);
        res.status(500).json({ error: 'Something went wrong' });
    }
});

router.patch('/:id', async (req: Request, res: Response) => {
    const { id } = req.params;
    const { title, status } = req.body;

    if (!title && !status) {
        return res.status(400).json({ error: 'Nothing to update' });
    }
    try {
        const result = await pool.query(
            `
            UPDATE tasks 
            SET title = COALESCE($1, title),
                status = COALESCE($2, status)
            WHERE id = $3 and user_id = $4
            `,
            [title, status, id, req.user!.userId],
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Task not found' });
        }

        res.status(204).send();
    } catch (err) {
        console.error('Update tasks error:', (err as Error).message);
        res.status(500).json({ error: 'Something went wrong' });
    }
});

router.delete('/:id', async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            `DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id`,
            [id, req.user!.userId],
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Task not found' });
        }
        res.status(204).send();
    } catch (err) {
        console.error('Delete task error:', (err as Error).message);
        res.status(500).json({ error: 'Something went wrong' });
    }
});

export default router;
