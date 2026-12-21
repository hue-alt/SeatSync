import { Link, NavLink } from 'react-router-dom';

function NavItem(props) {
    return (
        <li>
            <NavLink className="nav-link" to={props.to}>
                {props.label}
            </NavLink>
        </li>
    );
}

export default function Navbar(props) {
    let authSection;
    if (props.user) {
        authSection = (
            <>
                <span className="nav-link">{props.user.name}</span>
                <button
                    type="button"
                    className="nav-link"
                    style={{
                        backgroundColor: 'transparent',
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                    }}
                    onClick={props.onLogout} //logout function soon be implemented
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
                <a className="nav-link" href="#kontakt">
                    Kontakt
                </a>
                {authSection}
            </div>
        </header>
    );
}
