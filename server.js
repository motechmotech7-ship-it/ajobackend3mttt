import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import connectDB from './config/db.js';
import groupRoutes from './routes/groupRoutes.js';
import logRoutes from './routes/logRoutes.js';
import authRoutes from './routes/authRoutes.js';
import User from './models/User.js';

dotenv.config();

// Fail fast with a clear message instead of a cryptic runtime crash on Render.
const requiredEnv = ['MONGO_URI', 'JWT_SECRET'];
const missingEnv = requiredEnv.filter((key) => !process.env[key]);
if (missingEnv.length > 0) {
    console.error(`Missing required environment variable(s): ${missingEnv.join(', ')}`);
    console.error('Set them in your hosting dashboard (Render > Environment) or in backend/.env locally.');
    process.exit(1);
}

const app = express();

// Render (and most PaaS) terminate TLS at a reverse proxy.
// This makes req.ip / secure cookie handling behave correctly.
app.set('trust proxy', 1);

// CORS: set CORS_ORIGIN to a comma-separated list of allowed frontend origins,
// e.g. "https://your-app.vercel.app,https://your-app-git-main-you.vercel.app"
// If unset, all origins are allowed (fine for local dev only).
const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

app.use(cors({
    origin(origin, callback) {
        // Allow non-browser clients (curl, Render health checks) which send no Origin.
        if (!origin) return callback(null, true);
        if (allowedOrigins.length === 0) return callback(null, true);
        const normalised = origin.replace(/\/$/, '');
        if (allowedOrigins.includes(normalised)) return callback(null, true);
        return callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
}));

// Cap request body size - the sync endpoints receive the full group payload.
app.use(express.json({ limit: '2mb' }));

// Connect Database
connectDB();

// Health check endpoint for Render / uptime monitors
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/logs', logRoutes);

// Seed Default Trustee.
// Credentials come from env vars so production never ships with a public default password.
const seedTrustee = async () => {
    try {
        const trusteeExists = await User.findOne({ role: 'trustee' });
        if (trusteeExists) return;

        const email = process.env.TRUSTEE_EMAIL;
        const password = process.env.TRUSTEE_PASSWORD;

        if (!email || !password) {
            console.warn('No trustee found and TRUSTEE_EMAIL / TRUSTEE_PASSWORD are not set - skipping seed.');
            console.warn('Set both env vars once to bootstrap the first trustee account.');
            return;
        }

        await User.create({
            name: process.env.TRUSTEE_NAME || 'Default Trustee',
            email,
            password, // User model pre-save hook handles hashing
            role: 'trustee'
        });
        console.log(`Default Trustee created: ${email}`);
    } catch (error) {
        console.error('Error seeding trustee:', error.message);
    }
};

app.get('/', (req, res) => {
    res.send('Database API connected and running...');
});

// 404 handler for unknown API routes
app.use((req, res) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Centralised error handler (also catches CORS rejections)
app.use((err, req, res, next) => {
    const status = res.statusCode !== 200 ? res.statusCode : 500;
    console.error(err.message);
    res.status(status).json({
        message: err.message || 'Server Error',
        ...(process.env.NODE_ENV === 'production' ? {} : { stack: err.stack })
    });
});

const PORT = process.env.PORT || 5000;

// Bind to 0.0.0.0 so Render's proxy can reach the process.
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
    seedTrustee();
});

// Avoid a silent zombie process on unhandled async failures.
process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason);
});
