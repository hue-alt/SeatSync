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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const bookingsFilePath = path.join(__dirname, 'data', 'bookings.json');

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

function parseSeatSyntax(seats) {
    const unique = [];
    for (const seat of seats) {
        if (typeof seat !== 'string') {
            return { ok: false, error: 'Each seat ID must be a string' };
        }
        const match = /^([A-Za-z]+)(\d+)$/.exec(seat.trim());
        if (!match) {
            return { ok: false, error: 'Invalid seat format' };
        }
        const normalized = `${match[1]}${Number(match[2])}`;
        if (!unique.includes(normalized)) {
            unique.push(normalized);
        }
    }
    return { ok: true, seats: unique };
}

function isValidEventSeats(event, seats) {
    if (!Array.isArray(event.rows) || typeof event.cols !== 'number') {
        return true;
    }
    return seats.every((seatId) => {
        const match = /^([A-Za-z]+)(\d+)$/.exec(seatId);
        if (!match) {
            return false;
        }
        const col = Number(match[2]);
        return event.rows.includes(match[1]) && col >= 1 && col <= event.cols;
    });
}

function calculateTotalPrice(event, seats, ticketType) {
    let total = 0;
    for (const seatId of seats) {
        const row = seatId.replace(/\d+$/, '');
        let seatPrice = event.basePrice;

        if (event.vipRows.includes(row)) {
            seatPrice += event.vipSurcharge;
        }
        if (ticketType === 'student') {
            seatPrice *= 0.7;
        }

        seatPrice = Math.round(seatPrice * 100) / 100;
        total += seatPrice;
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

    const parsed = parseSeatSyntax(seats);
    if (!parsed.ok) {
        return res.status(400).json({ error: parsed.error });
    }
    const uniqueSeats = parsed.seats;

    const customerName =
        typeof body.customerName === 'string' && body.customerName.trim()
            ? body.customerName.trim()
            : req.user.name;
    const customerEmail =
        typeof body.customerEmail === 'string' && body.customerEmail.trim()
            ? body.customerEmail.trim().toLowerCase()
            : req.user.email;

    if (!customerEmail || !customerEmail.includes('@')) {
        return res.status(400).json({ error: 'Invalid customer email format' });
    }

    const eventResult = await fetchEventFromEventsService(eventId);
    if (!eventResult.ok) {
        if (eventResult.status === 404) {
            return res.status(404).json({ error: 'Event not found' });
        }
        return res.status(eventResult.status).json({ error: 'events-service unavailable' });
    }

    const event = eventResult.data;
    if (!isValidEventSeats(event, uniqueSeats)) {
        return res.status(400).json({ error: 'Invalid seat coordinates for this hall' });
    }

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

    const booking = {
        id: `booking-${Date.now()}`,
        code: `SS-${String(Date.now()).slice(-6)}`,
        userId: req.user.id,
        customerName: customerName,
        customerEmail: customerEmail,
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

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    app.listen(port, () => {
        console.log(`booking-service running on http://localhost:${port}`);
    });
}

export { app };
