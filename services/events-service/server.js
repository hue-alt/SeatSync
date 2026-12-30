import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';

const app = express();
const port = process.env.PORT || 3001;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const eventsFilePath = path.join(__dirname, 'data', 'events.json');

function loadEvents() {
    const raw = fs.readFileSync(eventsFilePath, 'utf8');
    return JSON.parse(raw);
}

function saveEvents(events) {
    fs.writeFileSync(eventsFilePath, JSON.stringify(events, null, 2));
}

function validateAndDedupeSeats(event, seats) {
    const uniqueSeats = [];
    for (const seat of seats) {
        if (typeof seat !== 'string') {
            return { ok: false, error: 'Each seat ID must be a string' };
        }
        const match = /^([A-Za-z]+)(\d+)$/.exec(seat.trim());
        if (!match) {
            return { ok: false, error: 'Invalid seat coordinates for this hall' };
        }
        const row = match[1];
        const col = Number(match[2]);
        if (!event.rows.includes(row) || col < 1 || col > event.cols) {
            return { ok: false, error: 'Invalid seat coordinates for this hall' };
        }
        const normalized = `${row}${col}`;
        if (!uniqueSeats.includes(normalized)) {
            uniqueSeats.push(normalized);
        }
    }
    return { ok: true, seats: uniqueSeats };
}

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
    res.status(200).json({ service: 'events-service', status: 'up' });
});

app.get('/events', (req, res) => {
    const category = req.query.category;
    const q = req.query.q;
    let filteredEvents = loadEvents();

    if (category && category !== 'Wszystkie') {
        const normalizedCategory = String(category).trim().toLowerCase();
        filteredEvents = filteredEvents.filter(
            (event) => event.category.toLowerCase() === normalizedCategory
        );
    }

    if (q) {
        const search = String(q).trim().toLowerCase();
        filteredEvents = filteredEvents.filter(
            (event) =>
                event.title.toLowerCase().includes(search) ||
                event.category.toLowerCase().includes(search) ||
                event.venue.toLowerCase().includes(search)
        );
    }

    res.status(200).json(filteredEvents);
});

app.get('/events/:id', (req, res) => {
    const events = loadEvents();
    const event = events.find((e) => e.id === req.params.id);
    if (!event) {
        return res.status(404).json({ error: 'Event not found' });
    }
    res.status(200).json(event);
});

app.post('/events/:id/reserve-seats', (req, res) => {
    const body = req.body || {};
    const seats = body.seats;

    if (!Array.isArray(seats) || seats.length === 0) {
        return res.status(400).json({ error: 'Non-empty seats array is required' });
    }

    const events = loadEvents();
    const event = events.find((e) => e.id === req.params.id);
    if (!event) {
        return res.status(404).json({ error: 'Event not found' });
    }

    const validation = validateAndDedupeSeats(event, seats);
    if (!validation.ok) {
        return res.status(400).json({ error: validation.error });
    }

    const uniqueSeats = validation.seats;
    const conflicts = uniqueSeats.filter((seat) => event.occupiedSeats.includes(seat));
    if (conflicts.length > 0) {
        return res.status(409).json({
            error: 'Some seats are already occupied',
            conflicts: conflicts,
        });
    }

    event.occupiedSeats.push(...uniqueSeats);
    saveEvents(events);

    res.status(200).json({ message: 'Seats reserved', event: event });
});

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    app.listen(port, () => {
        console.log(`events-service running on http://localhost:${port}`);
    });
}

export { app };
