import Seat from './Seat';

export default function SeatGrid({ event, selectedSeats, onToggleSeat }) {
    const columns = Array.from({ length: event.cols }, (_, index) => index + 1);
    const aisleAfterCol = Math.floor(event.cols / 2);

    return (
        <section className="hall">
            <h1 className="title">Wybierz miejsca</h1>
            <p className="subtitle">
                Wybierz swoje miejsca na wydarzenie "{event.title}"
            </p>
            <ul className="legend">
                <li className="free">Wolne</li>
                <li className="selected">
                    <span className="legend-slash" aria-hidden="true">/</span>
                    <span className="legend-vip-selected" aria-hidden="true"></span>
                    Wybrane
                </li>
                <li className="occupied">Zajęte</li>
                <li className="vip">VIP</li>
            </ul>
            <div className="screen">Ekran / Scena</div>
            <div className="seats-scroll">
                <div className="seats" style={{ '--cols': event.cols }}>
                    {event.rows.map((row) => {
                        const isVipRow = event.vipRows.includes(row);
                        return (
                            <div key={row} className="row">
                                <span className={isVipRow ? 'row-label vip' : 'row-label'}>
                                    {isVipRow ? `Rząd ${row} (VIP)` : `Rząd ${row}`}
                                </span>
                                {columns.map((col) => {
                                    const seatId = `${row}${col}`;
                                    return (
                                        <Seat
                                            key={seatId}
                                            seatId={seatId}
                                            isOccupied={event.occupiedSeats.includes(seatId)}
                                            isSelected={selectedSeats.includes(seatId)}
                                            isVip={isVipRow}
                                            isAisle={event.cols >= 4 && col === aisleAfterCol}
                                            onToggle={onToggleSeat}
                                        />
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
