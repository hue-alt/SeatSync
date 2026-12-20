import fs from 'node:fs';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcryptjs from 'bcryptjs';

const app = express();
const port = process.env.PORT || 3000;

const eventsFileUrl = new URL('./data/events.json', import.meta.url);
const events = JSON.parse(fs.readFileSync(eventsFileUrl, 'utf8'));

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret'; //temporary for dev, should be set in production environment
const users = [];
const bookings = [];

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/events', (req, res) => {
    const { category, q } = req.query;
    let filteredEvents = events;
    if (category && category !== 'Wszystkie') {
        const normalizedCategory = String(category).trim().toLowerCase();
        filteredEvents = filteredEvents.filter(
            (event) => event.category.toLowerCase() === normalizedCategory
        );
    }
    if (q) {
        const search = String(q).trim().toLowerCase();
        filteredEvents = filteredEvents.filter(
            (event) => event.title.toLowerCase().includes(search) || event.category.toLowerCase().includes(search) || event.venue.toLowerCase().includes(search)
        );
    }
    res.status(200).json(filteredEvents);
});

app.get('/api/events/:id', (req, res) => {
    const event = events.find((e) => e.id === req.params.id);
    if (!event) {
        return res.status(404).json({ error: 'Event not found' });
    }
    res.status(200).json(event);
});


app.post('/api/auth/register', async (req, res) => {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Name, email and password are required' });
    }

    const trimmedName = String(name).trim();
    const normalizedEmail = String(email).trim().toLowerCase();

    if (!trimmedName || !normalizedEmail.includes('@')) {
        return res.status(400).json({ error: 'Invalid name or email format' });
    }

    if (String(password).length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const existingUser = users.find((user) => user.email === normalizedEmail);
    if (existingUser) {
        return res.status(409).json({ error: 'Email already exists' });
    }

    const passwordHash = await bcryptjs.hash(String(password), 10);
    const newUser = {
        id: `user-${Date.now()}`,
        name: trimmedName,
        email: normalizedEmail,
        passwordHash,
    };
    users.push(newUser);

    const publicUser = { id: newUser.id, name: newUser.name, email: newUser.email };
    const token = jwt.sign(publicUser, JWT_SECRET, { expiresIn: '2h' });

    res.status(201).json({ token, user: publicUser });
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = users.find((u) => u.email === normalizedEmail);
    if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
    }
    const passwordMatch = await bcryptjs.compare(String(password), user.passwordHash);
    if (!passwordMatch) {
        return res.status(401).json({ error: 'Invalid email or password' });
    }
    const publicUser = {id: user.id, name: user.name, email: user.email };
    const token = jwt.sign(publicUser, JWT_SECRET, { expiresIn: '2h' });
    res.status(200).json({ token, user: publicUser });
})

function authorize(req, res, next) {
    let header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Missing or invalid Authorization header' });
    }
    const remove = header.slice(7).trim();
    try {
        const decoded = jwt.verify(remove, JWT_SECRET);
        req.user = { id: decoded.id, name: decoded.name, email: decoded.email };
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Invalid token' });
    }
}

app.get('/api/auth/me', authorize, (req, res) => {
    res.status(200).json({ user: req.user });
});

app.post('/api/bookings', authorize, (req, res) => {
    const { eventId, seats, ticketType } = req.body || {};

    if (!eventId || !Array.isArray(seats) || seats.length === 0) {
        return res.status(400).json({ error: 'eventId and non-empty seats array are required' });
    }

    if (ticketType !== 'normal' && ticketType !== 'student') {
        return res.status(400).json({ error: 'Invalid ticket type' });
    }

    const event = events.find((e) => e.id === eventId);
    if (!event) {
        return res.status(404).json({ error: 'Event not found' });
    }

    const uniqueSeats = [];
    for (let i = 0; i < seats.length; i++) {
        if (!uniqueSeats.includes(seats[i])) {
            uniqueSeats.push(seats[i]);
        }
    }

    const conflicts = uniqueSeats.filter((seat) => event.occupiedSeats.includes(seat));
    if (conflicts.length > 0) {
        return res.status(409).json({ error: 'Some seats are already occupied', conflicts });
    }

    let totalPrice = 0;
    for (let i = 0; i < uniqueSeats.length; i++) {
        const seatId = uniqueSeats[i];
        const row = seatId[0];
        let seatPrice = event.basePrice;
        if (event.vipRows.includes(row)) {
            seatPrice = seatPrice + event.vipSurcharge;
        }
        if (ticketType === 'student') {
            seatPrice = seatPrice * 0.7;
        }
        seatPrice = Math.round(seatPrice * 100) / 100;
        totalPrice = totalPrice + seatPrice;
    }
    totalPrice = Math.round(totalPrice * 100) / 100;

    for (let i = 0; i < uniqueSeats.length; i++) {
        event.occupiedSeats.push(uniqueSeats[i]);
    }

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
        ticketType,
        totalPrice,
        createdAt: new Date().toISOString(),
    };
    bookings.push(booking);

    res.status(201).json({ message: 'Booking successful', booking });
});

app.get('/api/bookings', authorize, (req, res) => {
    const userBookings = bookings.filter((booking) => booking.userId === req.user.id);
    res.status(200).json(userBookings);
});


app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});