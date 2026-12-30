import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import authReducer from '../store/slices/authSlice';
import bookingReducer from '../store/slices/bookingSlice';
import BookingSummary from './BookingSummary';

const sampleEvent = { id: 'cinema-dune', title: 'Diuna: Część Druga (IMAX)', basePrice: 40, vipSurcharge: 20, vipRows: ['D'] };

function createTestStore(selectedSeats) {
    return configureStore({
        reducer: { auth: authReducer, booking: bookingReducer },
        preloadedState: {
            auth: { user: null, token: '', status: 'idle', error: '' },
            booking: {
                activeEventId: 'cinema-dune',
                selectedSeats: selectedSeats,
                ticketType: 'normal',
                lockExpiresAt: null,
                submitStatus: 'idle',
                notification: null,
            },
        },
    });
}

describe('BookingSummary', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('wyłącza przycisk potwierdzenia, gdy nie wybrano miejsc', () => {
        const store = createTestStore([]);
        render(<Provider store={store}><MemoryRouter><BookingSummary event={sampleEvent} onSubmitBooking={vi.fn()} /></MemoryRouter></Provider>);

        const button = screen.getByRole('button', { name: 'Zarezerwuj miejsca' });
        expect(button).toBeDisabled();
    });

    it('pokazuje niezalogowanemu link do logowania i nie wywołuje fetch przy kliknięciu', async () => {
        const user = userEvent.setup();
        const store = createTestStore(['A1']);
        const onSubmitBooking = vi.fn();
        const fetchSpy = vi.spyOn(globalThis, 'fetch');

        render(<Provider store={store}><MemoryRouter><BookingSummary event={sampleEvent} onSubmitBooking={onSubmitBooking} /></MemoryRouter></Provider>);

        expect(screen.getByRole('link', { name: 'zaloguj się' })).toHaveAttribute('href', '/login');

        const button = screen.getByRole('button', { name: 'Zarezerwuj miejsca' });
        expect(button).not.toBeDisabled();

        await user.click(button);
        expect(onSubmitBooking).toHaveBeenCalledTimes(1);
        expect(fetchSpy).not.toHaveBeenCalled();
    });
});
