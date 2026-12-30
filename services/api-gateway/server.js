import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = express();
const port = process.env.PORT || 8080;

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:3004';
const EVENTS_SERVICE_URL = process.env.EVENTS_SERVICE_URL || 'http://localhost:3001';
const BOOKING_SERVICE_URL = process.env.BOOKING_SERVICE_URL || 'http://localhost:3002';

const __filename = fileURLToPath(import.meta.url);

async function checkServiceHealth(service) {
    const start = Date.now();
    try {
        const response = await fetch(`${service.url}/health`, {
            signal: AbortSignal.timeout(2000),
        });
        const responseTimeMs = Date.now() - start;
        if (!response.ok) {
            return {
                name: service.name,
                status: 'down',
                responseTimeMs: responseTimeMs,
            };
        }
        return {
            name: service.name,
            status: 'up',
            responseTimeMs: responseTimeMs,
        };
    } catch {
        return {
            name: service.name,
            status: 'down',
            responseTimeMs: Date.now() - start,
        };
    }
}

function createServiceProxy(pathPrefix, targetUrl) {
    return createProxyMiddleware({
        pathFilter: pathPrefix,
        target: targetUrl,
        changeOrigin: true,
        pathRewrite: { '^/api': '' },
        on: {
            error(err, req, res) {
                if (!res.headersSent) {
                    res.writeHead(503, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Microservice unavailable' }));
                }
            },
        },
    });
}

app.use(cors());

app.get('/api/health', async (req, res) => {
    const services = [
        { name: 'auth-service', url: AUTH_SERVICE_URL },
        { name: 'events-service', url: EVENTS_SERVICE_URL },
        { name: 'booking-service', url: BOOKING_SERVICE_URL },
    ];

    const settled = await Promise.allSettled(
        services.map((service) => checkServiceHealth(service))
    );

    const servicesReport = {};
    let allUp = true;

    for (let i = 0; i < settled.length; i++) {
        const item = settled[i];
        const serviceName = services[i].name;
        if (item.status === 'fulfilled') {
            servicesReport[serviceName] = {
                status: item.value.status,
                responseTimeMs: item.value.responseTimeMs,
            };
            if (item.value.status !== 'up') {
                allUp = false;
            }
        } else {
            servicesReport[serviceName] = {
                status: 'down',
                responseTimeMs: 0,
            };
            allUp = false;
        }
    }

    let overallStatus = 'degraded';
    if (allUp) {
        overallStatus = 'ok';
    }

    res.status(200).json({
        gateway: 'up',
        status: overallStatus,
        timestamp: new Date().toISOString(),
        services: servicesReport,
    });
});

app.use('/api/events', (req, res, next) => {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }
    next();
});

app.use(createServiceProxy('/api/auth', AUTH_SERVICE_URL));
app.use(createServiceProxy('/api/events', EVENTS_SERVICE_URL));
app.use(createServiceProxy('/api/bookings', BOOKING_SERVICE_URL));

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    app.listen(port, () => {
        console.log(`api-gateway running on http://localhost:${port}`);
    });
}

export { app };
