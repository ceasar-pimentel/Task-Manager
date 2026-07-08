import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pool from './db.js';
import { startCronJobs } from './cron.js';
import authRoutes from './routes/auth.js';
import taskRoutes from './routes/tasks.js';
import authMiddleWare from './middleware/auth.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());

const allowedOrigins: (string | undefined)[] = ['http://localhost:5173', process.env.CLIENT_URL];

app.use(
    cors({
        origin: function (
            origin: string | undefined,
            callback: (err: Error | null, allow?: boolean) => void,
        ) {
            // allow requests with no origin (postman, curl, server to server)
            if (!origin) return callback(null, true);
            if (allowedOrigins?.includes(origin)) {
                callback(null, true);
            } else {
                callback(new Error('Not allowed by cors'));
            }
        },
        methods: ['GET', 'POST', 'PATCH', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        credentials: true,
    }),
);

app.use(express.json()); // parse incoming json requests

app.use('/auth', authRoutes);
app.use('/tasks', authMiddleWare, taskRoutes);
pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('Database connection failed:', err.message);
    } else {
        console.log('Database connected at:', res.rows[0].now);
    }
});

app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

startCronJobs();

app.listen(PORT, () => {
    console.log(`server running on port ${PORT}`);
});
