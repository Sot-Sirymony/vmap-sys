import { describe, expect, it } from 'vitest';
import { serenityGreeting } from './serenityGreeting';

describe('the greeting on Today (BRD V146, FR-146-24)', () => {
  it.each([
    [5, 'Good morning, Sokha'], [11, 'Good morning, Sokha'], [12, 'Good afternoon, Sokha'], [17, 'Good afternoon, Sokha'],
    [18, 'Good evening, Sokha'], [21, 'Good evening, Sokha'], [22, 'Welcome back, Sokha'], [0, 'Welcome back, Sokha'], [4, 'Welcome back, Sokha'],
  ])('at %i:00', (hour, text) => {
    expect(serenityGreeting('Sokha Chan', hour)).toBe(text);
  });

  it('leaves the name out when there is none', () => {
    expect(serenityGreeting('  ', 9)).toBe('Good morning');
    expect(serenityGreeting(undefined, 23)).toBe('Welcome back');
  });
});
