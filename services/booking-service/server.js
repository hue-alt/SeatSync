import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';

const app = express();
const port = process.env.PORT || 3002;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const EVENTS_SERVICE_URL = process.env.EVENTS_SERVICE_URL || 'http://localhost:3001';
const LOCK_DURATION_MS = 5 * 60 * 1000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const bookingsFilePath = path.join(__dirname, 'data', 'bookings.json');

const locks = new Map();

function loadBookings() {
    if (!fs.existsSync(bookingsFilePath)) {
        return [];
    }
    const raw = fs.readFileSync(bookingsFilePath, 'utf8');
    return JSON.parse(raw);
}

function saveBookings(bookings) {
    if (process.env.NODE_ENV === 'test') {
        return;
    }
    fs.mkdirSync(path.dirname(bookingsFilePath), { recursive: true });
    fs.writeFileSync(bookingsFilePath, JSON.stringify(bookings, null, 2));
}

function dedupeSeats(seats) {
    const unique = [];
    for (let i = 0; i < seats.length; i++) {
        if (!unique.includes(seats[i])) {
            unique.push(seats[i]);
        }
    }
    return unique;
}

function cleanupExpiredLocks() {
    const now = Date.now();
    for (const [key, lock] of locks.entries()) {
        if (lock.expiresAt <= now) {
            locks.delete(key);
        }
    }
}

function findLockConflicts(eventId, seats, userId) {
    cleanupExpiredLocks();
    const conflicts = [];
    for (let i = 0; i < seats.length; i++) {
        const key = `${eventId}:${seats[i]}`;
        const existingLock = locks.get(key);
        if (existingLock && existingLock.userId !== userId) {
            conflicts.push(seats[i]);
        }
    }
    return conflicts;
}

function releaseUserLocks(eventId, seats, userId) {
    for (let i = 0; i < seats.length; i++) {
        const key = `${eventId}:${seats[i]}`;
        const existingLock = locks.get(key);
        if (existingLock && existingLock.userId === userId) {
            locks.delete(key);
        }
    }
}

function calculateTotalPrice(event, seats, ticketType) {
    let total = 0;
    for (let i = 0; i < seats.length; i++) {
        const seatId = seats[i];
        const row = seatId[0];
        let seatPrice = event.basePrice;

        if (event.vipRows.includes(row)) {
            seatPrice = seatPrice + event.vipSurcharge;
        }
        if (ticketType === 'student') {
            seatPrice = seatPrice * 0.7;
        }

        seatPrice = Math.round(seatPrice * 100) / 100;
        total = total + seatPrice;
    }
    return Math.round(total * 100) / 100;
}

async function fetchEventFromEventsService(eventId) {
    try {
        const response = await fetch(
            `${EVENTS_SERVICE_URL}/events/${encodeURIComponent(eventId)}`
        );
        if (response.status === 404) {
            return { ok: false, status: 404 };
        }
        if (!response.ok) {
            return { ok: false, status: 502 };
        }
        const data = await response.json();
        return { ok: true, status: 200, data: data };
    } catch {
        return { ok: false, status: 503 };
    }
}

function authorize(req, res, next) {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Missing or invalid Authorization header' });
    }

    const token = header.slice(7).trim();
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = { id: decoded.id, name: decoded.name, email: decoded.email };
        next();
    } catch {
        return res.status(401).json({ error: 'Invalid token' });
    }
}

app.use(cors());
app.use(express.json());

app.get('/health', async (req, res) => {
    let eventsServiceStatus = 'down';
    try {
        const response = await fetch(`${EVENTS_SERVICE_URL}/health`, {
            signal: AbortSignal.timeout(2000),
        });
        if (response.ok) {
            eventsServiceStatus = 'up';
        }
    } catch {
        eventsServiceStatus = 'down';
    }

    res.status(200).json({
        service: 'booking-service',
        status: 'up',
        eventsService: eventsServiceStatus,
    });
});

app.get('/bookings', authorize, (req, res) => {
    const bookings = loadBookings();
    const userBookings = bookings.filter((booking) => booking.userId === req.user.id);
    res.status(200).json(userBookings);
});

