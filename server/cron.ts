import cron from 'node-cron';
import pool from './db.js';

export function startCronJobs() {
    cron.schedule('*/15 * * * *', async () => {
        try {
            const result = await pool.query(`
                    DELETE FROM users 
                    WHERE created_at < NOW() - INTERVAL '30 minutes'
                `);

            if (result.rowCount ?? 0 > 0) {
                console.log(`Cron: deleted ${result.rowCount} expired user(s)`);
            }
        } catch (err) {
            if (err instanceof Error) {
                console.error('Cron job error:', err.message);
            } else {
                console.error('Cron job error:', String(err));
            }
        }
    });

    console.log('Cron jobs started');
}
