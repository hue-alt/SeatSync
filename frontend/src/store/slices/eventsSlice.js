import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export const fetchEvents = createAsyncThunk(
    'events/fetchEvents',
    async (_, thunkAPI) => {
        try {
            const response = await fetch('/api/events');
            if (!response.ok) {
                return thunkAPI.rejectWithValue('Nie udało się pobrać listy wydarzeń.');
            }
            const data = await response.json();
            return data;
        } catch {
            return thunkAPI.rejectWithValue('Błąd połączenia z serwerem.');
        }
    }
);

const eventsSlice = createSlice({
    name: 'events',
    initialState: {
        items: [],
        selectedCategory: 'Wszystkie',
        searchQuery: '',
        status: 'idle',
        error: '',
    },
    reducers: {
        setCategory(state, action) {
            state.selectedCategory = action.payload;
        },
        setSearchQuery(state, action) {
            state.searchQuery = action.payload;
        },
    },
    extraReducers(builder) {
        builder
            .addCase(fetchEvents.pending, (state) => {
                state.status = 'loading';
                state.error = '';
            })
            .addCase(fetchEvents.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.items = action.payload;
            })
            .addCase(fetchEvents.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload || 'Błąd pobierania wydarzeń.';
            });
    },
});

export const { setCategory, setSearchQuery } = eventsSlice.actions;
export default eventsSlice.reducer;
