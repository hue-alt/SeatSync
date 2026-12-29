import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import EventCard from '../components/EventCard';
import {
    fetchEvents,
    setCategory,
    setSearchQuery,
} from '../store/slices/eventsSlice';

const CATEGORY_FILTERS = [
    { label: 'Wszystkie', value: 'Wszystkie' },
    { label: 'Filmy', value: 'Kino' },
    { label: 'Koncerty', value: 'Koncert' },
    { label: 'Stand-up', value: 'Stand-up' },
    { label: 'Teatr', value: 'Teatr' },
];

export default function HomePage() {
    const dispatch = useDispatch();
    const events = useSelector((state) => state.events.items);
    const status = useSelector((state) => state.events.status);
    const error = useSelector((state) => state.events.error);
    const selectedCategory = useSelector((state) => state.events.selectedCategory);
    const searchQuery = useSelector((state) => state.events.searchQuery);

    useEffect(() => {
        dispatch(fetchEvents());
    }, [dispatch]);

    const filterButtons = [];
    for (let i = 0; i < CATEGORY_FILTERS.length; i++) {
        const filter = CATEGORY_FILTERS[i];
        let buttonStyle = {};
        if (selectedCategory === filter.value) {
            buttonStyle = { color: 'var(--accent-color)', textDecoration: 'underline' };
        }
        filterButtons.push(
            <button
                key={filter.value}
                className="filter-button"
                type="button"
                style={buttonStyle}
                onClick={() => dispatch(setCategory(filter.value))}
            >
                {filter.label}
            </button>
        );
    }

    const searchLower = searchQuery.trim().toLowerCase();
    const cardElements = [];
    for (let i = 0; i < events.length; i++) {
        const event = events[i];
        const matchesCategory =
            selectedCategory === 'Wszystkie' || event.category === selectedCategory;
        const matchesSearch =
            searchLower === '' ||
            event.title.toLowerCase().includes(searchLower) ||
            event.category.toLowerCase().includes(searchLower) ||
            event.venue.toLowerCase().includes(searchLower);

        if (matchesCategory && matchesSearch) {
            cardElements.push(<EventCard key={event.id} event={event} />);
        }
    }

    let eventsContent;
    if (status === 'loading' && events.length === 0) {
        eventsContent = <p>Ładowanie wydarzeń...</p>;
    } else if (status === 'failed') {
        eventsContent = <p>{error}</p>;
    } else if (cardElements.length === 0) {
        eventsContent = <p>Brak wydarzeń spełniających kryteria.</p>;
    } else {
        eventsContent = <div className="events-list">{cardElements}</div>;
    }

    return (
        <main className="home">
            <section className="intro">
                <h1 className="title">SeatSync — Zarezerwuj najlepsze miejsca w mieście</h1>
                <p>
                    Przeglądaj aktualny repertuar kina, koncertów, stand-upów i teatru, sprawdzaj
                    wolne fotele na żywo i rezerwuj bilety w kilka chwil.
                </p>
                <div className="filters">{filterButtons}</div>
                <div className="search">
                    <label htmlFor="search">Szukaj:</label>
                    <input
                        className="input"
                        type="search"
                        id="search"
                        name="search"
                        placeholder="Wpisz tytuł wydarzenia"
                        value={searchQuery}
                        onChange={(e) => dispatch(setSearchQuery(e.target.value))}
                    />
                </div>
            </section>
            <section className="events">{eventsContent}</section>
        </main>
    );
}
