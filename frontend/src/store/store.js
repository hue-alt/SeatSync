import { configureStore } from '@reduxjs/toolkit';
import eventsReducer from './slices/eventsSlice.js';
import authReducer from './slices/authSlice.js';
import bookingReducer from './slices/bookingSlice.js';

export const store = configureStore({
    reducer: {
        events: eventsReducer,
        auth: authReducer,
        booking: bookingReducer,
    },
});
