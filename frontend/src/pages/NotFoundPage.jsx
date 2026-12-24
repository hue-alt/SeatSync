import { Link } from 'react-router-dom';

export default function NotFoundPage() {
    return (
        <main className="home">
            <section className="intro">
                <p className="badge">404</p>
                <h1 className="title">Nie znaleziono strony</h1>
                <p>Przepraszamy, ale żądana strona nie została znaleziona.</p>
                <Link className="link" to="/">
                    ← Wróć do repertuaru
                </Link>
            </section>
        </main>
    );
}
