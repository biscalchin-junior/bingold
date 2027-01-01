import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  cardLayout,
  cardLink,
  cardRejection,
  cardsAfterNewRound,
  checkDigitalCard,
  createRelease,
  FREE_CELL,
} from '../Cards';

const release = (size: number, quantity = 1, max = 75) =>
  createRelease({ quantity, size, min: 1, max, round: 3, name: ' Vovó ~ Ana ', existing: [] });

describe('cartelas digitais', () => {
  it('sorteia a quantidade configurada, sem repetir, dentro da faixa e com códigos diferentes', () => {
    const cards = release(15, 6, 90);
    expect(new Set(cards.map((c) => c.code)).size).toBe(6);
    for (const card of cards) {
      expect(new Set(card.numbers).size).toBe(15);
      expect(card.numbers.every((n) => n >= 1 && n <= 90)).toBe(true);
      expect(card.releaseId).toBe(cards[0].code);
    }
  });

  it('monta 5 colunas, com centro livre só na cartela de 24', () => {
    const numbers = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
    expect(cardLayout(numbers(24))[12]).toBe(FREE_CELL);
    expect(cardLayout(numbers(25))).not.toContain(FREE_CELL);
    expect(cardLayout(numbers(15))).toHaveLength(15);
    expect(cardLayout(numbers(30))).toHaveLength(30);
    expect(cardLayout(numbers(7)).filter((v) => v > 0)).toHaveLength(7);
  });

  it('reconhece linha, coluna e cartela cheia', () => {
    const [card] = release(24);
    const cells = cardLayout(card.numbers);
    const row = cells.slice(10, 15).filter((v) => v > 0);
    const column = cells.filter((_, i) => i % 5 === 0);
    expect(checkDigitalCard(card, new Set(row))).toMatchObject({ rows: [3], columns: [], full: false });
    expect(checkDigitalCard(card, new Set(column))).toMatchObject({ rows: [], columns: [1], full: false });
    expect(checkDigitalCard(card, new Set(card.numbers)).full).toBe(true);
    expect(checkDigitalCard(card, new Set()).rows).toEqual([]);
  });

  it('recusa cartela de outra rodada ou de outra faixa', () => {
    const [card] = release(24);
    expect(cardRejection(card, 3, 1, 75)).toBeNull();
    expect(cardRejection(card, 4, 1, 75)).toContain('rodada 3');
    expect(cardRejection(card, 3, 80, 90)).toContain('faixa');
    expect(cardsAfterNewRound([card, { ...card, round: 4 }], 4)).toEqual([card]);
  });

  it('a página do celular lê o link e monta a mesma cartela', () => {
    const cards = release(24, 2);
    const [, round, name, ...packed] = cardLink('http://192.168.0.2:3120/', cards).split('#')[1].split('~');
    expect(round).toBe('3');
    expect(decodeURIComponent(name)).toBe('Vovó ~ Ana');

    const html = fs.readFileSync('public/cartela.html', 'utf8');
    const pageLayout = new Function(`${html.split('/*layout*/')[1].split('/*fim*/')[0]}; return cardLayout;`)();
    packed.forEach((text, i) => {
      expect(text.slice(0, 4)).toBe(cards[i].code);
      const numbers = (text.slice(4).match(/../g) ?? []).map((t) => parseInt(t, 36));
      expect(numbers).toEqual(cards[i].numbers);
      expect(pageLayout(numbers)).toEqual(cardLayout(cards[i].numbers));
    });
  });
});
