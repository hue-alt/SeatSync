export function calculateSeatPrice(event, seatId, ticketType) {
    const row = seatId[0];
    let price = event.basePrice;

    if (event.vipRows.includes(row)) {
        price = price + event.vipSurcharge;
    }
    if (ticketType === 'student') {
        price = price * 0.7;
    }

    return Math.round(price * 100) / 100;
}

export function calculateTotalPrice(event, seats, ticketType) {
    if (!Array.isArray(seats) || seats.length === 0) {
        return 0;
    }

    let total = 0;
    for (let i = 0; i < seats.length; i++) {
        total = total + calculateSeatPrice(event, seats[i], ticketType);
    }

    return Math.round(total * 100) / 100;
}
