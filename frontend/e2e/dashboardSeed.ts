import type { Page } from '@playwright/test';
import { api, createSeedAccount, settle, today, type Seed } from './support';

/** A day `days` from today, as YYYY-MM-DD. */
function dayFromToday(days: number): string {
  const [year, month, day] = today.split('-').map(Number);
  const date = new Date(year, month - 1, day + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** The sample plan of BRD V89: the seed account, five more tasks and a second vision area with a long name. */
export async function createDashboardSeed(): Promise<Seed> {
  const seed = await createSeedAccount();
  const tasks: Array<[title: string, days: number, priority: string, status: string]> = [
    ['Collect the last three payslips', -22, 'HIGH', 'NOT_STARTED'],
    ['Ask the bank for a letter with the loan offer', 1, 'HIGH', 'IN_PROGRESS'],
    ['Practise five sample papers before the exam next week', 2, 'MEDIUM', 'NOT_STARTED'],
    ['Compare the interest of three banks for a loan of twenty years', 4, 'MEDIUM', 'NOT_STARTED'],
    ['Book a visit to the flat', 12, 'LOW', 'NOT_STARTED'],
  ];
  for (const [title, days, priority, status] of tasks) {
    await api(seed.token, '/tasks', 'POST', {
      stepId: seed.stepId, title, owner: 'E2E Tester', priority, dueDate: dayFromToday(days), status, progressPercent: status === 'IN_PROGRESS' ? 40 : 0,
    });
  }
  await api(seed.token, '/vision-areas', 'POST', { name: 'Health and family wellbeing', priority: 'MEDIUM', status: 'ACTIVE' });
  return seed;
}

/** A new session opens on Today; moving to the Dashboard inside the app shows it at any width. */
export async function openDashboard(page: Page, search = '') {
  await page.goto('/');
  await settle(page);
  await page.evaluate((query) => {
    window.history.pushState({}, '', `/${query}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, search);
  await settle(page);
}

export type DashboardMeasures = {
  height: number;
  header: number;
  nextUp: number;
  rowsAboveBar: number;
  small: string[];
  smallCount: string;
  tinyText: string[];
};

/** The numbers BRD V89 sets targets for, read from the page as it is drawn. */
export async function measureDashboard(page: Page): Promise<DashboardMeasures> {
  await page.evaluate(() => window.scrollTo(0, 0));
  return page.evaluate(() => {
    const main = document.querySelector('main')!;
    const seen = (element: Element) => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== 'hidden' && !element.closest('[aria-hidden=true], [hidden]');
    };
    const controls = [...main.querySelectorAll<HTMLElement>(
      'button, a[href], input:not([type=hidden]), select, [role=button], [role=combobox], [role=checkbox], [role=tab]',
    )].filter((element) => seen(element) && !element.matches('.MuiSelect-nativeInput, input[type=checkbox], input[type=radio]')
      // A plain link inside a sentence is excepted, as in V86.
      && !(element.matches('a') && element.closest('p')));
    const small = controls.filter((element) => {
      const box = element.getBoundingClientRect();
      return box.height < 43.5 || box.width < 43.5;
    }).map((element) => {
      const box = element.getBoundingClientRect();
      return `${Math.round(box.width)}x${Math.round(box.height)} ${element.getAttribute('aria-label') ?? element.textContent?.trim().slice(0, 40)}`;
    });
    const tinyText = [...main.querySelectorAll<HTMLElement | SVGElement>('*')]
      .filter((element) => [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
        && element.getBoundingClientRect().width > 1 && Number.parseFloat(getComputedStyle(element).fontSize) < 11.95)
      .map((element) => `${getComputedStyle(element).fontSize} ${element.textContent?.trim().slice(0, 30)}`);
    const heading = [...main.querySelectorAll('h3')].find((element) => ['Next up', 'កិច្ចការបន្ទាប់'].includes(element.textContent?.trim() ?? ''));
    const card = heading?.closest('section');
    const bar = [...document.querySelectorAll('.bottom-nav')].find((element) => element.getBoundingClientRect().height > 0);
    const limit = bar ? bar.getBoundingClientRect().top : window.innerHeight;
    return {
      height: document.documentElement.scrollHeight,
      header: Math.round(main.querySelector('.page-heading')!.getBoundingClientRect().height),
      nextUp: Math.round(heading?.getBoundingClientRect().top ?? -1),
      rowsAboveBar: card ? [...card.querySelectorAll('li')].filter((row) => row.getBoundingClientRect().bottom <= limit).length : 0,
      small,
      smallCount: `${small.length} of ${controls.length}`,
      tinyText,
    };
  });
}
