import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

export default function MyBookingsPage() {
    const token = useSelector((state) => state.auth.token);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        async function fetchBookings() {
            setLoading(true);
            setError('');
            try {
                const response = await fetch('/api/bookings', {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (!response.ok) {
                    throw new Error('Nie udało się pobrać listy biletów.');
                }

                const data = await response.json();
                setBookings(data);
            } catch (err) {
                setError(err.message || 'Błąd połączenia z serwerem.');
            } finally {
                setLoading(false);
            }
        }

        fetchBookings();
    }, [token]);

    const bookingCards = [];
    for (let i = 0; i < bookings.length; i++) {
        const booking = bookings[i];
        let ticketLabel = 'Normalny';
        if (booking.ticketType === 'student') {
            ticketLabel = 'Ulgowy (-30%)';
        }

        bookingCards.push(
            <article className="card" key={booking.id}>
                <h3>{booking.eventTitle}</h3>
                <p className="badge">Kod biletu: {booking.code}</p>
                <p>Data: {new Date(booking.date).toLocaleString()}</p>
                <p>Miejsce: {booking.venue}</p>
                <p>Nabywca: {booking.customerName} ({booking.customerEmail})</p>
                <p>Fotele: {booking.seats.join(', ')}</p>
                <p>Typ biletu: {ticketLabel}</p>
                <p className="price">Kwota: {booking.totalPrice} zł</p>
            </article>
        );
    }

    let content;
    if (loading) {
        content = <p>Ładowanie Twoich biletów...</p>;
    } else if (error) {
        content = <p>{error}</p>;
    } else if (bookingCards.length === 0) {
        content = (
            <p>
                Nie masz jeszcze żadnych rezerwacji.{' '}
                <Link className="link" to="/">
                    ← Wróć do repertuaru
                </Link>
            </p>
        );
    } else {
        content = <div className="events-list">{bookingCards}</div>;
    }

    return (
        <main className="home">
            <section className="intro">
                <h1 className="title">Moje bilety</h1>
                <p>Twoje potwierdzone rezerwacje w portalu SeatSync.</p>
            </section>
            <section className="events">{content}</section>
        </main>
    );
}
