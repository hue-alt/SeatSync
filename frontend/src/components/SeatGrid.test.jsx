import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { describe, expect, it } from 'vitest';
import bookingReducer, { toggleSeat } from '../store/slices/bookingSlice';
import SeatGrid from './SeatGrid';

const sampleEvent = {
    id: 'cinema-dune',
    title: 'Diuna: Część Druga (IMAX)',
    rows: ['A', 'B'],
    cols: 3,
    vipRows: ['B'],
    occupiedSeats: ['A2'],
};

function SeatGridWithStore(props) {
    const dispatch = useDispatch();
    const selectedSeats = useSelector((state) => state.booking.selectedSeats);

    return <SeatGrid event={props.event} selectedSeats={selectedSeats} onToggleSeat={(seatId) => dispatch(toggleSeat(seatId))} />;
}

describe('SeatGrid', () => {
    it('blokuje zajęte miejsca (disabled) i wybiera wolne po kliknięciu', async () => {
        const user = userEvent.setup();
        const store = configureStore({ reducer: { booking: bookingReducer } });

        render(<Provider store={store}><SeatGridWithStore event={sampleEvent} /></Provider>);

        const occupiedSeat = screen.getByRole('button', { name: 'A2' });
        const freeSeat = screen.getByRole('button', { name: 'A1' });

        expect(occupiedSeat).toBeDisabled();
        await user.click(occupiedSeat);
        expect(store.getState().booking.selectedSeats).toEqual([]);

        await user.click(freeSeat);
        expect(store.getState().booking.selectedSeats).toEqual(['A1']);
    });
});
