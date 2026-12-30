export function calculateSeatPrice(event, seatId, ticketType) {
    const row = String(seatId).replace(/\d+$/, '');
    let price = event.basePrice;

    if (event.vipRows.includes(row)) {
        price += event.vipSurcharge;
    }
    if (ticketType === 'student') {
        price *= 0.7;
    }

    return Math.round(price * 100) / 100;
}

export function calculateTotalPrice(event, seats, ticketType) {
    if (!Array.isArray(seats) || seats.length === 0) {
        return 0;
    }

    const total = seats.reduce(
        (sum, seatId) => sum + calculateSeatPrice(event, seatId, ticketType), 0);

    return Math.round(total * 100) / 100;
}
