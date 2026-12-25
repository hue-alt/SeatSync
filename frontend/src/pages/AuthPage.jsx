import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function AuthPage(props) {
    const navigate = useNavigate();
    const location = useLocation();

    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [loginError, setLoginError] = useState('');

    const [registerName, setRegisterName] = useState('');
    const [registerEmail, setRegisterEmail] = useState('');
    const [registerPassword, setRegisterPassword] = useState('');
    const [registerConfirm, setRegisterConfirm] = useState('');
    const [registerError, setRegisterError] = useState('');

    function finishAuth(user, token) {
        props.onLogin(user, token);
        let redirectPath = '/';
        if (location.state && location.state.from) {
            redirectPath = location.state.from.pathname;
        }
        navigate(redirectPath);
    }

    async function handleLoginSubmit(e) {
        e.preventDefault();
        setLoginError('');

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: loginEmail.trim().toLowerCase(),
                    password: loginPassword,
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Nieprawidłowy adres e-mail lub hasło.');
            }

            finishAuth(data.user, data.token);
        } catch (err) {
            setLoginError(err.message || 'Nie udało się połączyć z serwerem.');
        }
    }

    async function handleRegisterSubmit(e) {
        e.preventDefault();
        setRegisterError('');

        if (registerPassword.length < 6) {
            setRegisterError('Hasło musi mieć co najmniej 6 znaków.');
            return;
        }
        if (registerPassword !== registerConfirm) {
            setRegisterError('Hasła nie są takie same.');
            return;
        }

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: registerName.trim(),
                    email: registerEmail.trim().toLowerCase(),
                    password: registerPassword,
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Nie udało się założyć konta.');
            }

            finishAuth(data.user, data.token);
        } catch (err) {
            setRegisterError(err.message || 'Nie udało się połączyć z serwerem.');
        }
    }

    let loginErrorElement = null;
    if (loginError) {
        loginErrorElement = <p className="login-error">{loginError}</p>;
    }

    let registerErrorElement = null;
    if (registerError) {
        registerErrorElement = <p className="register-error">{registerError}</p>;
    }

    return (
        <main className="account">
            <h1 className="title">Konto SeatSync</h1>

            <section className="panel">
                <h2>Logowanie</h2>
                <form className="form" onSubmit={handleLoginSubmit}>
                    <div className="field">
                        <label htmlFor="email">Adres e-mail:</label>
                        <input
                            className="input"
                            type="email"
                            id="email"
                            name="email"
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div className="field">
                        <label htmlFor="password">Hasło:</label>
                        <input
                            className="input"
                            type="password"
                            id="password"
                            name="password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            required
                        />
                    </div>
                    <div className="check">
                        <input type="checkbox" id="remember" name="remember" />
                        <label htmlFor="remember">Zapamiętaj mnie</label>
                    </div>
                    <button className="button" type="submit">
                        Zaloguj się
                    </button>
                    {loginErrorElement}
                </form>
                <p>
                    <a className="link" href="#register">
                        Nie masz konta? Zarejestruj się!
                    </a>
                </p>
            </section>

            <section className="panel" id="register">
                <h2>Rejestracja</h2>
                <form className="form" onSubmit={handleRegisterSubmit}>
                    <div className="field">
                        <label htmlFor="signup-name">Imię i nazwisko:</label>
                        <input
                            className="input"
                            type="text"
                            id="signup-name"
                            name="name"
                            value={registerName}
                            onChange={(e) => setRegisterName(e.target.value)}
                            required
                        />
                    </div>
                    <div className="field">
                        <label htmlFor="signup-email">Adres e-mail:</label>
                        <input
                            className="input"
                            type="email"
                            id="signup-email"
                            name="email"
                            value={registerEmail}
                            onChange={(e) => setRegisterEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div className="field">
                        <label htmlFor="new-password">Hasło:</label>
                        <input
                            className="input"
                            type="password"
                            id="new-password"
                            name="password"
                            value={registerPassword}
                            onChange={(e) => setRegisterPassword(e.target.value)}
                            required
                        />
                    </div>
                    <div className="field">
                        <label htmlFor="confirm">Powtórz hasło:</label>
                        <input
                            className="input"
                            type="password"
                            id="confirm"
                            name="confirm"
                            value={registerConfirm}
                            onChange={(e) => setRegisterConfirm(e.target.value)}
                            required
                        />
                    </div>
                    <button className="button" type="submit">
                        Załóż konto
                    </button>
                    {registerErrorElement}
                </form>
            </section>
        </main>
    );
}
