import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { app } from './server.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const testToken = jwt.sign({ id: 'user-1', name: 'Piotr Test', email: 'piotr@example.com' }, JWT_SECRET);

const sampleEvent = {
    id: 'cinema-dune',
    title: 'Diuna: Część Druga (IMAX)',
    date: '2026-11-28T19:30:00',
    venue: 'Sala IMAX #1',
    basePrice: 40,
    vipSurcharge: 20,
    rows: ['A', 'B', 'C', 'D'],
    cols: 6,
    vipRows: ['D'],
    occupiedSeats: ['C3'],
};

describe('POST /bookings', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('zwraca 401 bez nagłówka Authorization', async () => {
        const res = await request(app).post('/bookings').send({ eventId: 'cinema-dune', seats: ['A1'], ticketType: 'normal' });
        expect(res.status).toBe(401);
    });

    it('zwraca 400 dla pustych lub niepoprawnych miejsc', async () => {
        const emptyRes = await request(app).post('/bookings').set('Authorization', `Bearer ${testToken}`).send({ eventId: 'cinema-dune', seats: [], ticketType: 'normal' });
        expect(emptyRes.status).toBe(400);

        const badTypeRes = await request(app).post('/bookings').set('Authorization', `Bearer ${testToken}`).send({ eventId: 'cinema-dune', seats: [123], ticketType: 'normal' });
        expect(badTypeRes.status).toBe(400);

        vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => sampleEvent })));
        const outOfRangeRes = await request(app).post('/bookings').set('Authorization', `Bearer ${testToken}`).send({ eventId: 'cinema-dune', seats: ['Z99'], ticketType: 'normal' });
        expect(outOfRangeRes.status).toBe(400);
    });

    it('zwraca 201 Created i wylicza kwotę po stronie serwera', async () => {
        const fetchMock = vi.fn(async (url) => {
            if (url.endsWith('/reserve-seats')) {
                return { ok: true, status: 200, json: async () => ({ message: 'Seats reserved' }) };
            }
            return { ok: true, status: 200, json: async () => sampleEvent };
        });
        vi.stubGlobal('fetch', fetchMock);

        const res = await request(app).post('/bookings').set('Authorization', `Bearer ${testToken}`).send({ eventId: 'cinema-dune', seats: ['A1', 'D1'], ticketType: 'student' });

        expect(res.status).toBe(201);
        expect(res.body.booking.totalPrice).toBe(70);
        expect(res.body.booking.seats).toEqual(['A1', 'D1']);
    });

    it('zwraca 409 Conflict, gdy events-service zgłosi zajęte miejsce', async () => {
        const fetchMock = vi.fn(async (url) => {
            if (url.endsWith('/reserve-seats')) {
                return { ok: false, status: 409, json: async () => ({ error: 'Some seats are already occupied', conflicts: ['C3'] }) };
            }
            return { ok: true, status: 200, json: async () => sampleEvent };
        });
        vi.stubGlobal('fetch', fetchMock);

        const res = await request(app).post('/bookings').set('Authorization', `Bearer ${testToken}`).send({ eventId: 'cinema-dune', seats: ['C3'], ticketType: 'normal' });

        expect(res.status).toBe(409);
        expect(res.body.conflicts).toEqual(['C3']);
    });
});
