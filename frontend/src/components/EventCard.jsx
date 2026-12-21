import { Link } from 'react-router-dom';

export default function EventCard(props) {
    return (
        <article className="card">
            <h3>{props.event.title}</h3>
            <p className="badge">Kategoria: {props.event.category}</p>
            <p>Data: {new Date(props.event.date).toLocaleString()}</p>
            <p>Miejsce: {props.event.venue}</p>
            <p className="price">Cena: {props.event.basePrice} zł</p>
            <Link className="card-link" to={`/events/${props.event.id}`}>
                Wybierz miejsca
            </Link>
        </article>
    );
}


