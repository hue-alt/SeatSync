import { useState } from 'react';
import { Link } from 'react-router-dom';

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
    let initialName = '';
    let initialEmail = '';
    if (props.user) {
        initialName = props.user.name;
        initialEmail = props.user.email;
    }

    const [buyerName, setBuyerName] = useState(initialName);
    const [buyerEmail, setBuyerEmail] = useState(initialEmail);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [formError, setFormError] = useState('');

    const seatItems = [];
    let totalPrice = 0;

    if (props.selectedSeats.length === 0) {
        seatItems.push(<li key="empty">Brak wybranych miejsc</li>);
    } else {
        for (let i = 0; i < props.selectedSeats.length; i++) {
            const seatId = props.selectedSeats[i];
            const row = seatId[0];
            const col = seatId.slice(1);
            const seatPrice = calculateSeatPrice(props.event, seatId, props.ticketType);

            totalPrice = totalPrice + seatPrice;
            seatItems.push(
                <li key={seatId}>
                    Rząd {row}, miejsce {col} — {seatPrice} zł
                </li>
            );
        }
        totalPrice = Math.round(totalPrice * 100) / 100;
    }

    let authBlock;
    if (props.user) {
        authBlock = (
            <p>
                Zalogowano jako {props.user.name} ({props.user.email}).
            </p>
        );
    } else {
        authBlock = (
            <p>
                Rezerwujesz jako gość -{' '}
                <Link className="link" to="/login">
                    zaloguj się
                </Link>
                , aby potwierdzić bilety.
            </p>
        );
    }

    function handleSubmit(e) {
        e.preventDefault();
        setFormError('');

        if (!props.user) {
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

    let messageText = formError;
    if (!messageText && props.error) {
        messageText = props.error;
    }

    let messageElement = null;
    if (messageText) {
        messageElement = <p className="booking-message">{messageText}</p>;
    }

    return (
        <aside className="summary">
            <h2>Podsumowanie rezerwacji</h2>
            <p>Wydarzenie: {props.event.title}</p>
            <h3>Wybrane miejsca</h3>
            <ul className="seat-list">{seatItems}</ul>
            <div className="field">
                <label htmlFor="ticket-type">Typ biletu:</label>
                <select
                    className="input"
                    id="ticket-type"
                    name="ticketType"
                    value={props.ticketType}
                    onChange={(e) => props.onTicketTypeChange(e.target.value)}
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
                    disabled={props.selectedSeats.length === 0 || props.submitting}
                >
                    Zarezerwuj miejsca
                </button>
                {messageElement}
            </form>
        </aside>
    );
}
