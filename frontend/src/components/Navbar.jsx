import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink } from 'react-router-dom';
import { logout } from '../store/slices/authSlice';
import { clearNotification } from '../store/slices/bookingSlice';

function NavItem(props) {
    return (
        <li>
            <NavLink className="nav-link" to={props.to}>
                {props.label}
            </NavLink>
        </li>
    );
}

export default function Navbar() {
    const dispatch = useDispatch();
    const user = useSelector((state) => state.auth.user);
    const selectedSeats = useSelector((state) => state.booking.selectedSeats);

    let authSection;
    if (user) {
        authSection = (
            <>
                <span className="nav-link">{user.name}</span>
                <button
                    type="button"
                    className="nav-link"
                    style={{
                        backgroundColor: 'transparent',
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                    }}
                    onClick={() => {
                        dispatch(logout());
                        dispatch(clearNotification());
                    }}
                >
                    Wyloguj
                </button>
            </>
        );
    } else {
        authSection = (
            <Link className="nav-link" to="/login">
                Logowanie
            </Link>
        );
    }

    return (
        <header className="header">
            <Link className="logo" to="/">
                <img src="/logo.jpg" alt="SeatSync" width="164" height="40" />
            </Link>
            <nav className="nav">
                <ul className="nav-list">
                    <NavItem to="/" label="Repertuar" />
                    <NavItem to="/bookings" label="Moje bilety" />
                </ul>
            </nav>
            <div className="actions">
                <span className="badge">Koszyk ({selectedSeats.length})</span>
                <a className="nav-link" href="#kontakt">
                    Kontakt
                </a>
                {authSection}
            </div>
        </header>
    );
}
