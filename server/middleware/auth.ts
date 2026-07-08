import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { decode } from 'node:punycode';

export interface AuthPayload {
    userId: number;
    email: string;
}

// this is unconventional, however for this scale of project it is enough.
declare global {
    namespace Express {
        interface Request {
            user?: AuthPayload;
        }
    }
}

function authMiddleware(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer')) {
        return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as AuthPayload;
        req.user = decoded;
        next();
    } catch {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
}

export default authMiddleware;
