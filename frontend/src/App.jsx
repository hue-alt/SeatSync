import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import EventBookingPage from './pages/EventBookingPage';
import AuthPage from './pages/AuthPage';
import MyBookingsPage from './pages/MyBookingsPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
    const savedToken = localStorage.getItem('seatsync_token') || '';
    let savedUser = null;
    const rawUser = localStorage.getItem('seatsync_current_user');
    if (savedToken && rawUser) {
        savedUser = JSON.parse(rawUser);
    }

    const [token, setToken] = useState(savedToken);
    const [user, setUser] = useState(savedUser);

    function handleLogin(loggedUser, newToken) {
        localStorage.setItem('seatsync_token', newToken);
        localStorage.setItem('seatsync_current_user', JSON.stringify(loggedUser));
        setToken(newToken);
        setUser(loggedUser);
    }

    function handleLogout() {
        localStorage.removeItem('seatsync_token');
        localStorage.removeItem('seatsync_current_user');
        setToken('');
        setUser(null);
    }

    return (
        <BrowserRouter>
            <Navbar user={user} onLogout={handleLogout} />
            <Routes>
                <Route path="/" element={<HomePage />} />
                <Route
                    path="/events/:id"
                    element={<EventBookingPage user={user} token={token} />}
                />
                <Route
                    path="/login"
                    element={<AuthPage onLogin={handleLogin} />}
                />
                <Route
                    path="/bookings"
                    element={
                        <ProtectedRoute user={user}>
                            <MyBookingsPage token={token} />
                        </ProtectedRoute>
                    }
                />
                <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <Footer />
        </BrowserRouter>
    );
}
