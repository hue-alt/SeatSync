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

function createTestStore(selectedSeats, user = null) {
    return configureStore({
        reducer: { auth: authReducer, booking: bookingReducer },
        preloadedState: {
            auth: { user, token: user ? 'fake-token' : '', status: 'idle', error: '' },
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
        const loggedUser = { id: 'u1', name: 'Jan Kowalski', email: 'jan@example.com' };
        const store = createTestStore([], loggedUser);
        render(<Provider store={store}><MemoryRouter><BookingSummary event={sampleEvent} onSubmitBooking={vi.fn()} /></MemoryRouter></Provider>);

        const button = screen.getByRole('button', { name: 'Zarezerwuj miejsca' });
        expect(button).toBeDisabled();
    });

    it('ukrywa formularz i przycisk niezalogowanemu oraz pokazuje link do logowania', () => {
        const store = createTestStore(['A1']);
        const fetchSpy = vi.spyOn(globalThis, 'fetch');

        render(<Provider store={store}><MemoryRouter><BookingSummary event={sampleEvent} onSubmitBooking={vi.fn()} /></MemoryRouter></Provider>);

        expect(screen.getByRole('link', { name: 'zaloguj się' })).toHaveAttribute('href', '/login');
        expect(screen.queryByLabelText('Imię i nazwisko:')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Zaloguj się|Zarezerwuj/i })).not.toBeInTheDocument();
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('waliduje format e-maila dla zalogowanego użytkownika po stronie klienta', async () => {
        const user = userEvent.setup();
        const loggedUser = { id: 'u1', name: 'Jan Kowalski', email: 'jan@example.com' };
        const store = createTestStore(['A1'], loggedUser);
        const onSubmitBooking = vi.fn();

        render(<Provider store={store}><MemoryRouter><BookingSummary event={sampleEvent} onSubmitBooking={onSubmitBooking} /></MemoryRouter></Provider>);

        const emailInput = screen.getByLabelText('Adres e-mail:');
        await user.clear(emailInput);
        await user.type(emailInput, 'nieprawidlowy-email');
        await user.click(screen.getByLabelText('Akceptuję regulamin zakupu biletów'));
        await user.click(screen.getByRole('button', { name: 'Zarezerwuj miejsca' }));

        expect(screen.getByRole('alert')).toHaveTextContent('Podaj poprawny adres e-mail.');
        expect(onSubmitBooking).not.toHaveBeenCalled();
    });
});
