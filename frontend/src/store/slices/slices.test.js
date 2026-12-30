import { describe, expect, it } from 'vitest';
import authReducer, { logout } from './authSlice';
import bookingReducer, { selectEventForBooking, toggleSeat } from './bookingSlice';

describe('bookingSlice', () => {
    it('toggleSeat dodaje i usuwa fotel oraz ustawia i zeruje lockExpiresAt', () => {
        let state = bookingReducer(undefined, toggleSeat('A1'));
        expect(state.selectedSeats).toEqual(['A1']);
        expect(state.lockExpiresAt).not.toBeNull();

        state = bookingReducer(state, toggleSeat('A1'));
        expect(state.selectedSeats).toEqual([]);
        expect(state.lockExpiresAt).toBeNull();
    });

    it('zmiana wydarzenia czyści koszyk i blokadę', () => {
        let state = bookingReducer(undefined, selectEventForBooking('cinema-dune'));
        state = bookingReducer(state, toggleSeat('B1'));
        expect(state.selectedSeats).toEqual(['B1']);

        state = bookingReducer(state, selectEventForBooking('concert-linkin-park'));
        expect(state.activeEventId).toBe('concert-linkin-park');
        expect(state.selectedSeats).toEqual([]);
        expect(state.lockExpiresAt).toBeNull();
    });
});

describe('authSlice', () => {
    it('logout czyści dane użytkownika i token', () => {
        const loggedInState = {
            user: { id: 'u1', name: 'Piotr', email: 'piotr@example.com' },
            token: 'fake-jwt-token',
            status: 'succeeded',
            error: '',
        };

        const state = authReducer(loggedInState, logout());
        expect(state.user).toBeNull();
        expect(state.token).toBe('');
    });
});
