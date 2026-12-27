import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

const savedToken = localStorage.getItem('seatsync_token') || '';
let savedUser = null;
const rawUser = localStorage.getItem('seatsync_current_user');
if (savedToken && rawUser) {
    try {
        savedUser = JSON.parse(rawUser);
    } catch {
        savedUser = null;
    }
}

export const loginUser = createAsyncThunk(
    'auth/loginUser',
    async (credentials, thunkAPI) => {
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(credentials),
            });
            const data = await response.json();
            if (!response.ok) {
                return thunkAPI.rejectWithValue(
                    data.error || 'Nieprawidłowy adres e-mail lub hasło.'
                );
            }
            localStorage.setItem('seatsync_token', data.token);
            localStorage.setItem('seatsync_current_user', JSON.stringify(data.user));
            return data;
        } catch {
            return thunkAPI.rejectWithValue('Nie udało się połączyć z serwerem.');
        }
    }
);

export const registerUser = createAsyncThunk(
    'auth/registerUser',
    async (formData, thunkAPI) => {
        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });
            const data = await response.json();
            if (!response.ok) {
                return thunkAPI.rejectWithValue(
                    data.error || 'Nie udało się założyć konta.'
                );
            }
            localStorage.setItem('seatsync_token', data.token);
            localStorage.setItem('seatsync_current_user', JSON.stringify(data.user));
            return data;
        } catch {
            return thunkAPI.rejectWithValue('Nie udało się połączyć z serwerem.');
        }
    }
);

export const fetchCurrentUser = createAsyncThunk(
    'auth/fetchCurrentUser',
    async (_, thunkAPI) => {
        const state = thunkAPI.getState();
        const token = state.auth.token;
        if (!token) {
            return thunkAPI.rejectWithValue('Brak tokena.');
        }
        try {
            const response = await fetch('/api/auth/me', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            if (!response.ok) {
                localStorage.removeItem('seatsync_token');
                localStorage.removeItem('seatsync_current_user');
                return thunkAPI.rejectWithValue('Sesja wygasła.');
            }
            const data = await response.json();
            localStorage.setItem('seatsync_current_user', JSON.stringify(data.user));
            return data.user;
        } catch {
            return thunkAPI.rejectWithValue('Błąd połączenia z serwerem.');
        }
    }
);

const authSlice = createSlice({
    name: 'auth',
    initialState: {
        user: savedUser,
        token: savedToken,
        status: 'idle',
        error: '',
    },
    reducers: {
        logout(state) {
            localStorage.removeItem('seatsync_token');
            localStorage.removeItem('seatsync_current_user');
            state.user = null;
            state.token = '';
            state.status = 'idle';
            state.error = '';
        },
    },
    extraReducers(builder) {
        builder
            .addCase(loginUser.pending, (state) => {
                state.status = 'loading';
                state.error = '';
            })
            .addCase(loginUser.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.token = action.payload.token;
                state.user = action.payload.user;
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload || 'Błąd logowania.';
            })
            .addCase(registerUser.pending, (state) => {
                state.status = 'loading';
                state.error = '';
            })
            .addCase(registerUser.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.token = action.payload.token;
                state.user = action.payload.user;
            })
            .addCase(registerUser.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload || 'Błąd rejestracji.';
            })
            .addCase(fetchCurrentUser.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.user = action.payload;
            })
            .addCase(fetchCurrentUser.rejected, (state) => {
                if (!localStorage.getItem('seatsync_token')) {
                    state.user = null;
                    state.token = '';
                }
            });
    },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
