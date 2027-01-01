import { describe, expect, it } from 'vitest';
import { cardLayout, createRelease } from '../Cards';
import {
  claimCard,
  gridFor,
  packPatterns,
  patternAlternatives,
  type ClaimContext,
  type PatternChoice,
} from '../WinPatterns';

const cards = createRelease({ quantity: 2, size: 24, min: 1, max: 75, round: 1, name: 'Ana', existing: [] });
const [card, other] = cards;
const layout = cardLayout(card.numbers);
const numbersAt = (cells: number[]) => cells.map((i) => layout[i]).filter((v) => v > 0);
const context = (drawn: number[], choices: PatternChoice[], extra: Partial<ClaimContext> = {}): ClaimContext => ({
  cards,
  round: 1,
  min: 1,
  max: 75,
  drawn,
  choices,
  prizes: {},
  ...extra,
});

describe('desenhos de vitória', () => {
  it('só aceita quando os números do desenho saíram', () => {
    const x = numbersAt(patternAlternatives({ id: 'x' }, layout)[0]);
    expect(claimCard(card.code, context(x.slice(1), [{ id: 'x' }]))).toMatchObject({ kind: 'not-yet', missing: 1 });
    expect(claimCard(card.code, context(x, [{ id: 'x' }]))).toMatchObject({ kind: 'won', names: ['X'] });
  });

  it('não aceita um desenho que não foi escolhido', () => {
    const row = numbersAt(patternAlternatives({ id: 'row' }, layout)[0]);
    expect(claimCard(card.code, context(row, [{ id: 'corners' }])).kind).toBe('not-yet');
    expect(claimCard(card.code, context(row, [{ id: 'row' }])).kind).toBe('won');
  });

  it('aceita o desenho próprio', () => {
    const choice: PatternChoice = { id: 'custom', cells: [1, 7] };
    expect(claimCard(card.code, context(numbersAt([1, 7]), [choice])).kind).toBe('won');
    expect(claimCard(card.code, context([], [{ id: 'custom', cells: [12] }])).kind).toBe('not-yet');
  });

  it('o prêmio sai uma vez: empata na mesma bola e fecha depois dela', () => {
    const drawn = [...card.numbers, ...other.numbers];
    const choices: PatternChoice[] = [{ id: 'full' }];
    const first = claimCard(card.code, context(drawn, choices));
    const again = claimCard(card.code, context(drawn, choices, { prizes: first.prizes }));
    const tie = claimCard(other.code, context(drawn, choices, { prizes: first.prizes }));
    const late = claimCard(other.code, context([...drawn, 999], choices, { prizes: first.prizes }));
    expect([first.kind, again.kind, tie.kind, late.kind]).toEqual(['won', 'repeated', 'won', 'taken']);
  });

  it('recusa código desconhecido ou de outra rodada', () => {
    expect(claimCard('ZZZZ', context([], [{ id: 'full' }])).kind).toBe('invalid');
    expect(claimCard(card.code, context(card.numbers, [{ id: 'full' }], { round: 2 })).kind).toBe('invalid');
  });

  it('só oferece o que cabe no tamanho da cartela', () => {
    expect(patternAlternatives({ id: 'x' }, gridFor(15))).toEqual([]);
    expect(patternAlternatives({ id: 'diagonal' }, gridFor(25))).toHaveLength(2);
    expect(packPatterns([{ id: 'row' }, { id: 'x' }], 15)).toBe('row');
    expect(packPatterns([{ id: 'corners' }], 15)).toBe('corners:100010000010001');
  });
});
