import { render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DayGroup } from './DayGroup';

const group = (forceOpen = false) => (
  <DayGroup id="today-late" date="2027-01-01" title="Late" count={30} forceOpen={forceOpen}>
    {Array.from({ length: 30 }, (_, index) => <li key={index}>Task {index}</li>)}
  </DayGroup>
);
/** What the very first drawing holds: the server drawing never gets to what comes later. */
const firstDrawing = (forceOpen?: boolean) => renderToStaticMarkup(group(forceOpen)).match(/<li>/g);

describe('a long group on Today', () => {
  it('shows its first rows with the page and the others right after', () => {
    expect(firstDrawing()).toHaveLength(10);
    render(group());
    expect(screen.getAllByRole('listitem')).toHaveLength(30);
  });

  it('shows every row at once when one of them was asked for', () => {
    expect(firstDrawing(true)).toHaveLength(30);
  });
});
