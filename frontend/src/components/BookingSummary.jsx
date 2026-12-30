import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import { setTicketType } from '../store/slices/bookingSlice';
import { calculateSeatPrice, calculateTotalPrice } from '../utils/pricing';
import ReservationTimer from './ReservationTimer';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function BuyerForm({ user, disabled, onSubmitBooking }) {
    const [customName, setCustomName] = useState(null);
    const [customEmail, setCustomEmail] = useState(null);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [formError, setFormError] = useState('');

    const buyerName = customName !== null ? customName : user.name || '';
    const buyerEmail = customEmail !== null ? customEmail : user.email || '';

    function handleSubmit(e) {
        e.preventDefault();
        setFormError('');

        if (!buyerName.trim() || !buyerEmail.trim()) {
            setFormError('Podaj imię i nazwisko oraz adres e-mail.');
            return;
        }
        if (!EMAIL_PATTERN.test(buyerEmail.trim())) {
            setFormError('Podaj poprawny adres e-mail.');
            return;
        }
        if (!termsAccepted) {
            setFormError('Zaakceptuj regulamin zakupu biletów.');
            return;
        }

        onSubmitBooking({
            customerName: buyerName.trim(),
            customerEmail: buyerEmail.trim(),
        });
    }

    return (
        <form className="form" noValidate onSubmit={handleSubmit}>
            <div className="field">
                <label htmlFor="name">Imię i nazwisko:</label>
                <input
                    className="input"
                    type="text"
                    id="name"
                    name="name"
                    value={buyerName}
                    onChange={(e) => setCustomName(e.target.value)}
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
                    onChange={(e) => setCustomEmail(e.target.value)}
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
            <button className="button" type="submit" disabled={disabled}>
                Zarezerwuj miejsca
            </button>
            {formError && <p className="booking-message" role="alert">{formError}</p>}
        </form>
    );
}

export default function BookingSummary({ event, onSubmitBooking }) {
    const dispatch = useDispatch();
    const location = useLocation();
    const user = useSelector((state) => state.auth.user);
    const selectedSeats = useSelector((state) => state.booking.selectedSeats);
    const ticketType = useSelector((state) => state.booking.ticketType);
    const lockExpiresAt = useSelector((state) => state.booking.lockExpiresAt);
    const submitStatus = useSelector((state) => state.booking.submitStatus);

    const totalPrice = calculateTotalPrice(event, selectedSeats, ticketType);
    const isSubmitting = submitStatus === 'loading';

    return (
        <aside className="summary">
            <h2>Podsumowanie rezerwacji</h2>
            <p>Wydarzenie: {event.title}</p>
            {lockExpiresAt && <ReservationTimer />}
            <h3>Wybrane miejsca</h3>
            <ul className="seat-list">
                {selectedSeats.length === 0 ? (
                    <li>Brak wybranych miejsc</li>
                ) : (
                    selectedSeats.map((seatId) => {
                        const row = seatId.replace(/\d+$/, '');
                        const col = seatId.replace(/^[A-Za-z]+/, '');
                        const seatPrice = calculateSeatPrice(event, seatId, ticketType);
                        return (
                            <li key={seatId}>
                                Rząd {row}, miejsce {col} — {seatPrice} zł
                            </li>
                        );
                    })
                )}
            </ul>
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
            {user ? (
                <>
                    <p>
                        Zalogowano jako {user.name} ({user.email}).
                    </p>
                    <BuyerForm
                        key={user.id}
                        user={user}
                        disabled={selectedSeats.length === 0 || isSubmitting}
                        onSubmitBooking={onSubmitBooking}
                    />
                </>
            ) : (
                <p>
                    Rezerwujesz jako gość -{' '}
                    <Link className="link" to="/login" state={{ from: location }}>
                        zaloguj się
                    </Link>
                    , aby podać dane i potwierdzić bilety. Wybrane miejsca zostaną zachowane.
                </p>
            )}
        </aside>
    );
}
