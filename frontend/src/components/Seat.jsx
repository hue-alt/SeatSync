export default function Seat({
    seatId,
    isOccupied,
    isSelected,
    isVip,
    isAisle,
    onToggle,
}) {
    const classes = ['seat'];
    if (isVip) {
        classes.push('vip');
    }
    if (isAisle) {
        classes.push('aisle');
    }
    if (isOccupied) {
        classes.push('occupied');
    } else if (isSelected) {
        classes.push('selected');
    } else {
        classes.push('available');
    }

    return (
        <button
            type="button"
            className={classes.join(' ')}
            data-seat-id={seatId}
            disabled={isOccupied}
            onClick={() => onToggle && onToggle(seatId)}
        >
            {seatId}
        </button>
    );
}
