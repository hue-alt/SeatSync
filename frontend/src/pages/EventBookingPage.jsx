import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import BookingSummary from '../components/BookingSummary';
import SeatGrid from '../components/SeatGrid';
import { logout } from '../store/slices/authSlice';
import {
    removeOccupiedSeats,
    selectEventForBooking,
    submitBooking,
    toggleSeat,
} from '../store/slices/bookingSlice';

export default function EventBookingPage() {
    const { id: eventId } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const user = useSelector((state) => state.auth.user);
    const selectedSeats = useSelector((state) => state.booking.selectedSeats);

    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        dispatch(selectEventForBooking(eventId));

        async function fetchEvent() {
            setLoading(true);
            setError('');
            try {
                const response = await fetch(`/api/events/${eventId}`);
                if (!response.ok) {
                    throw new Error('Nie znaleziono wybranego wydarzenia.');
                }
                const data = await response.json();
                setEvent(data);
                dispatch(removeOccupiedSeats(data.occupiedSeats));
            } catch (err) {
                setError(err.message || 'Błąd połączenia z serwerem.');
            } finally {
                setLoading(false);
            }
        }

        fetchEvent();
    }, [eventId, dispatch]);

    function handleToggleSeat(seatId) {
        dispatch(toggleSeat(seatId));
    }

    async function handleSubmitBooking(customerDetails = {}) {
        if (!user) {
            navigate('/login', { state: { from: location } });
            return;
        }

        const result = await dispatch(
            submitBooking({
                eventId: event.id,
                customerName: customerDetails.customerName,
                customerEmail: customerDetails.customerEmail,
            })
        );

        if (submitBooking.fulfilled.match(result)) {
            navigate('/bookings');
            return;
        }

        if (result.payload && result.payload.status === 401) {
            dispatch(logout());
            navigate('/login', { state: { from: location } });
            return;
        }

        if (result.payload && result.payload.status === 409) {
            const refreshResponse = await fetch(`/api/events/${eventId}`);
            if (refreshResponse.ok) {
                const updatedEvent = await refreshResponse.json();
                setEvent(updatedEvent);
                dispatch(removeOccupiedSeats(updatedEvent.occupiedSeats));
            }
        }
    }

    if (loading) {
        return (
            <main className="home">
                <p>Ładowanie sali...</p>
            </main>
        );
    }

    if (error || !event) {
        return (
            <main className="home">
                <p>{error || 'Nie znaleziono wybranego wydarzenia.'}</p>
                <Link className="back-link" to="/">
                    Powrót do repertuaru
                </Link>
            </main>
        );
    }

    return (
        <main className="booking">
            <Link className="back-link" to="/">
                Powrót do repertuaru
            </Link>
            <SeatGrid
                event={event}
                selectedSeats={selectedSeats}
                onToggleSeat={handleToggleSeat}
            />
            <BookingSummary
                event={event}
                onSubmitBooking={handleSubmitBooking}
            />
        </main>
    );
}