app.post('/bookings/lock', authorize, async (req, res) => {
    const body = req.body || {};
    const eventId = body.eventId;
    const seats = body.seats;

    if (!eventId || !Array.isArray(seats) || seats.length === 0) {
        return res.status(400).json({ error: 'eventId and non-empty seats array are required' });
    }

    const uniqueSeats = dedupeSeats(seats);
    const eventResult = await fetchEventFromEventsService(eventId);
    if (!eventResult.ok) {
        if (eventResult.status === 404) {
            return res.status(404).json({ error: 'Event not found' });
        }
        return res.status(eventResult.status).json({ error: 'events-service unavailable' });
    }

    const event = eventResult.data;
    const occupiedConflicts = uniqueSeats.filter((seat) => event.occupiedSeats.includes(seat));
    if (occupiedConflicts.length > 0) {
        return res.status(409).json({
            error: 'Some seats are already occupied',
            conflicts: occupiedConflicts,
        });
    }

    const lockConflicts = findLockConflicts(eventId, uniqueSeats, req.user.id);
    if (lockConflicts.length > 0) {
        return res.status(409).json({
            error: 'Some seats are temporarily locked by another user',
            conflicts: lockConflicts,
        });
    }

    const expiresAt = Date.now() + LOCK_DURATION_MS;
    for (let i = 0; i < uniqueSeats.length; i++) {
        const key = `${eventId}:${uniqueSeats[i]}`;
        locks.set(key, {
            eventId: eventId,
            seatId: uniqueSeats[i],
            userId: req.user.id,
            expiresAt: expiresAt,
        });
    }

    res.status(200).json({
        message: 'Seats locked',
        eventId: eventId,
        seats: uniqueSeats,
        expiresAt: expiresAt,
    });
});

app.post('/bookings', authorize, async (req, res) => {
    const body = req.body || {};
    const eventId = body.eventId;
    const seats = body.seats;
    const ticketType = body.ticketType;

    if (!eventId || !Array.isArray(seats) || seats.length === 0) {
        return res.status(400).json({ error: 'eventId and non-empty seats array are required' });
    }

    if (ticketType !== 'normal' && ticketType !== 'student') {
        return res.status(400).json({ error: 'Invalid ticket type' });
    }

    const uniqueSeats = dedupeSeats(seats);

    const lockConflicts = findLockConflicts(eventId, uniqueSeats, req.user.id);
    if (lockConflicts.length > 0) {
        return res.status(409).json({
            error: 'Some seats are temporarily locked by another user',
            conflicts: lockConflicts,
        });
    }

    const eventResult = await fetchEventFromEventsService(eventId);
    if (!eventResult.ok) {
        if (eventResult.status === 404) {
            return res.status(404).json({ error: 'Event not found' });
        }
        return res.status(eventResult.status).json({ error: 'events-service unavailable' });
    }

    const event = eventResult.data;
    const totalPrice = calculateTotalPrice(event, uniqueSeats, ticketType);

    let reserveRes;
    try {
        reserveRes = await fetch(
            `${EVENTS_SERVICE_URL}/events/${encodeURIComponent(eventId)}/reserve-seats`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ seats: uniqueSeats }),
            }
        );
    } catch {
        return res.status(503).json({ error: 'events-service unavailable' });
    }

    if (reserveRes.status === 409) {
        const conflictData = await reserveRes.json().catch(() => ({}));
        return res.status(409).json({
            error: conflictData.error || 'Some seats are already occupied',
            conflicts: conflictData.conflicts || [],
        });
    }

    if (!reserveRes.ok) {
        return res.status(502).json({ error: 'Failed to reserve seats in events-service' });
    }

    releaseUserLocks(eventId, uniqueSeats, req.user.id);

    const booking = {
        id: `booking-${Date.now()}`,
        code: `SS-${String(Date.now()).slice(-6)}`,
        userId: req.user.id,
        customerName: req.user.name,
        customerEmail: req.user.email,
        eventId: event.id,
        eventTitle: event.title,
        date: event.date,
        venue: event.venue,
        seats: uniqueSeats,
        ticketType: ticketType,
        totalPrice: totalPrice,
        createdAt: new Date().toISOString(),
    };

    const bookings = loadBookings();
    bookings.push(booking);
    saveBookings(bookings);

    res.status(201).json({ message: 'Booking successful', booking: booking });
});

app.delete('/bookings/:id', authorize, async (req, res) => {
    const bookings = loadBookings();
    const index = bookings.findIndex((b) => b.id === req.params.id);

    if (index === -1) {
        return res.status(404).json({ error: 'Booking not found' });
    }

    const booking = bookings[index];
    if (booking.userId !== req.user.id) {
        return res.status(403).json({ error: 'Forbidden: cannot cancel another user booking' });
    }

    let releaseRes;
    try {
        releaseRes = await fetch(
            `${EVENTS_SERVICE_URL}/events/${encodeURIComponent(booking.eventId)}/release-seats`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ seats: booking.seats }),
            }
        );
    } catch {
        return res.status(503).json({ error: 'events-service unavailable' });
    }

    if (!releaseRes.ok) {
        return res.status(502).json({ error: 'Failed to release seats in events-service' });
    }

    bookings.splice(index, 1);
    saveBookings(bookings);

    res.status(200).json({ message: 'Booking cancelled', id: booking.id });
});

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    app.listen(port, () => {
        console.log(`booking-service running on http://localhost:${port}`);
    });
}

export { app };
