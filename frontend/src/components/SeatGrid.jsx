import Seat from './Seat';

export default function SeatGrid(props) {
    const rowElements = [];

    for (let i = 0; i < props.event.rows.length; i++) {
        const row = props.event.rows[i];
        const isVipRow = props.event.vipRows.includes(row);
        const seatElements = [];

        for (let j = 1; j <= props.event.cols; j++) {
            const seatId = `${row}${j}`;
            const isOccupied = props.event.occupiedSeats.includes(seatId);
            const isSelected = props.selectedSeats.includes(seatId);
            seatElements.push(
                <Seat
                    key={seatId}
                    seatId={seatId}
                    isOccupied={isOccupied}
                    isSelected={isSelected}
                    isVip={isVipRow}
                    onToggle={props.onToggleSeat}
                />
            );
        }

        let labelText = `Rząd ${row}`;
        let labelStyle = {};
        if (isVipRow) {
            labelText = `Rząd ${row} (VIP)`;
            labelStyle = { color: 'var(--vip-border)', fontWeight: 700 };
        }

        rowElements.push(
            <div
                key={row}
                className="row"
                style={{ gridTemplateColumns: `110px repeat(${props.event.cols}, auto)` }}
            >
                <span className="row-label" style={labelStyle}>
                    {labelText}
                </span>
                {seatElements}
            </div>
        );
    }

    return (
        <section className="hall">
            <h1 className="title">Wybierz miejsca</h1>
            <p className="subtitle">
                Wybierz swoje miejsca na wydarzenie "{props.event.title}"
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
            <div className="seats">{rowElements}</div>
        </section>
    );
}
