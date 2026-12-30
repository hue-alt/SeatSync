import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

const LOCK_DURATION_MS = 5 * 60 * 1000;

export const submitBooking = createAsyncThunk(
    'booking/submitBooking',
    async (payload, thunkAPI) => {
        const eventId = typeof payload === 'string' ? payload : payload.eventId;
        const customerName = typeof payload === 'object' && payload ? payload.customerName : undefined;
        const customerEmail = typeof payload === 'object' && payload ? payload.customerEmail : undefined;

        const state = thunkAPI.getState();
        const token = state.auth.token;
        const seats = state.booking.selectedSeats;
        const ticketType = state.booking.ticketType;

        if (!token) {
            return thunkAPI.rejectWithValue({
                status: 401,
                message: 'Zaloguj się, aby potwierdzić rezerwację.',
            });
        }

        try {
            const response = await fetch('/api/bookings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    eventId,
                    seats,
                    ticketType,
                    customerName,
                    customerEmail,
                }),
            });

            const data = await response.json();

            if (response.status === 401) {
                return thunkAPI.rejectWithValue({
                    status: 401,
                    message: 'Sesja wygasła. Zaloguj się ponownie.',
                });
            }

            if (response.status === 409) {
                return thunkAPI.rejectWithValue({
                    status: 409,
                    message: 'Wybrane miejsca zostały już zajęte. Odświeżono mapę sali.',
                });
            }

            if (!response.ok) {
                return thunkAPI.rejectWithValue({
                    status: response.status,
                    message: data.error || 'Nie udało się potwierdzić rezerwacji.',
                });
            }

            return data.booking;
        } catch {
            return thunkAPI.rejectWithValue({
                status: 0,
                message: 'Błąd połączenia z serwerem.',
            });
        }
    }
);

const bookingSlice = createSlice({
    name: 'booking',
    initialState: {
        activeEventId: null,
        selectedSeats: [],
        ticketType: 'normal',
        lockExpiresAt: null,
        submitStatus: 'idle',
        notification: null,
    },
    reducers: {
        selectEventForBooking(state, action) {
            if (state.activeEventId !== action.payload) {
                state.activeEventId = action.payload;
                state.selectedSeats = [];
                state.ticketType = 'normal';
                state.lockExpiresAt = null;
                state.notification = null;
            }
        },
        toggleSeat(state, action) {
            const seatId = action.payload;
            state.notification = null;
            if (state.selectedSeats.includes(seatId)) {
                state.selectedSeats = state.selectedSeats.filter((id) => id !== seatId);
                if (state.selectedSeats.length === 0) {
                    state.lockExpiresAt = null;
                }
            } else {
                if (state.selectedSeats.length === 0) {
                    state.lockExpiresAt = Date.now() + LOCK_DURATION_MS;
                }
                state.selectedSeats.push(seatId);
            }
        },
        removeOccupiedSeats(state, action) {
            const occupied = action.payload;
            state.selectedSeats = state.selectedSeats.filter(
                (id) => !occupied.includes(id)
            );
            if (state.selectedSeats.length === 0) {
                state.lockExpiresAt = null;
            }
        },
        setTicketType(state, action) {
            state.ticketType = action.payload;
        },
        clearSelection(state) {
            state.selectedSeats = [];
            state.lockExpiresAt = null;
        },
        showNotification(state, action) {
            state.notification = action.payload;
        },
        clearNotification(state) {
            state.notification = null;
        },
    },
    extraReducers(builder) {
        builder
            .addCase(submitBooking.pending, (state) => {
                state.submitStatus = 'loading';
                state.notification = null;
            })
            .addCase(submitBooking.fulfilled, (state, action) => {
                state.submitStatus = 'succeeded';
                state.selectedSeats = [];
                state.ticketType = 'normal';
                state.lockExpiresAt = null;
                state.notification = {
                    type: 'success',
                    message: `Rezerwacja potwierdzona! Kod biletu: ${action.payload.code}`,
                };
            })
            .addCase(submitBooking.rejected, (state, action) => {
                state.submitStatus = 'failed';
                let errorMessage = 'Nie udało się potwierdzić rezerwacji.';
                if (action.payload && action.payload.message) {
                    errorMessage = action.payload.message;
                }
                state.notification = {
                    type: 'error',
                    message: errorMessage,
                };
            });
    },
});

export const {
    selectEventForBooking,
    toggleSeat,
    removeOccupiedSeats,
    setTicketType,
    clearSelection,
    showNotification,
    clearNotification,
} = bookingSlice.actions;

export default bookingSlice.reducer;
