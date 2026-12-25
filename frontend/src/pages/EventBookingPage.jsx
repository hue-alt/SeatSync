import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import SeatGrid from '../components/SeatGrid';
import BookingSummary from '../components/BookingSummary';

export default function EventBookingPage(props) {
    const params = useParams();
    const eventId = params.id;
    const navigate = useNavigate();
    const location = useLocation();

    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedSeats, setSelectedSeats] = useState([]);
    const [ticketType, setTicketType] = useState('normal');
    const [bookingError, setBookingError] = useState('');

    useEffect(() => {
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
                setSelectedSeats([]);
            } catch (err) {
                setError(err.message || 'Błąd połączenia z serwerem.');
            } finally {
                setLoading(false);
            }
        }

        fetchEvent();
    }, [eventId]);

    function handleToggleSeat(seatId) {
        setBookingError('');
        if (selectedSeats.includes(seatId)) {
            const updated = selectedSeats.filter((id) => id !== seatId);
            setSelectedSeats(updated);
        } else {
            setSelectedSeats([...selectedSeats, seatId]);
        }
    }

    async function handleSubmitBooking() {
        setBookingError('');

        if (!props.user || !props.token) {
            navigate('/login', { state: { from: location } });
            return;
        }

        try {
            const response = await fetch('/api/bookings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${props.token}`,
                },
                body: JSON.stringify({
                    eventId: event.id,
                    seats: selectedSeats,
                    ticketType: ticketType,
                }),
            });

            const data = await response.json();

            if (response.status === 401) {
                navigate('/login', { state: { from: location } });
                return;
            }

            if (response.status === 409) {
                const refreshResponse = await fetch(`/api/events/${eventId}`);
                if (refreshResponse.ok) {
                    const updatedEvent = await refreshResponse.json();
                    setEvent(updatedEvent);
                    const freeSeats = selectedSeats.filter(
                        (id) => !updatedEvent.occupiedSeats.includes(id)
                    );
                    setSelectedSeats(freeSeats);
                }
                setBookingError('Wybrane miejsca zostały już zajęte. Odświeżono mapę sali.');
                return;
            }

            if (!response.ok) {
                throw new Error(data.error || 'Nie udało się potwierdzić rezerwacji.');
            }

            setSelectedSeats([]);
            navigate('/bookings');
        } catch (err) {
            setBookingError(err.message || 'Błąd połączenia z serwerem.');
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
                selectedSeats={selectedSeats}
                ticketType={ticketType}
                onTicketTypeChange={setTicketType}
                user={props.user}
                onSubmitBooking={handleSubmitBooking}
                error={bookingError}
            />
        </main>
    );
}
