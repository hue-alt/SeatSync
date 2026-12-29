import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import NotificationBanner from './components/NotificationBanner';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import EventBookingPage from './pages/EventBookingPage';
import AuthPage from './pages/AuthPage';
import MyBookingsPage from './pages/MyBookingsPage';
import NotFoundPage from './pages/NotFoundPage';
import { fetchCurrentUser } from './store/slices/authSlice';

export default function App() {
    const dispatch = useDispatch();
    const token = useSelector((state) => state.auth.token);

    useEffect(() => {
        if (token) {
            dispatch(fetchCurrentUser());
        }
    }, [token, dispatch]);

    return (
        <BrowserRouter>
            <Navbar />
            <NotificationBanner />
            <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/events/:id" element={<EventBookingPage />} />
                <Route path="/login" element={<AuthPage />} />
                <Route
                    path="/bookings"
                    element={
                        <ProtectedRoute>
                            <MyBookingsPage />
                        </ProtectedRoute>
                    }
                />
                <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <Footer />
        </BrowserRouter>
    );
}
