import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import { setTicketType } from '../store/slices/bookingSlice';
import ReservationTimer from './ReservationTimer';

function calculateSeatPrice(event, seatId, ticketType) {
    const row = seatId[0];
    let price = event.basePrice;

    if (event.vipRows.includes(row)) {
        price = price + event.vipSurcharge;
    }
    if (ticketType === 'student') {
        price = price * 0.7;
    }

    return Math.round(price * 100) / 100;
}

export default function BookingSummary(props) {
    const dispatch = useDispatch();
    const location = useLocation();
    const user = useSelector((state) => state.auth.user);
    const selectedSeats = useSelector((state) => state.booking.selectedSeats);
    const ticketType = useSelector((state) => state.booking.ticketType);
    const lockExpiresAt = useSelector((state) => state.booking.lockExpiresAt);
    const submitStatus = useSelector((state) => state.booking.submitStatus);

    let initialName = '';
    let initialEmail = '';
    if (user) {
        initialName = user.name;
        initialEmail = user.email;
    }

    const [buyerName, setBuyerName] = useState(initialName);
    const [buyerEmail, setBuyerEmail] = useState(initialEmail);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [formError, setFormError] = useState('');

    const seatItems = [];
    let totalPrice = 0;

    if (selectedSeats.length === 0) {
        seatItems.push(<li key="empty">Brak wybranych miejsc</li>);
    } else {
        for (let i = 0; i < selectedSeats.length; i++) {
            const seatId = selectedSeats[i];
            const row = seatId[0];
            const col = seatId.slice(1);
            const seatPrice = calculateSeatPrice(props.event, seatId, ticketType);

            totalPrice = totalPrice + seatPrice;
            seatItems.push(
                <li key={seatId}>
                    Rząd {row}, miejsce {col} — {seatPrice} zł
                </li>
            );
        }
        totalPrice = Math.round(totalPrice * 100) / 100;
    }

    let timerElement = null;
    if (lockExpiresAt) {
        timerElement = <ReservationTimer />;
    }

    let authBlock;
    if (user) {
        authBlock = (
            <p>
                Zalogowano jako {user.name} ({user.email}).
            </p>
        );
    } else {
        authBlock = (
            <p>
                Rezerwujesz jako gość -{' '}
                <Link className="link" to="/login" state={{ from: location }}>
                    zaloguj się
                </Link>
                , aby potwierdzić bilety.
            </p>
        );
    }

    function handleSubmit(e) {
        e.preventDefault();
        setFormError('');

        if (!user) {
            props.onSubmitBooking();
            return;
        }
        if (!buyerName.trim() || !buyerEmail.trim()) {
            setFormError('Podaj imię i nazwisko oraz adres e-mail.');
            return;
        }
        if (!termsAccepted) {
            setFormError('Zaakceptuj regulamin zakupu biletów.');
            return;
        }

        props.onSubmitBooking();
    }

    let errorElement = null;
    if (formError) {
        errorElement = <p className="booking-message">{formError}</p>;
    }

    const isSubmitting = submitStatus === 'loading';

    return (
        <aside className="summary">
            <h2>Podsumowanie rezerwacji</h2>
            <p>Wydarzenie: {props.event.title}</p>
            {timerElement}
            <h3>Wybrane miejsca</h3>
            <ul className="seat-list">{seatItems}</ul>
            <div className="field">
                <label htmlFor="ticket-type">Typ biletu:</label>
                <select
                    className="input"
                    id="ticket-type"
                    name="ticketType"
                    value={ticketType}
                    onChange={(e) => dispatch(setTicketType(e.target.value))}
                >
                    <option value="normal">Normalny</option>
                    <option value="student">Ulgowy (-30%)</option>
                </select>
            </div>
            <p className="total">
                Łączna cena: <strong>{totalPrice} zł</strong>
            </p>
            {authBlock}
            <form className="form" noValidate onSubmit={handleSubmit}>
                <div className="field">
                    <label htmlFor="name">Imię i nazwisko:</label>
                    <input
                        className="input"
                        type="text"
                        id="name"
                        name="name"
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        required
                    />
                </div>
                <div className="field">
                    <label htmlFor="email">Adres e-mail:</label>
                    <input
                        className="input"
                        type="email"
                        id="email"
                        name="email"
                        value={buyerEmail}
                        onChange={(e) => setBuyerEmail(e.target.value)}
                        required
                    />
                </div>
                <div className="check">
                    <input
                        type="checkbox"
                        id="terms"
                        name="terms"
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        required
                    />
                    <label htmlFor="terms">Akceptuję regulamin zakupu biletów</label>
                </div>
                <button
                    className="button"
                    type="submit"
                    disabled={selectedSeats.length === 0 || isSubmitting}
                >
                    Zarezerwuj miejsca
                </button>
                {errorElement}
            </form>
        </aside>
    );
}
