const cinemaData = {
    id: 'cinema-dune',
    title: 'Diuna: Część Druga (IMAX)',
    category: 'Kino',
    date: '2026-11-28T19:30:00',
    venue: 'Sala IMAX #1',
    basePrice: 42,
    vipSurcharge: 18,
    rows: ['A', 'B', 'C', 'D'],
    cols: 6,
    vipRows: ['D'],
    occupiedSeats: ['C3', 'D4'],
};

const concertData = {
    id: 'concert-linkin-park',
    title: 'Linkin Park',
    category: 'Koncert',
    date: '2026-12-15T20:00:00',
    venue: 'Sala koncertowa #1',
    basePrice: 89,
    vipSurcharge: 50,
    rows: ['A', 'B', 'C', 'D', 'E'],
    cols: 10,
    vipRows: ['E'],
    occupiedSeats: ['A1', 'B2', 'C3', 'D4', 'E5'],
};

const standupData = {
    id: 'standup-kowalski',
    title: 'Janusz Kowalski',
    category: 'Stand-up',
    date: '2026-12-20T19:00:00',
    venue: 'Comedy Club #1',
    basePrice: 59,
    vipSurcharge: 25,
    rows: ['A', 'B', 'C', 'D'],
    cols: 5,
    vipRows: ['D'],
    occupiedSeats: ['A1', 'B2', 'C3', 'D4'],
};

const theaterData = {
    id: 'theater-wielki',
    title: 'Teatr Wielki',
    category: 'Teatr',
    date: '2026-12-25T18:30:00',
    venue: 'Sala teatralna #1',
    basePrice: 79,
    vipSurcharge: 30,
    rows: ['A', 'B', 'C', 'D', 'E'],
    cols: 8,
    vipRows: ['E'],
    occupiedSeats: ['A1', 'B2', 'C3', 'D4', 'E5'],
};

const eventsData = [
    cinemaData,
    concertData,
    standupData,
    theaterData,
];
