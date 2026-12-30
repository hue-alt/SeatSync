import { describe, expect, it } from 'vitest';
import { calculateTotalPrice } from './pricing';

const sampleEvent = { basePrice: 40, vipSurcharge: 20, vipRows: ['D'] };

describe('calculateTotalPrice', () => {
    it('zwraca 0 dla pustej tablicy miejsc', () => {
        expect(calculateTotalPrice(sampleEvent, [], 'normal')).toBe(0);
    });

    it('sumuje ceny zwykłych biletów', () => {
        expect(calculateTotalPrice(sampleEvent, ['A1', 'B2'], 'normal')).toBe(80);
    });

    it('dolicza dopłatę za rząd VIP', () => {
        expect(calculateTotalPrice(sampleEvent, ['A1', 'D1'], 'normal')).toBe(100);
    });

    it('nalicza zniżkę 30% dla biletu ulgowego', () => {
        expect(calculateTotalPrice(sampleEvent, ['A1', 'D1'], 'student')).toBe(70);
    });
});
