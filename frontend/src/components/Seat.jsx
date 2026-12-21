export default function Seat(props) {
    let seatClass = 'seat';
    if (props.isVip) {
        seatClass += ' vip';
    }
    if (props.isOccupied) {
        seatClass += ' occupied';
    } else if (props.isSelected) {
        seatClass += ' selected';
    } else {
        seatClass += ' available';
    }

    let seatStyle = {};
    if (props.isSelected && props.isVip) {
        seatStyle = {
            backgroundColor: 'var(--vip-border)',
            borderColor: 'var(--vip-text)',
            color: '#ffffff',
        };
    }

    return (
        <button
            type="button"
            className={seatClass}
            style={seatStyle}
            data-seat-id={props.seatId}
            disabled={props.isOccupied}
            onClick={() => props.onToggle && props.onToggle(props.seatId)}
        >
            {props.seatId}
        </button>
    );
}
