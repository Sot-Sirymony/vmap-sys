/* BRD V66 prototype (rev 2) – keep the current system, add what the combined BRD is missing (D-66-1).
 * Plain JavaScript, no libraries. State lives in localStorage so a reviewer can
 * click through; "Reset sample data" puts the seed back.
 * Every business rule (BR-01 to BR-16) is a small function below, so reviewers
 * can check the logic, not only the look. */
'use strict';

/* =========================================================================
 * Reference data (read-only in the real build)
 * ========================================================================= */
const STORE_KEY = 'vms-v66-prototype-rev2';
const LIFE_AREAS = ['Career', 'Business', 'Finance', 'Health', 'Family', 'Relationships', 'Faith', 'Learning'];
// D-66-5: the stored statuses stay; one is added (In talks). The BRD's five stages are a view over them.
const PARTNER_STATUSES = ['To contact', 'Contacted', 'In talks', 'Waiting', 'Agreed', 'Active', 'Completed', 'Declined'];
const BRD_STAGES = ['Identified', 'Contacted', 'In talks', 'Agreed', 'Declined'];
const STAGE_OF = { 'To contact': 'Identified', Contacted: 'Contacted', 'In talks': 'In talks', Waiting: 'In talks', Agreed: 'Agreed', Active: 'Agreed', Completed: 'Agreed', Declined: 'Declined' };
// Today's quick check (BRD 17, unchanged): one positive statement per chain, 1–5, low = weak.
const QUICK_CHECK = ['I expect more of myself than what is merely comfortable.', 'I try things even when they might not work.', 'What others may say does not stop me from acting.', 'My time goes to what matters most, not to what is loudest.', 'When progress is slow, I keep going instead of quitting.', 'I can describe exactly what I want and when I want it.'];
const DILIGENCE_CHECKLIST = ['Clear vision', 'Worked the plan', 'Used leverage', 'Priority first', 'Smarter route', 'Rightly planned', 'Rightly performed', 'Expeditious', 'Efficient', 'Quality outcome'];
const ENGINES = ['Productivity', 'Partnering', 'Persuasion', 'Persistence', 'Time'];
const STAGES = [
  { name: 'Launch pad', from: 0, to: 24 },
  { name: 'Lift-off', from: 25, to: 49 },
  { name: 'Climb', from: 50, to: 74 },
  { name: 'Near orbit', from: 75, to: 99 },
  { name: 'Orbit', from: 100, to: 100 },
];

/* Decision 2: the six current chains, three original statements each, 1–10,
 * where a high score means the chain holds you back. Pending content review. */
const CHAINS = [
  { n: 1, label: 'Settling for average', statements: [
    'I tell myself my life is good enough as it is.',
    'I avoid goals that would stretch me past what feels comfortable.',
    'When I picture something bigger, I talk myself out of it quickly.'] },
  { n: 2, label: 'Fear of failure', statements: [
    'I put off starting things because they might not work.',
    'A past failure still decides what I am willing to try.',
    'I would rather not try than try and fall short.'] },
  { n: 3, label: 'Fear of criticism', statements: [
    'I keep my dream quiet so no one can judge it.',
    'One negative comment can stop me for days.',
    'I change my plans to avoid what others might say.'] },
  { n: 4, label: 'Misplaced priorities', statements: [
    'Urgent tasks crowd out the work that would move my dream forward.',
    'I say yes to requests that pull me away from what matters most.',
    'At the end of most days I have not touched my dream.'] },
  { n: 5, label: 'Giving up too soon', statements: [
    'When progress is slow, I start looking for something new.',
    'I have dropped goals after the first serious setback.',
    'I lose interest once the first excitement fades.'] },
  { n: 6, label: 'Unclear vision', statements: [
    'I could not describe my dream in two clear sentences.',
    'I am not sure what success would look like for me.',
    'My goals change often because I do not know where I am heading.'] },
];

/* FR-13: ten original statements, 1–5 each, so the total runs 10 to 50. */
const PROFILE_STATEMENTS = [
  'I have written down what I want to achieve in the next few years.',
  'I know why my main dream matters to me.',
  'I plan my week around the steps that move my dream forward.',
  'I ask people with more experience for help when I need it.',
  'I keep going after a setback and try a different way.',
  'I finish what I start, even when it gets dull.',
  'I check my progress at least once a week.',
  'I spend time learning the skills my dream needs.',
  'I think about what the other person gains when I ask for something.',
  'I can name the habits that hold me back, and I work on them.',
];
const AGREE = ['Strongly disagree', 'Disagree', 'Not sure', 'Agree', 'Strongly agree'];

/* FR-14: working titles only, in original wording. The content advisor writes the final outline. */
const SESSIONS = [
  ['Name what you want', 'Write your dream in two sentences: what it looks like and when.'],
  ['Know why it matters', 'Write three reasons your dream matters, and who else gains from it.'],
  ['Picture the finish line', 'Describe one ordinary day after the dream has come true.'],
  ['Choose your first goals', 'Add three goals, each with a life area and a target date.'],
  ['Put the steps in order', 'Break your first goal into at least four ordered steps.'],
  ['Plan a second way', 'Give every step of your first goal a backup path.'],
  ['Find what you are missing', 'List two skill gaps and two resource gaps.'],
  ['Find the right partners', 'Name one possible partner for each gap.'],
  ['Ask so they gain too', 'Plan and send one request using the request template.'],
  ['Guard your best hours', 'Block three hours this week for dream work only.'],
  ['Do the right thing well', 'Score your top three tasks every day for one week.'],
  ['Learn from setbacks', 'Log one setback with a lesson and your next try.'],
  ['Use criticism wisely', 'Log one criticism and the useful part you will act on.'],
  ['Keep the fire burning', 'Do the passion check four weeks in a row.'],
  ['Review and raise the bar', 'Do a monthly review and raise one goal.'],
];

/* Decision 1: World English Bible. Sample verses for the mock-up only;
 * the build loads the exact WEB text for all 31 chapters from a seed migration. */
const PROVERBS_SAMPLE = {
  16: [
    [1, 'The plans of the heart belong to man, but the answer of the tongue is from Yahweh.'],
    [2, 'All the ways of a man are clean in his own eyes, but Yahweh weighs the motives.'],
    [3, 'Commit your deeds to Yahweh, and your plans shall succeed.'],
    [9, 'A man’s heart plans his course, but Yahweh directs his steps.'],
    [18, 'Pride goes before destruction, and an arrogant spirit before a fall.'],
    [24, 'Pleasant words are a honeycomb, sweet to the soul, and health to the bones.'],
    [32, 'One who is slow to anger is better than the mighty; one who rules his spirit, than he who takes a city.'],
  ],
};

/* D-66-9: every current page not named in the three BRD groups stays, under "More tools". */
const MORE_TOOLS = [
  { route: 'today', label: 'Today', ico: '◷', desc: 'Plan the day: focus items, habits, check-in and tomorrow.', v66: 'Gets a Daily Log card showing today’s routine (read, captured, planned, reflected) with a link to the Daily Log.' },
  { route: 'vision-areas', label: 'Vision Areas', ico: '◎', desc: 'Your life and work areas.', v66: 'The same list is now also the life area of goals and verses (D-66-7).' },
  { route: 'vision-map', label: 'Vision Map', ico: '⌘', desc: 'The tree of dreams, goals, steps and tasks, with Timeline, Management Report and Reports tabs.', v66: 'Steps without a backup path show the “Add a backup path” flag.' },
  { route: 'plan', label: 'Plan checklist', ico: '☷', desc: 'What your plan has and what it still needs.', v66: 'No change.' },
  { route: 'build-my-plan', label: 'Build my plan', ico: '✎', desc: 'The seven-stage plan builder.', v66: 'Shows the guided setup checklist (FR-02): profile, chain full check, dream, goals, steps, focus-chain plan.' },
  { route: 'goals', label: 'Goals', ico: '◉', desc: 'All goals in one table.', v66: 'New “Life area” column and filter.' },
  { route: 'obstacles', label: 'Obstacles', ico: '⚠', desc: 'Blockers on steps and tasks, with helpers.', v66: 'No change.' },
  { route: 'helpers', label: 'Helpers', ico: '⛑', desc: 'People and resources that remove obstacles.', v66: 'No change.' },
  { route: 'partners', label: 'Partners', ico: '⇆', desc: 'Everyone who helps you, with contact history.', v66: 'New status “In talks”; each partner shows its BRD stage and “what they bring” (D-66-5).' },
  { route: 'streamline', label: 'Streamline', ico: '✂', desc: 'Question, delete, simplify, speed up and automate your plan.', v66: 'No change.' },
  { route: 'insights', label: 'Insights', ico: '✦', desc: 'Patterns across your plan.', v66: 'No change.' },
  { route: 'work-style', label: 'Work Style', ico: '◈', desc: 'Your working style and your partners’.', v66: 'No change.' },
  { route: 'journal', label: 'Journal', ico: '✐', desc: 'Fears and gratitude.', v66: 'No change.' },
];

/* =========================================================================
 * Dates (all in the user's time zone; ISO yyyy-mm-dd strings)
 * ========================================================================= */
const toDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const weekday = (s) => (toDate(s).getUTCDay() + 6) % 7; // 0 = Monday … 6 = Sunday
const mondayOf = (s) => addDays(s, -weekday(s));
const weekOf = (s) => Array.from({ length: 7 }, (_, i) => addDays(mondayOf(s), i));
const fmt = (s, opts = { day: 'numeric', month: 'short' }) => toDate(s).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' });
const fmtDay = (s) => fmt(s, { weekday: 'short', day: 'numeric', month: 'short' });
const fmtLong = (s) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const monthKey = (s) => s.slice(0, 7);
const monthName = (key) => fmt(key + '-01', { month: 'long', year: 'numeric' });
const inRange = (s, from, to) => s >= from && s <= to;

/* =========================================================================
 * Sample data
 * ========================================================================= */
function seed() {
  const day = (read, captured, planned, reflected, extra = {}) => ({ read, captured, planned, reflected, ...extra });
  return {
    today: '2026-12-16',
    currentChosen: false,
    tasksTab: 'top3',
    gapsTab: 'goal',
    chainTab: 'full',
    navOpen: {},
    reviewWeek: null,
    reviewMonth: null,
    nextId: 500,
    dreams: [
      { id: 1, title: 'Launch my online jewellery shop', area: 'Business', looksLike: 'A small online shop selling my handmade jewellery, with 30 orders a month and good reviews.', why: 'I want work that uses my creativity and gives my family more freedom.', target: '2027-12-31', status: 'Active', active: true, updated: '2026-12-12' },
      { id: 2, title: 'Run a half marathon', area: 'Health', looksLike: 'Finish a 21 km race without walking.', why: 'I want to be healthy and keep up with my children.', target: '2027-10-01', status: 'Active', active: false, updated: '2026-11-02' },
      { id: 3, title: 'Finish my Master’s degree', area: 'Learning', looksLike: 'Degree awarded.', why: 'To grow in my career.', target: '2025-06-30', status: 'Completed', active: false, updated: '2025-07-01' },
    ],
    goals: [
      { id: 11, dreamId: 1, order: 1, title: 'Choose the shop name and logo', area: 'Business', doneWell: 'A name I love, a simple logo, and the web address bought.', target: '2026-12-10' },
      { id: 12, dreamId: 1, order: 2, title: 'Build the online shop', area: 'Business', doneWell: 'Shop live with 20 products, payment tested, first 5 orders shipped.', target: '2027-04-30' },
      { id: 13, dreamId: 1, order: 3, title: 'Fund the first stock', area: 'Finance', doneWell: 'USD 2,000 saved or borrowed on fair terms.', target: '2027-03-31' },
      { id: 14, dreamId: 1, order: 4, title: 'Take good product photos', area: 'Learning', doneWell: 'Clear, bright photos I am proud of for every product.', target: '2027-02-28' },
      { id: 15, dreamId: 1, order: 5, title: 'Tell the first 100 people', area: 'Relationships', doneWell: '100 people on the mailing list who asked to hear from me.', target: '2027-06-30' },
      { id: 21, dreamId: 2, order: 1, title: 'Run 10 km without stopping', area: 'Health', doneWell: '10 km in one go, twice.', target: '2027-04-01' },
    ],
    steps: [
      { id: 101, goalId: 11, order: 1, title: 'List 20 name ideas', backup: 'Ask three friends for ideas', trigger: 'No favourite after one week', activePath: 'Main', week: '2026-11-30', done: true, doneOn: '2026-12-02' },
      { id: 102, goalId: 11, order: 2, title: 'Pick the name and buy the web address', backup: 'Use my own name as the shop name', trigger: 'Top 3 names all taken', activePath: 'Main', week: '2026-12-07', done: true, doneOn: '2026-12-09' },
      { id: 103, goalId: 12, order: 1, title: 'Choose a shop platform', backup: 'Start with a social media shop page', trigger: 'Platform fees above 10%', activePath: 'Main', week: '2026-12-07', done: true, doneOn: '2026-12-11' },
      { id: 104, goalId: 12, order: 2, title: 'Write 10 product descriptions', backup: 'Ask my sister to help write them', trigger: 'Fewer than 5 written by Friday', activePath: 'Main', week: '2026-12-14', done: true, doneOn: '2026-12-15' },
      { id: 105, goalId: 12, order: 3, title: 'Set up payments and test one order', backup: 'Use bank transfer for the first orders', trigger: 'Payment set-up blocked for a week', activePath: 'Main', week: '2026-12-14', done: false, doneOn: null },
      { id: 106, goalId: 12, order: 4, title: 'Add the first 20 products', backup: '', trigger: '', activePath: 'Main', week: '2026-12-21', done: false, doneOn: null },
      { id: 107, goalId: 13, order: 1, title: 'List monthly costs and how much to save', backup: 'Ask my bank about a small business savings plan', trigger: 'Cannot save USD 150 a month', activePath: 'Main', week: '2026-12-14', done: false, doneOn: null },
      { id: 108, goalId: 13, order: 2, title: 'Ask my uncle about a small loan', backup: '', trigger: '', activePath: 'Main', week: '2027-01-04', done: false, doneOn: null },
      { id: 109, goalId: 14, order: 1, title: 'Pick a photo set-up for small items', backup: 'Ask a friend who sells online how they shoot', trigger: 'No set-up chosen by 20 Dec', activePath: 'Main', week: '2026-12-07', done: true, doneOn: '2026-12-08' },
      { id: 110, goalId: 14, order: 2, title: 'Shoot 5 test products', backup: 'Book a one-hour lesson with a local photographer', trigger: 'Photos still look dull after 2 tries', activePath: 'Backup', week: '2026-12-14', done: false, doneOn: null },
      { id: 111, goalId: 14, order: 3, title: 'Edit and choose the best photos', backup: '', trigger: '', activePath: 'Main', week: '2026-12-21', done: false, doneOn: null },
      { id: 201, goalId: 21, order: 1, title: 'Run 3 times a week for a month', backup: 'Walk-run intervals', trigger: 'Knee pain', activePath: 'Main', week: '2026-11-02', done: true, doneOn: '2026-11-30' },
    ],
    days: {
      '2026-12-07': day(true, true, false, false, { minutes: 20 }),
      '2026-12-08': day(true, true, true, false, { minutes: 35 }),
      '2026-12-09': day(true, true, true, true, { minutes: 45, applied: 'Yes', lesson: 'Asking early saves time.' }),
      '2026-12-10': day(true, true, true, true, { minutes: 30, applied: 'Partly', lesson: 'I rushed the email.' }),
      '2026-12-11': day(true, true, true, true, { minutes: 60, applied: 'Yes', lesson: 'Small steps add up.' }),
      '2026-12-12': day(true, true, true, true, { minutes: 90, applied: 'Yes', lesson: 'Saturday mornings are my best dream time.' }),
      '2026-12-13': day(true, true, true, true, { minutes: 15, applied: 'Partly', lesson: 'I was short with my sister.' }),
      '2026-12-14': day(true, true, true, true, { verseId: 303, action: 'Finish the descriptions before lunch, not after work.', topStepId: 104, stepDone: false, minutes: 40, applied: 'Yes', lesson: 'Doing the hard part first worked.' }),
      '2026-12-15': day(true, true, true, true, { verseId: 304, action: 'Answer the customer complaint calmly and slowly.', topStepId: 104, stepDone: true, minutes: 50, applied: 'Partly', lesson: 'I listened, but I interrupted once.' }),
      '2026-12-16': day(true, false, false, false, { minutes: 0, routineStarted: Date.now() }),
    },
    verses: [
      { id: 301, date: '2026-11-21', ref: 'Proverbs 21:5', ownWords: 'Careful planning leads to plenty; rushing leads to want.', area: 'Business', why: 'I tend to rush decisions about the shop.', ofDay: true },
      { id: 302, date: '2026-12-03', ref: 'Proverbs 3:5', ownWords: 'Trust God fully instead of leaning on my own understanding.', area: 'Faith', why: 'I worry a lot about money.', ofDay: true },
      { id: 303, date: '2026-12-14', ref: 'Proverbs 14:23', ownWords: 'Hard work brings profit; only talking about it brings nothing.', area: 'Business', why: 'I talk about the shop more than I work on it.', ofDay: true },
      { id: 304, date: '2026-12-15', ref: 'Proverbs 15:1', ownWords: 'A gentle answer calms anger; a harsh word stirs it up.', area: 'Relationships', why: 'I get defensive with customers at the bank.', ofDay: true },
      { id: 305, date: '2026-12-15', ref: 'Proverbs 15:22', ownWords: 'Plans fail without advice; with many advisers they succeed.', area: 'Career', why: 'I should ask Dara for help sooner.', ofDay: false },
    ],
    tasks: [
      { id: 401, date: '2026-12-14', title: 'Write descriptions 1 to 5', goalId: 12, stepId: 104, right: true, quality: 4, finished: true },
      { id: 402, date: '2026-12-14', title: 'Answer team emails', goalId: null, stepId: null, right: false, quality: 3, finished: true },
      { id: 403, date: '2026-12-14', title: 'Call the payment provider', goalId: 12, stepId: 105, right: true, quality: 3, finished: false },
      { id: 404, date: '2026-12-15', title: 'Write descriptions 6 to 10', goalId: 12, stepId: 104, right: true, quality: 5, finished: true },
      { id: 405, date: '2026-12-15', title: 'List monthly costs', goalId: 13, stepId: 107, right: true, quality: 3, finished: true },
      { id: 406, date: '2026-12-15', title: 'Tidy my desk', goalId: null, stepId: null, right: false, quality: 4, finished: true },
      { id: 407, date: '2026-12-16', title: 'Test one order on the shop', goalId: 12, stepId: 105, right: true, quality: null, finished: false },
      { id: 408, date: '2026-12-16', title: 'Message the photographer again', goalId: 14, stepId: 110, right: true, quality: null, finished: false },
    ],
    profiles: [
      { date: '2026-09-20', answers: [4, 4, 3, 2, 3, 3, 3, 3, 3, 3], total: 31, band: 'Pursuer' },
    ],
    chainTakes: [
      { date: '2026-10-21', scale: 'new', scores: { 1: 6, 2: 9, 3: 8, 4: 6, 5: 5, 6: 4 }, focus: 2 },
      { date: '2026-11-20', scale: 'new', scores: { 1: 5, 2: 8, 3: 7, 4: 6, 5: 4, 6: 3 }, focus: 2 },
    ],
    chainPlans: {
      1: { belief: '', counter: '', action: '', status: 'Not started' },
      2: { belief: 'If the shop fails, everyone will see I was foolish to try.', counter: 'Trying and learning is wiser than never starting.', action: 'Show 5 product photos to 3 friends and ask what they would buy.', status: 'Working on it' },
      3: { belief: 'People at work will laugh at a banker selling jewellery.', counter: 'Most people respect someone who builds something.', action: '', status: 'Working on it' },
      4: { belief: '', counter: '', action: '', status: 'Not started' },
      5: { belief: '', counter: '', action: '', status: 'Not started' },
      6: { belief: '', counter: '', action: '', status: 'Weaker now' },
    },
    sessions: {
      1: { done: true, doneOn: '2026-11-01', doneBy: 'rule', note: 'Completed before V66 by the module’s own rule.' },
      2: { done: true, doneOn: '2026-11-15', doneBy: 'action', note: 'Freedom for my family is the big reason.' },
      3: { done: false, doneOn: null, note: '' },
    },
    gaps: [
      { id: 601, goalId: 14, type: 'Skill', desc: 'Product photography', source: 'Weekend course at the community centre' },
      { id: 602, goalId: 13, type: 'Resource', desc: 'USD 2,000 start-up money', source: '' },
      { id: 603, goalId: 12, type: 'Skill', desc: 'Setting up online payments', source: 'Dara (bank colleague)' },
      { id: 604, goalId: 15, type: 'Resource', desc: 'A mailing list tool', source: '' },
    ],
    partners: [
      { id: 701, name: 'Dara', role: 'Bank colleague, runs a small online shop', goalId: 12, brings: 'Knows online payments and shop set-up', offer: 'Design help for his wife’s bakery page', status: 'In talks', statusDate: '2026-12-15' },
      { id: 702, name: 'Uncle Sokha', role: 'Family, retired businessman', goalId: 13, brings: 'May lend start-up money and give advice', offer: 'A clear repayment plan and monthly updates', status: 'To contact', statusDate: '2026-12-01' },
      { id: 703, name: 'Lina', role: 'Local photographer', goalId: 14, brings: 'Product photography skills', offer: 'Free jewellery for her own shoots and a credit on my shop', status: 'Waiting', statusDate: '2026-12-10' },
    ],
    requests: [
      { id: 801, date: '2026-12-10', partnerId: 703, who: 'Lina', want: 'One hour to show me how she lights small items', gain: 'Free pieces for her portfolio shoots and a credit on my shop', loss: 'A ready source of props and a new referral', proof: 'My first product photos and the shop plan', ask: 'Could we meet for one hour on a Saturday in December? I will bring the pieces.', result: 'Waiting for a reply' },
    ],
    setbacks: [
      { id: 901, date: '2026-12-02', goalId: 12, what: 'The first platform turned down my shop application', result: 'Lost a week', causes: 'I had no business registration number', lesson: 'Check every requirement before applying', next: 'Apply to the second platform with my registration', status: 'Complete' },
      { id: 902, date: '2026-12-15', goalId: 14, what: 'Test photos came out blurry and yellow', result: 'Could not use any of them', causes: 'Kitchen light at night; phone too close', lesson: '', next: '', status: 'Open' },
    ],
    criticisms: [
      { id: 1001, date: '2026-12-11', source: 'A coworker', said: 'Handmade jewellery does not sell online.', useful: 'I need proof that people will buy.', change: 'Run a pre-order test with 10 friends.' },
    ],
    character: [
      { id: 1101, date: '2026-12-15', quality: 'Patience', situation: 'A customer at the bank was angry about a fee.', did: 'Listened fully before explaining.', result: 'He calmed down and thanked me.' },
    ],
    relationships: [
      { id: 1201, date: '2026-12-13', person: 'My sister', what: 'We argued about the holiday plans.', checks: [true, true, false, false], status: 'Open' },
      { id: 1202, date: '2026-11-28', person: 'My manager', what: 'Disagreed about weekend overtime.', checks: [true, true, true, true], status: 'Resolved' },
    ],
    passion: [
      { week: '2026-11-16', energy: 4, why: 'Freedom for my family.' },
      { week: '2026-11-23', energy: 3, why: 'Still want it, but tired.' },
      { week: '2026-11-30', energy: 3, why: 'The platform setback hurt.' },
      { week: '2026-12-07', energy: 2, why: 'Busy at the bank; little time.' },
    ],
    strengths: [
      { kind: 'Strength', text: 'Design eye and patience with small details', relevance: 'High' },
      { kind: 'Strength', text: 'Ten years of customer service at the bank', relevance: 'Medium' },
      { kind: 'Gap', text: 'Online marketing', relevance: 'High', cover: 'Learn it' },
    ],
    innerBlockers: [
      { chain: 2, blocker: 'I wait until things are perfect before showing anyone', practice: 'Show one unfinished piece a week' },
      { chain: 4, blocker: 'I say yes to every overtime request', practice: 'Keep Saturday mornings for the shop' },
    ],
    quickChecks: [
      { date: '2026-08-01', scores: { 1: 3, 2: 2, 3: 2, 4: 3, 5: 4, 6: 4 } },
      { date: '2026-11-20', scores: { 1: 3, 2: 3, 3: 2, 4: 3, 5: 4, 6: 4 } },
    ],
    quickDraft: {},
    weeklyForm: { completed: 'Product descriptions; costs list.', delayed: 'Payment test.', blocked: '', lessons: 'Hard part first works.', next: 'Test one order.', checklist: [true, true, false, true, false, true, true, false, true, true] },
    monthlyForm: { summary: '', lessons: '', next: '' },
    communication: { audience: '', purpose: '', hook: '', problem: '' },
    reviews: {
      '2026-12-07': { topVerseId: 302, focus: 'Finish the payment test and shoot test photos.', saved: true },
    },
    monthNotes: {},
  };
}

let state = load();
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore and reseed */ }
  return seed();
}
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
const newId = () => ++state.nextId;

/* =========================================================================
 * Business rules
 * ========================================================================= */
const today = () => state.today;

/** BR-01: the chapter equals the day of the month in the user's time zone. */
const chapterFor = (date) => toDate(date).getUTCDate();

const dayEntry = (date) => (state.days[date] ||= { read: false, captured: false, planned: false, reflected: false, minutes: 0 });
const peekDay = (date) => state.days[date] || { read: false, captured: false, planned: false, reflected: false, minutes: 0 };

/** BR-02: a day is complete only when read, captured, planned and reflected are all done. */
const isComplete = (d) => !!(d.read && d.captured && d.planned && d.reflected);

/** BR-02: complete days in a row. Today counts once it is complete; an unfinished today does not break the streak yet. */
function streak() {
  let date = today();
  if (!isComplete(peekDay(date))) date = addDays(date, -1);
  let n = 0;
  while (isComplete(peekDay(date))) { n += 1; date = addDays(date, -1); }
  return n;
}

/** D-66-3: the current dream (the `active` flag here) feeds the BRD tools; every dream keeps its own status. */
const activeDream = () => state.dreams.find((d) => d.active);
const goalsOf = (dreamId) => state.goals.filter((g) => g.dreamId === dreamId).sort((a, b) => a.order - b.order);
const stepsOf = (goalId) => state.steps.filter((s) => s.goalId === goalId).sort((a, b) => a.order - b.order);
const goalById = (id) => state.goals.find((g) => g.id === id);
const stepById = (id) => state.steps.find((s) => s.id === id);
const activeGoals = () => (activeDream() ? goalsOf(activeDream().id) : []);
const activeSteps = () => activeGoals().flatMap((g) => stepsOf(g.id));

/** BR-09: a goal is done when it has steps and all of them are done. */
const goalDone = (g) => { const s = stepsOf(g.id); return s.length > 0 && s.every((x) => x.done); };

/** BR-09: launch stage = goals done ÷ all goals. */
function launchStage() {
  const goals = activeGoals();
  const done = goals.filter(goalDone).length;
  const pct = goals.length ? Math.floor((done / goals.length) * 100) : 0;
  const stage = STAGES.find((s) => pct >= s.from && pct <= s.to);
  return { done, total: goals.length, pct, stage };
}

/** BR-07: a step with no backup path is flagged. */
const needsBackup = (s) => !s.backup || !s.backup.trim();

/** BR-08: steps done ÷ steps planned for that week. */
function stepCompletion(monday) {
  const planned = activeSteps().filter((s) => s.week === monday);
  const done = planned.filter((s) => s.done).length;
  return { planned: planned.length, done, pct: planned.length ? Math.round((done / planned.length) * 100) : null };
}

/** FR-10: the next open step planned for this week, in goal order then step order. */
function suggestedStep(date) {
  const monday = mondayOf(date);
  return activeSteps().find((s) => !s.done && s.week === monday) || activeSteps().find((s) => !s.done) || null;
}

const tasksOn = (date) => state.tasks.filter((t) => t.date === date);
const MAX_TASKS = 3; // BR-04

/** BR-05: right-thing tasks finished ÷ all right-thing tasks, over the given days. */
function diligence(from, to) {
  const right = state.tasks.filter((t) => t.right && inRange(t.date, from, to));
  const finished = right.filter((t) => t.finished).length;
  return { right: right.length, finished, pct: right.length ? Math.round((finished / right.length) * 100) : null };
}

/** BR-10: 40–50 Achiever, 25–39 Pursuer, 10–24 Drifter. */
const profileBand = (total) => (total >= 40 ? 'Achiever' : total >= 25 ? 'Pursuer' : 'Drifter');
const lastProfile = () => state.profiles[state.profiles.length - 1] || null;
const profileRetakeOn = () => (lastProfile() ? addDays(lastProfile().date, 90) : null);

/** BR-11: average of a chain's three answers, rounded; highest is the focus chain; a tie goes to the lower chain number. */
function scoreChains(answers) {
  const scores = {};
  CHAINS.forEach((c, i) => {
    const three = answers.slice(i * 3, i * 3 + 3);
    scores[c.n] = Math.round(three.reduce((a, b) => a + b, 0) / 3);
  });
  let focus = 1;
  CHAINS.forEach((c) => { if (scores[c.n] > scores[focus]) focus = c.n; });
  return { scores, focus };
}
const newScaleTakes = () => state.chainTakes;
const lastChainTake = () => newScaleTakes()[newScaleTakes().length - 1] || null;
const chainRetakeOn = () => (lastChainTake() ? addDays(lastChainTake().date, 30) : null);
const chainLabel = (n) => CHAINS.find((c) => c.n === n).label;

/** BR-12: session 1 is open; session N+1 opens when session N's action step is done. */
function sessionState(n) {
  const s = state.sessions[n];
  if (s && s.done) return 'done';
  if (n === 1 || (state.sessions[n - 1] && state.sessions[n - 1].done)) return 'open';
  return 'locked';
}
const sessionsDone = () => SESSIONS.filter((_, i) => sessionState(i + 1) === 'done').length;

/** BR-13: a gap with no source is flagged "Source needed". */
const sourceNeeded = (g) => !g.source || !g.source.trim();

/** BR-14: a setback is complete only when the lesson and next try are filled in. */
const canComplete = (s) => !!(s.lesson && s.lesson.trim() && s.next && s.next.trim());

/** BR-15: two passion checks in a row at 2 or lower. */
function lowPassion() {
  const sorted = [...state.passion].sort((a, b) => a.week.localeCompare(b.week));
  const last2 = sorted.slice(-2);
  return last2.length === 2 && last2.every((p) => p.energy <= 2);
}

/** BR-16: Monday–Sunday; the current week's review opens on Sunday. */
const reviewOpen = (monday) => addDays(monday, 6) <= today();

/** BR-16: engines used (0–5) in a week. */
function enginesUsed(monday) {
  const sunday = addDays(monday, 6);
  const used = [];
  if (state.tasks.some((t) => t.right && t.finished && inRange(t.date, monday, sunday))) used.push('Productivity');
  if (state.partners.some((p) => inRange(p.statusDate, monday, sunday))) used.push('Partnering');
  if (state.requests.some((r) => inRange(r.date, monday, sunday))) used.push('Persuasion');
  if (state.setbacks.some((s) => inRange(s.date, monday, sunday))) used.push('Persistence');
  if (weekOf(monday).some((d) => (peekDay(d).minutes || 0) > 0)) used.push('Time');
  return used;
}

function weekFigures(monday) {
  const days = weekOf(monday);
  const sunday = days[6];
  const within = (d) => inRange(d, monday, sunday);
  const passion = state.passion.find((p) => p.week === monday);
  return {
    days,
    complete: days.filter((d) => isComplete(peekDay(d))).length,
    verses: state.verses.filter((v) => within(v.date)),
    diligence: diligence(monday, sunday),
    steps: stepCompletion(monday),
    minutes: days.reduce((a, d) => a + (peekDay(d).minutes || 0), 0),
    sessions: Object.values(state.sessions).filter((s) => s.done && within(s.doneOn)).length,
    partnerUpdates: state.partners.filter((p) => within(p.statusDate)).length,
    requests: state.requests.filter((r) => within(r.date)).length,
    attempts: state.setbacks.filter((s) => within(s.date)).length,
    criticism: state.criticisms.filter((c) => within(c.date)).length,
    character: state.character.filter((c) => within(c.date)).length,
    openConflicts: state.relationships.filter((r) => r.status === 'Open').length,
    openSetbacks: state.setbacks.filter((s) => s.status !== 'Complete').length,
    engines: enginesUsed(monday),
    passion,
  };
}

/* =========================================================================
 * Small view helpers
 * ========================================================================= */
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tags = (...ids) => `<div class="tags">${ids.map((i) => `<span class="tag">${esc(i)}</span>`).join('')}</div>`;
const rule = (text) => `<div class="rule-note">${text}</div>`;
const pct = (v) => (v === null || v === undefined ? '–' : `${v}%`);
const bar = (value, kind = '') => `<div class="bar ${kind}" role="img" aria-label="${value ?? 0} percent"><span style="width:${Math.max(0, Math.min(100, value ?? 0))}%"></span></div>`;
const vsTarget = (value, target, higherIsBetter = true) => {
  if (value === null || value === undefined) return '<span class="badge">No data yet</span>';
  const met = higherIsBetter ? value >= target : value <= target;
  return met ? '<span class="badge ok">On target</span>' : '<span class="badge warn">Below target</span>';
};
const areaOptions = (selected) => LIFE_AREAS.map((a) => `<option ${a === selected ? 'selected' : ''}>${a}</option>`).join('');
const goalOptions = (selected, allowNone = false) =>
  (allowNone ? '<option value="">Not linked to a goal</option>' : '') +
  activeGoals().map((g) => `<option value="${g.id}" ${g.id === selected ? 'selected' : ''}>${esc(g.title)}</option>`).join('');
const stepOptions = (selected, goalId = null) =>
  '<option value="">No step</option>' +
  activeSteps().filter((s) => !goalId || s.goalId === goalId)
    .map((s) => `<option value="${s.id}" ${s.id === selected ? 'selected' : ''}>${esc(goalById(s.goalId).title)} › ${s.order}. ${esc(s.title)}</option>`).join('');

const NEW = '<span class="badge new">New in V66</span>';
/** kind: 'new' = a new page; otherwise the name of the existing page it extends. */
function head(group, crumb, title, desc, ids, actions = '', kind = 'new') {
  const badge = kind === 'none' ? '' : kind === 'new' ? '<span class="badge kind-new">New page</span>'
    : kind === 'same' ? '<span class="badge kind-ext">Existing page · unchanged</span>'
    : `<span class="badge kind-ext">Existing page · ${esc(kind)} · extended</span>`;
  return `<div class="page-head"><div><div class="crumb ${group}">${esc(crumb)}</div><h1>${esc(title)} ${badge}</h1><p>${desc}</p>${tags(...ids)}</div><div class="row">${actions}</div></div>`;
}
const tabs = (act, current, list) => `<div class="tabs" role="tablist">${list.map(([v, l, isNew]) => `<button role="tab" data-act="${act}" data-v="${v}" aria-selected="${current === v}">${l}${isNew ? ' ' + NEW : ''}</button>`).join('')}</div>`;
const fakeTabs = (current, list) => `<div class="tabs">${list.map((l) => `<span aria-selected="${l === current}">${l}</span>`).join('')}</div>`;

function toast(message, undo) {
  const host = document.getElementById('toastHost');
  host.innerHTML = `<div class="toast" role="status"><span>${esc(message)}</span>${undo ? '<button class="btn small" id="toastUndo">Undo</button>' : ''}</div>`;
  if (undo) document.getElementById('toastUndo').onclick = () => { undo(); host.innerHTML = ''; };
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { host.innerHTML = ''; }, undo ? 8000 : 3500);
}

function dialog(html, bind) {
  const dlg = document.getElementById('dlg');
  dlg.innerHTML = html;
  dlg.showModal();
  dlg.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => dlg.close(); });
  if (bind) bind(dlg);
}

function barChart(items, { max, height = 150, color = '#2f4b8f', unit = '' } = {}) {
  const w = 560; const pad = 24; const bw = (w - pad * 2) / items.length;
  const top = max || Math.max(1, ...items.map((i) => i.value));
  const bars = items.map((it, i) => {
    const h = Math.round(((it.value || 0) / top) * (height - 40));
    const x = pad + i * bw + bw * 0.18; const y = height - 20 - h;
    return `<rect x="${x}" y="${y}" width="${bw * 0.64}" height="${h}" rx="4" fill="${it.color || color}"><title>${esc(it.label)}: ${it.value}${unit}</title></rect>
      <text x="${x + bw * 0.32}" y="${height - 6}" text-anchor="middle">${esc(it.label)}</text>
      <text x="${x + bw * 0.32}" y="${y - 4}" text-anchor="middle">${it.value}${unit}</text>`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${w} ${height}" role="img" aria-label="${esc(items.map((i) => `${i.label} ${i.value}${unit}`).join(', '))}">${bars}</svg>`;
}

/* =========================================================================
 * Navigation (Step 3 of the request)
 * ========================================================================= */
const TOP_LINKS = [
  { route: 'dashboard', label: 'Dashboard', ico: '◧' },
  { route: 'weekly', label: 'Weekly Review', ico: '☑' },
  { route: 'monthly', label: 'Monthly Review', ico: '▦' },
];
const GROUPS = [
  { id: 'wisdom', label: 'Wisdom-based management', color: 'var(--wisdom)', items: [
    { route: 'daily', label: 'Daily Log', ico: '☀' },
    { route: 'tasks', label: 'Tasks (diligence)', ico: '✓' },
    { route: 'verses', label: 'Verse Library', ico: '❡' },
    { route: 'character', label: 'Character Log', ico: '♢' },
    { route: 'relationships', label: 'Relationship Log', ico: '♡' },
  ] },
  { id: 'achiever', label: 'Super-achiever management', color: 'var(--achiever)', items: [
    { route: 'profile', label: 'Profile Assessment', ico: '◔' },
    { route: 'sessions', label: 'Session Path', ico: '⋯' },
    { route: 'gaps', label: 'Gaps & Partners', ico: '⇄' },
    { route: 'requests', label: 'Requests', ico: '✉' },
    { route: 'setbacks', label: 'Setbacks & Attempts', ico: '↻' },
  ] },
  { id: 'dream', label: 'Dream conversion system', color: 'var(--dream)', items: [
    { route: 'dream', label: 'Dream & Goals', ico: '★' },
    { route: 'steps', label: 'Steps', ico: '≡' },
    { route: 'chain', label: 'Chain Assessment', ico: '⛓' },
    { route: 'chainplans', label: 'Chain Plans', ico: '✂' },
    { route: 'criticism', label: 'Criticism Log', ico: '❝' },
    { route: 'passion', label: 'Passion Check', ico: '♨' },
  ] },
  { id: 'more', label: 'More tools', color: '#98a2b3', items: MORE_TOOLS },
  { id: 'admin', label: 'Admin (by permission)', color: '#475467', items: [{ route: 'admin', label: 'Users, roles, security …', ico: '⚙' }] },
];
const groupOf = (route) => GROUPS.find((g) => g.items.some((i) => i.route === route));

function renderSidebar(route) {
  const link = (i) => `<a class="nav-link" href="#/${i.route}" ${i.route === route ? 'aria-current="page"' : ''}><span class="ico" aria-hidden="true">${i.ico}</span>${esc(i.label)}</a>`;
  const current = groupOf(route);
  const groups = GROUPS.map((g) => {
    const here = current && current.id === g.id;
    const open = here || !!state.navOpen[g.id];
    return `<div class="nav-group">
      <button class="nav-group-btn" data-act="toggleGroup" data-id="${g.id}" aria-expanded="${open}" aria-controls="grp-${g.id}">
        <span><span class="dot" style="background:${g.color}"></span>${esc(g.label)}${here ? ' <span class="here">· you are here</span>' : ''}</span>
        <span class="chev" aria-hidden="true">›</span>
      </button>
      <div class="nav-group-items ${open ? 'open' : ''}" id="grp-${g.id}">${g.items.map(link).join('')}</div>
    </div>`;
  }).join('');
  document.getElementById('sidebar').innerHTML = `
    <div class="brand"><span class="brand-mark">V</span><span>Vision Mapping<small>BRD V66 prototype · rev 2</small></span></div>
    ${TOP_LINKS.map(link).join('')}
    <div class="nav-sep"></div>
    ${groups}
    <div class="sidebar-foot">
      <div class="nav-sep"></div>
      ${link({ route: 'setup', label: 'Guided setup', ico: '➜' })}
      ${link({ route: 'notes', label: 'Review notes', ico: 'ⓘ' })}
    </div>`;
}

/* =========================================================================
 * Screens
 * ========================================================================= */
const SCREENS = {};

/* ---------- Dashboard (FR-26, BR-09) ---------- */
SCREENS.dashboard = () => {
  const ls = launchStage();
  const mon = mondayOf(today());
  const wf = weekFigures(mon);
  const dream = activeDream();
  const take = lastChainTake();
  const firstTake = newScaleTakes()[0];
  const focusDrop = take && firstTake ? firstTake.scores[take.focus] - take.scores[take.focus] : null;
  const agreed = state.partners.filter((p) => STAGE_OF[p.status] === 'Agreed').length;
  const prof = lastProfile();
  const monthStart = monthKey(today()) + '-01';
  const characterMonth = state.character.filter((c) => c.date >= monthStart).length;
  const minutesChart = barChart(wf.days.map((d) => ({ label: fmt(d, { weekday: 'short' }), value: peekDay(d).minutes || 0, color: d === today() ? '#b7862b' : '#2f4b8f' })), { unit: 'm' });
  const chainChart = take ? barChart(CHAINS.map((c) => ({ label: `${c.n}`, value: take.scores[c.n], color: c.n === take.focus ? '#b5532b' : '#d6a48f' })), { max: 10 }) : '<p class="muted">No chain assessment yet.</p>';

  return `
  ${head('core', 'Home', 'Dashboard', `Your whole plan as today, plus new personal growth panels for your current dream, <b>${esc(dream ? dream.title : 'your dream')}</b>.`, ['FR-26', 'BR-09', 'BO-1…BO-8'], '', 'Dashboard')}
  ${!state.currentChosen ? `<div class="banner info is-new"><div class="grow"><b>Which dream is your current dream?</b> ${NEW}<br>The Daily Log, launch stage and weekly summary follow one dream. We picked “${esc(dream.title)}” because you changed it most recently. Your other dreams stay active and unchanged.</div><a class="btn small primary" href="#/dream">Choose</a></div>` : ''}
  <div class="card core"><h2>Your plan <span class="badge">Existing, unchanged</span></h2>
    <div class="grid g4">
      <div class="kpi"><div class="num">${state.dreams.filter((d) => d.status === 'Active').length}</div><div class="lbl">Active dreams</div></div>
      <div class="kpi"><div class="num">${state.goals.filter((g) => !goalDone(g)).length}</div><div class="lbl">Open goals</div></div>
      <div class="kpi"><div class="num">${state.steps.filter((x) => !x.done).length}</div><div class="lbl">Open steps</div></div>
      <div class="kpi"><div class="num">${state.tasks.filter((t) => !t.finished && t.date < today()).length}</div><div class="lbl">Overdue tasks</div></div>
    </div>
    <p class="small muted" style="margin-bottom:0">Top 5 priority tasks, goals by status, dreams by vision area, blocked tasks, follow-ups due and the Streamline nudge stay below the new panels.</p>
  </div>
  <div class="card core is-new" style="margin-top:14px">
    <h2>Launch stage ${NEW} <span class="badge brand">${esc(ls.stage.name)} · ${ls.pct}%</span></h2>
    <div class="muted small">${ls.done} of ${ls.total} goals done. A goal is done when all its steps are done.</div>
    <div class="stages">${STAGES.map((s) => `<div class="stage ${s.name === ls.stage.name ? 'now' : ls.pct > s.to ? 'done' : ''}"><b>${s.name}</b>${s.from === s.to ? '100%' : `${s.from}–${s.to}%`}</div>`).join('')}</div>
    ${rule('BR-09 · goals done ÷ all goals of the active dream.')}
  </div>
  <h2 style="margin:22px 0 10px;font-size:17px">This week · ${fmt(mon)} – ${fmt(addDays(mon, 6))} ${NEW}</h2>
  <div class="grid g4">
    <div class="card kpi"><div class="num">${wf.complete}/7</div><div class="lbl">Complete days</div><div class="target">Target 5+ ${vsTarget(wf.complete, 5)}</div></div>
    <div class="card kpi"><div class="num">${streak()}</div><div class="lbl">Day streak</div><div class="target muted">Complete days in a row</div></div>
    <div class="card kpi"><div class="num">${pct(wf.diligence.pct)}</div><div class="lbl">Task diligence</div><div class="target">Target 80% ${vsTarget(wf.diligence.pct, 80)}</div></div>
    <div class="card kpi"><div class="num">${pct(wf.steps.pct)}</div><div class="lbl">Steps done (${wf.steps.done} of ${wf.steps.planned} planned)</div><div class="target">Target 70% ${vsTarget(wf.steps.pct, 70)}</div></div>
  </div>
  <div class="grid g3" style="margin-top:14px">
    <div class="card wisdom is-new"><h2>Wisdom ${NEW}</h2>
      <table><tbody>
        <tr><td>Verses saved this week</td><td><b>${wf.verses.length}</b></td></tr>
        <tr><td>Hours on the dream</td><td><b>${(wf.minutes / 60).toFixed(1)} h</b></td></tr>
        <tr><td>Character entries this month</td><td><b>${characterMonth}</b></td></tr>
        <tr><td>Open conflicts</td><td><b>${wf.openConflicts}</b></td></tr>
      </tbody></table>
      <h3>Minutes on the dream</h3>${minutesChart}
    </div>
    <div class="card achiever is-new"><h2>Mentoring ${NEW}</h2>
      <table><tbody>
        <tr><td>Profile</td><td><b>${prof ? `${prof.band} (${prof.total}/50)` : 'Not taken'}</b></td></tr>
        <tr><td>Sessions done</td><td><b>${sessionsDone()} of 15</b></td></tr>
        <tr><td>Partners at stage Agreed</td><td><b>${agreed}</b> ${vsTarget(agreed, 1)}</td></tr>
        <tr><td>Gaps with no source</td><td><b>${state.gaps.filter(sourceNeeded).length}</b></td></tr>
        <tr><td>Open setbacks</td><td><b>${wf.openSetbacks}</b></td></tr>
      </tbody></table>
      <h3>Session path</h3>${bar(Math.round((sessionsDone() / 15) * 100), 'achiever')}
      <div class="small muted" style="margin-top:4px">Target: all 15 within 6 months.</div>
    </div>
    <div class="card dream is-new"><h2>Dream conversion ${NEW}</h2>
      <table><tbody>
        <tr><td>Focus chain</td><td><b>${take ? `${esc(chainLabel(take.focus))} · ${take.scores[take.focus]}/10` : '–'}</b></td></tr>
        <tr><td>Drop since first take</td><td><b>${focusDrop === null ? '–' : focusDrop}</b> ${focusDrop === null ? '' : vsTarget(focusDrop, 3)}</td></tr>
        <tr><td>Criticism entries this week</td><td><b>${wf.criticism}</b></td></tr>
        <tr><td>Passion this week</td><td><b>${wf.passion ? `${wf.passion.energy}/5` : 'Not checked'}</b></td></tr>
        <tr><td>Engines used</td><td><b>${wf.engines.length} of 5</b></td></tr>
      </tbody></table>
      <h3>Chain scores (focus in dark)</h3>${chainChart}
    </div>
  </div>
`;
};

/* ---------- Weekly review (FR-24, BR-16) ---------- */
SCREENS.weekly = () => {
  const mon = state.reviewWeek || mondayOf(today());
  const sun = addDays(mon, 6);
  const wf = weekFigures(mon);
  const open = reviewOpen(mon);
  const saved = state.reviews[mon] || {};
  const noBackup = activeSteps().filter((s) => !s.done && needsBackup(s));
  const noSource = state.gaps.filter(sourceNeeded);
  const dis = open ? '' : 'disabled';

  const rows = wf.days.map((d) => {
    const e = peekDay(d);
    const t = tasksOn(d);
    const v = e.verseId ? state.verses.find((x) => x.id === e.verseId) : null;
    const step = e.topStepId ? stepById(e.topStepId) : null;
    return `<tr class="${d === today() ? 'flag' : ''}"><td>${fmtDay(d)}</td><td>${chapterFor(d)}</td><td>${v ? esc(v.ref) : '–'}</td>
      <td>${step ? `${e.stepDone ? '✓' : '○'} ${esc(step.title)}` : '–'}</td><td>${e.minutes || 0}</td>
      <td>${t.filter((x) => x.right && x.finished).length}/${t.filter((x) => x.right).length}</td>
      <td>${['read', 'captured', 'planned', 'reflected'].map((k) => (e[k] ? '●' : '○')).join(' ')}</td>
      <td>${isComplete(e) ? '<span class="badge ok">Complete</span>' : '<span class="badge">Not yet</span>'}</td></tr>`;
  }).join('');

  const fig = (label, value) => `<div class="card kpi"><div class="num">${value}</div><div class="lbl">${label}</div></div>`;
  return `
  ${head('core', 'Review', 'Weekly Review', `Monday to Sunday, built from what you logged. About 20 minutes.`, ['FR-24', 'BR-16', 'BR-05', 'BR-08', 'FR-05', 'FR-15', 'BR-15'],
    `<button class="btn small" data-act="weekNav" data-d="-7">‹ Previous week</button><button class="btn small" data-act="weekNav" data-d="7" ${mon >= mondayOf(today()) ? 'disabled' : ''}>Next week ›</button>`, 'Reviews')}
  ${fakeTabs('Weekly', ['Daily', 'Weekly', 'Monthly', 'Quarterly'])}
  <h2 style="font-size:17px;margin:0 0 10px">${fmtLong(mon)} – ${fmtLong(sun)}</h2>
  ${open ? '' : `<div class="banner lock"><div class="grow"><b>The week summary completes on Sunday, ${fmt(sun)}.</b> Here is your week so far. Top verse and next week's focus open on Sunday; the rest of the form works as today. <span class="small muted">(Tip for reviewers: set “Pretend today is” to ${sun}.)</span></div></div>`}
  <div class="card is-new"><h2>Day by day ${NEW}</h2><div class="table-wrap"><table>
    <thead><tr><th>Day</th><th>Ch.</th><th>Verse</th><th>Top dream step</th><th>Min</th><th>Right tasks done</th><th>R C P R</th><th>Day</th></tr></thead>
    <tbody>${rows}</tbody></table></div>
    ${rule('BR-02 · a day is complete only when read (R), captured (C), planned (P) and reflected (R) are all done.')}
  </div>
  <h2 style="font-size:16px;margin:18px 0 8px">Week summary ${NEW}</h2>
  <div class="grid g4">
    ${fig('Days complete', `${wf.complete}/7`)}
    ${fig('Verses saved', wf.verses.length)}
    ${fig(`Task diligence (${wf.diligence.finished} of ${wf.diligence.right} right tasks)`, pct(wf.diligence.pct))}
    ${fig(`Steps done (${wf.steps.done} of ${wf.steps.planned} planned)`, pct(wf.steps.pct))}
    ${fig('Hours on the dream', (wf.minutes / 60).toFixed(1))}
    ${fig('Sessions completed', wf.sessions)}
    ${fig('Partner updates', wf.partnerUpdates)}
    ${fig('Requests sent', wf.requests)}
    ${fig('Attempts logged', wf.attempts)}
    ${fig('Criticism entries', wf.criticism)}
    ${fig('Character entries', wf.character)}
    ${fig('Open conflicts · setbacks', `${wf.openConflicts} · ${wf.openSetbacks}`)}
  </div>
  <div class="grid g2" style="margin-top:14px">
    <div class="card is-new"><h2>Engines used ${NEW} <span class="badge brand">${wf.engines.length} of 5</span></h2>
      <div class="row">${ENGINES.map((e) => `<span class="badge ${wf.engines.includes(e) ? 'ok' : ''}">${wf.engines.includes(e) ? '✓' : '○'} ${e}</span>`).join('')}</div>
      ${rule('BR-16 · Productivity = a right-thing task finished; Partnering = a partner status changed; Persuasion = a request sent; Persistence = an attempt logged; Time = minutes logged on the dream.')}
      <h3>Passion</h3>
      <p>${wf.passion ? `Energy <b>${wf.passion.energy}/5</b> · “${esc(wf.passion.why)}”` : 'No passion check this week yet. <a href="#/passion">Do it now</a>'}</p>
      ${lowPassion() ? '<div class="banner warn"><div class="grow">Your energy has been low two weeks in a row. <a href="#/dream">Look again at why your dream matters</a>.</div></div>' : ''}
    </div>
    <div class="card is-new"><h2>Needs attention ${NEW}</h2>
      <ul class="list">
        ${noBackup.map((s) => `<li><span class="badge warn">Add a backup path</span> ${esc(s.title)} <a class="small" href="#/steps">Fix</a></li>`).join('')}
        ${noSource.map((g) => `<li><span class="badge warn">Source needed</span> ${esc(g.desc)} <a class="small" href="#/gaps">Fix</a></li>`).join('')}
        ${!noBackup.length && !noSource.length ? '<li class="muted">Nothing needs attention.</li>' : ''}
      </ul>
    </div>
  </div>
  <form class="card" style="margin-top:14px" data-form="weeklyReview">
    <h2>Weekly review form <span class="badge">Existing fields kept</span></h2>
    <div class="grid g2">
      <label class="field">Completed tasks<textarea name="completed">${esc(state.weeklyForm.completed)}</textarea></label>
      <label class="field">Delayed tasks<textarea name="delayed">${esc(state.weeklyForm.delayed)}</textarea></label>
      <label class="field">Blocked tasks<textarea name="blocked">${esc(state.weeklyForm.blocked)}</textarea></label>
      <label class="field">Lessons learned<textarea name="lessons">${esc(state.weeklyForm.lessons)}</textarea></label>
    </div>
    <label class="field">Next actions<textarea name="next">${esc(state.weeklyForm.next)}</textarea></label>
    <fieldset><legend>Diligence checklist · ${state.weeklyForm.checklist.filter(Boolean).length} of 10</legend>
      <div class="grid g2">${DILIGENCE_CHECKLIST.map((q, i) => `<label class="check"><input type="checkbox" name="d${i}" ${state.weeklyForm.checklist[i] ? 'checked' : ''}> ${q}</label>`).join('')}</div>
      <div class="small muted">Kept as it is, beside the new task diligence % above (D-66-6).</div></fieldset>
    <div class="is-new" style="padding:10px;border-radius:8px;margin:14px 0">
      <div class="row between"><b>Your words</b>${NEW}</div>
      ${open ? '' : `<p class="small muted">These two fields open on Sunday, ${fmt(sun)}.</p>`}
      <label class="field">Top verse of the week
        <select name="topVerseId" ${dis}><option value="">Choose one</option>${wf.verses.map((v) => `<option value="${v.id}" ${v.id === saved.topVerseId ? 'selected' : ''}>${esc(v.ref)} – ${esc(v.ownWords)}</option>`).join('')}</select>
      </label>
      <label class="field">Next week's focus
        <textarea name="focus" ${dis} placeholder="The one thing that matters most next week">${esc(saved.focus || '')}</textarea>
      </label>
    </div>
    <div class="row"><button class="btn primary">Save weekly review</button>${saved.saved ? '<span class="badge ok">Saved</span>' : ''}</div>
  </form>`;
};

/* ---------- Monthly review (FR-25) ---------- */
SCREENS.monthly = () => {
  const key = state.reviewMonth || monthKey(today());
  const from = key + '-01';
  const to = addDays(monthKey(addDays(from, 32)) + '-01', -1);
  const verses = state.verses.filter((v) => inRange(v.date, from, to));
  const byArea = LIFE_AREAS.map((a) => ({ label: a, value: verses.filter((v) => v.area === a).length })).filter((x) => x.value > 0);
  const dil = diligence(from, to);
  const stepsDone = activeSteps().filter((s) => s.doneOn && inRange(s.doneOn, from, to));
  const profileDue = profileRetakeOn();
  const chainDue = chainRetakeOn();
  const due = (d) => (!d ? '<span class="badge warn">Not taken yet</span>' : d <= today() ? '<span class="badge warn">Due now</span>' : `<span class="badge">Opens ${fmt(d)}</span>`);
  const note = state.monthNotes[key] || {};
  const prev = monthKey(addDays(from, -1));
  const next = monthKey(addDays(to, 1));
  return `
  ${head('core', 'Review', 'Monthly Review', 'A look back over the month, about 30 minutes.', ['FR-25', 'BR-05', 'BR-10', 'BR-11'],
    `<button class="btn small" data-act="monthNav" data-m="${prev}">‹ ${monthName(prev)}</button><button class="btn small" data-act="monthNav" data-m="${next}" ${next > monthKey(today()) ? 'disabled' : ''}>${monthName(next)} ›</button>`, 'Reviews')}
  ${fakeTabs('Monthly', ['Daily', 'Weekly', 'Monthly', 'Quarterly'])}
  <h2 style="font-size:17px;margin:0 0 10px">${monthName(key)}</h2>
  <h2 style="font-size:16px;margin:0 0 8px">Month summary ${NEW}</h2>
  <div class="grid g4">
    <div class="card kpi"><div class="num">${verses.length}</div><div class="lbl">Verses saved</div></div>
    <div class="card kpi"><div class="num">${pct(dil.pct)}</div><div class="lbl">Task diligence (${dil.finished} of ${dil.right})</div></div>
    <div class="card kpi"><div class="num">${stepsDone.length}</div><div class="lbl">Steps done</div></div>
    <div class="card kpi"><div class="num">${Object.keys(state.days).filter((d) => inRange(d, from, to) && isComplete(state.days[d])).length}</div><div class="lbl">Complete days</div></div>
  </div>
  <div class="grid g2" style="margin-top:14px">
    <div class="card wisdom is-new"><h2>Verses by life area ${NEW}</h2>${byArea.length ? barChart(byArea, { color: '#6a4c93' }) : '<p class="muted">No verses this month.</p>'}</div>
    <div class="card is-new"><h2>Retake reminders ${NEW}</h2>
      <table><tbody>
        <tr><td>Profile assessment (every 90 days)</td><td>${due(profileDue)}</td><td><a href="#/profile">Open</a></td></tr>
        <tr><td>Chain assessment (every 30 days)</td><td>${due(chainDue)}</td><td><a href="#/chain">Open</a></td></tr>
      </tbody></table>
    </div>
  </div>
  <form class="card" style="margin-top:14px" data-form="monthlyReview" data-m="${key}">
    <h2>Monthly review form <span class="badge">Existing fields kept</span></h2>
    <label class="field">Summary<textarea name="summary">${esc(state.monthlyForm.summary)}</textarea></label>
    <div class="grid g2"><label class="field">Lessons learned<textarea name="lessons">${esc(state.monthlyForm.lessons)}</textarea></label>
    <label class="field">Next actions<textarea name="next">${esc(state.monthlyForm.next)}</textarea></label></div>
    <h3>Goal updates ${NEW}</h3>
    <div class="table-wrap"><table><thead><tr><th>Goal</th><th>Life area</th><th>Steps</th><th>Target</th><th>Update</th></tr></thead><tbody>
      ${activeGoals().map((g) => { const s = stepsOf(g.id); return `<tr><td>${esc(g.title)} ${goalDone(g) ? '<span class="badge ok">Done</span>' : ''}</td><td>${esc(g.area)}</td><td>${s.filter((x) => x.done).length} of ${s.length}</td><td>${fmt(g.target)}</td>
        <td><input type="text" aria-label="Update for ${esc(g.title)}" name="g${g.id}" value="${esc((note.goals || {})[g.id] || '')}" placeholder="Still on track? Raise it?" style="width:100%;padding:6px;border:1px solid #cfd4dc;border-radius:6px"></td></tr>`; }).join('')}
    </tbody></table></div>
    <label class="field" style="margin-top:12px">What will you change next month?<textarea name="change">${esc(note.change || '')}</textarea></label>
    <button class="btn primary">Save monthly review</button> ${note.saved ? '<span class="badge ok">Saved</span>' : ''}
  </form>`;
};

/* ---------- Daily log (FR-06, 07, 09, 10, 11; BR-01, 02, 03) ---------- */
SCREENS.daily = () => {
  const date = today();
  const e = dayEntry(date);
  if (!e.routineStarted) e.routineStarted = Date.now();
  const ch = chapterFor(date);
  const verses = PROVERBS_SAMPLE[ch];
  const vod = e.verseId ? state.verses.find((v) => v.id === e.verseId) : null;
  const suggestion = suggestedStep(date);
  const topStep = e.topStepId ? stepById(e.topStepId) : suggestion;
  const flags = [['read', 'Read', 'Today’s chapter'], ['captured', 'Captured', 'One verse'], ['planned', 'Planned', 'Action + top step'], ['reflected', 'Reflected', 'Evening']];
  const routineMin = e.routineSeconds ? Math.round(e.routineSeconds / 60) : null;

  return `
  ${head('wisdom', 'Wisdom-based management', 'Daily Log', `${fmtLong(date)} · morning and evening together take about 10 minutes.`, ['FR-06', 'FR-07', 'FR-09', 'FR-10', 'FR-11', 'BR-01', 'BR-02', 'BR-03', 'NFR-02'])}
  <div class="routine">${flags.map(([k, l, s]) => `<div class="r ${e[k] ? 'on' : ''}"><b>${e[k] ? '✓' : '○'} ${l}</b>${s}</div>`).join('')}</div>
  <div class="row" style="margin-bottom:14px">
    ${isComplete(e) ? '<span class="badge ok">Day complete</span>' : '<span class="badge">Day not complete yet</span>'}
    <span class="badge brand">Streak: ${streak()} days</span>
    ${routineMin !== null ? `<span class="badge">Routine time: ${routineMin} min</span>` : ''}
  </div>
  <div class="grid g2">
    <div class="card wisdom">
      <h2>Proverbs ${ch} <span class="badge">World English Bible</span></h2>
      ${rule(`BR-01 · day ${ch} of the month in your time zone → chapter ${ch}. Change “Pretend today is” to see another chapter.`)}
      <div class="scripture" aria-label="Proverbs ${ch}">
        ${verses ? verses.map(([n, t]) => `<p data-act="pickVerse" data-ref="Proverbs ${ch}:${n}" class="${e.pickRef === `Proverbs ${ch}:${n}` ? 'picked' : ''}"><sup>${n}</sup>${esc(t)}</p>`).join('') + '<p class="muted small">… sample verses only in this mock-up; the build shows the full chapter.</p>'
          : `<p class="muted">The full World English Bible text of Proverbs ${ch} shows here. This mock-up has sample text for chapter 16 only (set the date to the 16th of any month).</p>`}
      </div>
      <div class="row" style="margin-top:10px">${e.read ? '<span class="badge ok">✓ Read</span>' : '<button class="btn primary small" data-act="markRead">I have read it</button>'}<span class="small muted">Tap a verse to capture it.</span></div>
    </div>
    <div class="stack">
      <form class="card wisdom" data-form="verseOfDay">
        <h2>Verse of the day ${vod ? '<span class="badge ok">Saved</span>' : ''}</h2>
        ${vod ? `<p><b>${esc(vod.ref)}</b> · ${esc(vod.area)}<br>${esc(vod.ownWords)}</p>
          ${rule('BR-03 · one verse of the day. More verses go to the library only.')}
          <details><summary class="small">Save another verse to the library</summary>` : ''}
        <label class="field">Reference<input type="text" name="ref" required value="${esc(e.pickRef || `Proverbs ${ch}:`)}"></label>
        <label class="field">In my own words<textarea name="ownWords" required placeholder="Say it the way you would explain it to a friend"></textarea></label>
        <div class="grid g2"><label class="field">Life area<select name="area">${areaOptions('Business')}</select></label>
        <label class="field">Why it matters to me <span class="hint">(optional)</span><input type="text" name="why"></label></div>
        <button class="btn primary small">${vod ? 'Add to library' : 'Save verse of the day'}</button>
        ${vod ? '</details>' : ''}
      </form>
      <form class="card core" data-form="todayPlan">
        <h2>Today's plan ${e.planned ? '<span class="badge ok">Planned</span>' : ''}</h2>
        <label class="field">One action from the verse${vod ? '' : ' <span class="hint">(save a verse first)</span>'}
          <input type="text" name="action" value="${esc(e.action || '')}" ${vod ? '' : 'disabled'} placeholder="What will you do differently today?"></label>
        <label class="field">Top dream step ${suggestion && !e.topStepId ? '<span class="badge brand">Suggested: next open step this week</span>' : ''}
          <select name="topStepId">${stepOptions(topStep ? topStep.id : null)}</select></label>
        <div class="grid g2">
          <label class="check"><input type="checkbox" name="stepDone" ${e.stepDone ? 'checked' : ''}> Step done today</label>
          <label class="field">Minutes on the dream<input type="number" name="minutes" min="0" max="1440" value="${e.minutes || 0}"></label>
        </div>
        <button class="btn primary small">Save today's plan</button>
        <div class="small muted" style="margin-top:8px">Your top 3 tasks: <a href="#/tasks">${tasksOn(date).length} of 3 set</a></div>
      </form>
    </div>
  </div>
  <form class="card wisdom" style="margin-top:14px" data-form="reflection">
    <h2>Evening reflection ${e.reflected ? '<span class="badge ok">Reflected</span>' : ''}</h2>
    ${vod ? `<p class="small"><b>Verse:</b> ${esc(vod.ownWords)}<br><b>Action:</b> ${esc(e.action || '—')}</p>` : '<p class="muted small">Your verse and action show here once you save them.</p>'}
    <fieldset><legend>Did you apply the verse today?</legend>
      <div class="seg" role="group">${['Yes', 'Partly', 'No'].map((a) => `<button type="button" data-act="applied" data-v="${a}" aria-pressed="${e.applied === a}">${a}</button>`).join('')}</div>
    </fieldset>
    <label class="field">Lesson learned<textarea name="lesson" placeholder="One sentence is enough">${esc(e.lesson || '')}</textarea></label>
    <button class="btn primary small">Save reflection</button>
  </form>
  <div class="card" style="margin-top:14px"><p class="small muted" style="margin:0">The Today page stays as it is (habits, check-in, focus items). It gains a small Daily Log card with these four ticks and a link here. <a href="#/today">See Today</a></p></div>`;
};

/* ---------- Tasks (FR-12, BR-04, BR-05) – the existing Tasks page gains a "Today's top 3" tab ---------- */
SCREENS.tasks = () => {
  const date = today();
  const list = tasksOn(date);
  const mon = mondayOf(date);
  const wk = diligence(mon, addDays(mon, 6));
  const top = head('wisdom', 'Wisdom-based management', 'Tasks (diligence)', 'The task board you know, plus today’s top 3 with a score for each.', ['FR-12', 'BR-04', 'BR-05', 'D-66-11'], '', 'Tasks');
  const tabBar = tabs('tasksTab', state.tasksTab, [['board', 'Board'], ['top3', 'Today’s top 3', true]]);
  if (state.tasksTab === 'board') {
    const cols = [['Not started', (t) => !t.finished && t.quality == null], ['In progress', (t) => !t.finished && t.quality != null], ['Completed', (t) => t.finished]];
    return `${top}${tabBar}
    <div class="kanban">${cols.map(([label, keep]) => `<div class="col"><h3>${label}</h3>${state.tasks.filter(keep).map((t) => `<div class="tcard"><b>${esc(t.title)}</b><div class="muted">${t.goalId ? esc(goalById(t.goalId).title) : 'No goal'} · ${fmt(t.date)}</div></div>`).join('')}</div>`).join('')}</div>
    <p class="small muted">The existing board (six columns, filters, drag and drop) is unchanged; shortened here.</p>`;
  }
  const card = (t) => `
    <li><div class="row between"><div><div class="item-title">${esc(t.title)}</div>
      <div class="small muted">${t.goalId ? esc(goalById(t.goalId).title) : 'Not linked to a goal'}${t.stepId ? ' › ' + esc(stepById(t.stepId).title) : ''}</div></div>
      <button class="btn ghost small danger" data-act="delTask" data-id="${t.id}" aria-label="Remove ${esc(t.title)} from today">Remove</button></div>
      <div class="grid g3 is-new" style="margin-top:8px;padding:6px;border-radius:6px">
        <div><div class="small"><b>Right thing?</b></div><div class="seg">${[['Yes', true], ['No', false]].map(([l, v]) => `<button type="button" data-act="taskRight" data-id="${t.id}" data-v="${v}" aria-pressed="${t.right === v}">${l}</button>`).join('')}</div></div>
        <div><div class="small"><b>Quality (1–5)</b></div><div class="scale blue">${[1, 2, 3, 4, 5].map((q) => `<button type="button" data-act="taskQuality" data-id="${t.id}" data-v="${q}" aria-pressed="${t.quality === q}" aria-label="Quality ${q}">${q}</button>`).join('')}</div></div>
        <div><div class="small"><b>Finished?</b></div><label class="check"><input type="checkbox" data-act="taskDone" data-id="${t.id}" ${t.finished ? 'checked' : ''}> Finished</label></div>
      </div></li>`;
  const perDay = weekOf(date).map((d) => { const r = diligence(d, d); return { label: fmt(d, { weekday: 'short' }), value: r.pct ?? 0 }; });
  return `${top}${tabBar}
  <div class="grid g2">
    <div class="card wisdom">
      <h2>Today · ${fmtDay(date)} <span class="badge ${list.length >= MAX_TASKS ? 'warn' : ''}">${list.length} of ${MAX_TASKS}</span></h2>
      <p class="small muted" style="margin-top:0">This is your existing daily focus list (already up to 3). The scores are new.</p>
      <ul class="list">${list.map(card).join('') || '<li class="muted">No tasks yet. Add up to three.</li>'}</ul>
      <form data-form="addTask" style="margin-top:10px;border-top:1px solid var(--line);padding-top:10px">
        <label class="field">New task<input type="text" name="title" required placeholder="What will you do?"></label>
        <div class="grid g2"><label class="field">Goal<select name="goalId">${goalOptions(null, true)}</select></label>
        <label class="field">Step <span class="hint">(optional)</span><select name="stepId">${stepOptions(null)}</select></label></div>
        <button class="btn primary small">Add task</button>
      </form>
      ${rule('BR-04 · at most 3 top tasks a day (already true today). New: a fourth opens a dialog that explains the limit and offers to replace one.')}
    </div>
    <div class="card is-new"><h2>Task diligence this week ${NEW} <span class="badge brand">${pct(wk.pct)}</span></h2>
      <p class="small">${wk.finished} of ${wk.right} right-thing tasks finished.</p>
      ${bar(wk.pct, wk.pct >= 80 ? 'ok' : 'warn')}
      ${rule('BR-05 · task diligence % = right-thing tasks finished ÷ all right-thing tasks, per week. The Diligence checklist on reviews stays as a separate measure (D-66-6).')}
      <h3>Day by day (%)</h3>${barChart(perDay, { max: 100, unit: '%', color: '#6a4c93' })}
    </div>
  </div>`;
};

/* ---------- Verse library (FR-08) ---------- */
SCREENS.verses = () => {
  const q = (state.verseQuery || '').toLowerCase();
  const area = state.verseArea || '';
  const list = state.verses
    .filter((v) => (!area || v.area === area) && (!q || `${v.ref} ${v.ownWords} ${v.why}`.toLowerCase().includes(q)))
    .sort((a, b) => b.date.localeCompare(a.date));
  return `
  ${head('wisdom', 'Wisdom-based management', 'Verse Library', `${state.verses.length} verses saved, in your own words.`, ['FR-08', 'FR-07', 'BR-03'])}
  <div class="card">
    <div class="row">
      <label class="field" style="flex:1;margin:0">Search<input type="search" data-act="verseSearch" value="${esc(state.verseQuery || '')}" placeholder="Word, reference or note"></label>
    </div>
    <div class="row" style="margin-top:10px" role="group" aria-label="Filter by life area">
      <button class="btn small ${!area ? 'primary' : ''}" data-act="verseArea" data-v="">All</button>
      ${LIFE_AREAS.map((a) => `<button class="btn small ${area === a ? 'primary' : ''}" data-act="verseArea" data-v="${a}">${a} (${state.verses.filter((v) => v.area === a).length})</button>`).join('')}
    </div>
  </div>
  <div class="grid g2" style="margin-top:14px">
    ${list.map((v) => `<div class="card wisdom"><div class="row between"><b>${esc(v.ref)}</b><span class="badge">${esc(v.area)}</span></div>
      <p style="margin:8px 0">${esc(v.ownWords)}</p>
      ${v.why ? `<p class="small muted" style="margin:0">Why it matters: ${esc(v.why)}</p>` : ''}
      <div class="row small muted" style="margin-top:8px">${fmtDay(v.date)} ${v.ofDay ? '<span class="badge brand">Verse of the day</span>' : '<span class="badge">Library only</span>'}</div></div>`).join('') || '<p class="muted">No verses match.</p>'}
  </div>`;
};

/* ---------- Simple logs: character (FR-21) and criticism (FR-20) ---------- */
function simpleLog({ key, group, crumb, title, desc, ids, fields, rowTitle, rowBody }) {
  const items = [...state[key]].sort((a, b) => b.date.localeCompare(a.date));
  return `
  ${head(group, crumb, title, desc, ids)}
  <div class="grid g2">
    <form class="card ${group}" data-form="simpleLog" data-key="${key}">
      <h2>New entry</h2>
      ${fields.map(([name, label, kind, extra]) => kind === 'textarea'
        ? `<label class="field">${label}<textarea name="${name}" required></textarea></label>`
        : kind === 'select' ? `<label class="field">${label}<select name="${name}">${extra}</select></label>`
        : `<label class="field">${label}<input type="text" name="${name}" required></label>`).join('')}
      <button class="btn primary small">Save</button>
    </form>
    <div class="card"><h2>Entries <span class="badge">${items.length}</span></h2>
      <ul class="list">${items.map((i) => `<li><div class="row between"><span class="item-title">${rowTitle(i)}</span><span class="small muted">${fmtDay(i.date)}</span></div><div class="small">${rowBody(i)}</div></li>`).join('') || '<li class="muted">Nothing yet.</li>'}</ul>
    </div>
  </div>`;
}
const QUALITIES = ['Patience', 'Honesty', 'Humility', 'Generosity', 'Self-control', 'Diligence', 'Kindness', 'Courage'];
SCREENS.character = () => simpleLog({
  key: 'character', group: 'wisdom', crumb: 'Wisdom-based management', title: 'Character Log', desc: 'Where you practised a quality today.', ids: ['FR-21'],
  fields: [['quality', 'Quality practised', 'select', QUALITIES.map((q) => `<option>${q}</option>`).join('')], ['situation', 'Situation', 'textarea'], ['did', 'What I did', 'textarea'], ['result', 'Result', 'textarea']],
  rowTitle: (i) => esc(i.quality), rowBody: (i) => `${esc(i.situation)}<br><b>I</b> ${esc(i.did)} → ${esc(i.result)}`,
});
SCREENS.criticism = () => simpleLog({
  key: 'criticisms', group: 'dream', crumb: 'Dream conversion system', title: 'Criticism Log', desc: 'Write it down, keep the useful part, let the rest go.', ids: ['FR-20', 'NFR-03'],
  fields: [['source', 'Who said it', 'text'], ['said', 'What was said', 'textarea'], ['useful', 'The useful part', 'textarea'], ['change', 'The change I will make', 'textarea']],
  rowTitle: (i) => esc(i.source), rowBody: (i) => `“${esc(i.said)}”<br><b>Useful:</b> ${esc(i.useful)}<br><b>Change:</b> ${esc(i.change)}`,
});

/* ---------- Relationship log (FR-22) ---------- */
const REL_STEPS = ['Listened first', 'Answered gently', 'Admitted my part', 'Did good to them'];
SCREENS.relationships = () => {
  const items = [...state.relationships].sort((a, b) => b.date.localeCompare(a.date));
  return `
  ${head('wisdom', 'Wisdom-based management', 'Relationship Log', 'Log a conflict and work through four steps.', ['FR-22', 'NFR-03'])}
  <div class="grid g2">
    <form class="card wisdom" data-form="relationship">
      <h2>New conflict</h2>
      <label class="field">With whom<input type="text" name="person" required></label>
      <label class="field">What happened<textarea name="what" required></textarea></label>
      <fieldset><legend>Checklist</legend>${REL_STEPS.map((s, i) => `<label class="check"><input type="checkbox" name="c${i}"> ${s}</label>`).join('')}</fieldset>
      <button class="btn primary small">Save</button>
    </form>
    <div class="card"><h2>Conflicts <span class="badge warn">${items.filter((i) => i.status === 'Open').length} open</span></h2>
      <ul class="list">${items.map((r) => `<li>
        <div class="row between"><span class="item-title">${esc(r.person)}</span><span>${r.status === 'Open' ? '<span class="badge warn">Open</span>' : '<span class="badge ok">Resolved</span>'}</span></div>
        <div class="small">${esc(r.what)} · <span class="muted">${fmtDay(r.date)}</span></div>
        <div style="margin-top:6px">${REL_STEPS.map((s, i) => `<label class="check small"><input type="checkbox" data-act="relCheck" data-id="${r.id}" data-i="${i}" ${r.checks[i] ? 'checked' : ''}> ${s}</label>`).join('')}</div>
        <div class="row" style="margin-top:4px"><div style="flex:1;min-width:80px">${bar((r.checks.filter(Boolean).length / 4) * 100, 'wisdom')}</div><span class="small">${r.checks.filter(Boolean).length} of 4</span>
        <button class="btn small" data-act="relStatus" data-id="${r.id}">${r.status === 'Open' ? 'Mark resolved' : 'Reopen'}</button></div></li>`).join('')}</ul>
    </div>
  </div>`;
};

/* ---------- Profile assessment (FR-13, BR-10) ---------- */
SCREENS.profile = () => {
  const last = lastProfile();
  const retake = profileRetakeOn();
  const locked = retake && retake > today();
  const draft = state.profileDraft || [];
  return `
  ${head('achiever', 'Super-achiever management', 'Profile Assessment', 'Ten statements, about 5 minutes. It shows where you are today, not who you are.', ['FR-13', 'BR-10'])}
  ${last ? `<div class="card achiever"><h2>Your profile <span class="badge brand">${last.band}</span></h2>
    <p>Total <b>${last.total} of 50</b> on ${fmtLong(last.date)}.</p>
    <div class="stages" style="grid-template-columns:repeat(3,1fr)">${[['Drifter', '10–24'], ['Pursuer', '25–39'], ['Achiever', '40–50']].map(([b, r]) => `<div class="stage ${b === last.band ? 'now' : ''}"><b>${b}</b>${r}</div>`).join('')}</div>
    ${rule('BR-10 · 40–50 Achiever, 25–39 Pursuer, 10–24 Drifter. Retake unlocks after 90 days.')}
    <p>${locked ? `<span class="badge lock">🔒 Retake opens ${fmtLong(retake)}</span>` : '<span class="badge ok">Retake is open</span>'}</p></div>` : ''}
  ${locked ? '' : `<form class="card" style="margin-top:14px" data-form="profile">
    <h2>${last ? 'Retake' : 'Take'} the assessment</h2>
    ${PROFILE_STATEMENTS.map((s, i) => `<div class="statement"><p>${i + 1}. ${esc(s)}</p>
      <div class="seg" role="group" aria-label="Statement ${i + 1}">${AGREE.map((a, k) => `<button type="button" data-act="profileAnswer" data-i="${i}" data-v="${k + 1}" aria-pressed="${draft[i] === k + 1}" title="${a}">${k + 1}</button>`).join('')}</div>
      <span class="small muted"> ${draft[i] ? AGREE[draft[i] - 1] : '1 = strongly disagree, 5 = strongly agree'}</span></div>`).join('')}
    <div class="row" style="margin-top:12px"><button class="btn primary" ${draft.filter(Boolean).length === 10 ? '' : 'disabled'}>See my profile</button><span class="small muted">${draft.filter(Boolean).length} of 10 answered</span></div>
  </form>`}
  <div class="banner info" style="margin-top:14px"><div class="grow small">This is about goals and habits, not mental health. If you are struggling, please talk to someone you trust or a professional. <a href="#/notes">Where to get help</a></div></div>
  <div class="card" style="margin-top:14px"><h2>History</h2><table><thead><tr><th>Date</th><th>Total</th><th>Profile</th></tr></thead><tbody>
    ${[...state.profiles].reverse().map((p) => `<tr><td>${fmtDay(p.date)}</td><td>${p.total}</td><td>${p.band}</td></tr>`).join('')}</tbody></table></div>`;
};

/* ---------- Session path (FR-14, BR-12) ---------- */
SCREENS.sessions = () => {
  const openN = state.openSession || null;
  return `
  ${head('achiever', 'Super-achiever management', 'Session Path', `${sessionsDone()} of 15 modules done. Your modules, now each with one action step that opens the next.`, ['FR-14', 'BR-12', 'D-66-8'], '', 'Modules')}
  <div class="banner warn"><div class="grow small"><b>Your 15 modules stay as they are.</b> V66 adds one action step to each (placeholder wording, pending content review, Q-66-1). A module is done when its own completion rule is met <b>or</b> its action step is ticked (D-66-8). Titles shown here are mock-up stand-ins.</div></div>
  ${bar(Math.round((sessionsDone() / 15) * 100), 'achiever')}
  <div style="margin-top:14px">${SESSIONS.map(([title, action], i) => {
    const n = i + 1; const st = sessionState(n); const s = state.sessions[n] || {};
    const expanded = openN === n;
    return `<div class="session ${st}">
      <div class="n" aria-hidden="true">${st === 'done' ? '✓' : st === 'locked' ? '🔒' : n}</div>
      <div><div class="item-title">Session ${n}: ${esc(title)}</div>
        <div class="small muted">${st === 'done' ? `Done ${fmt(s.doneOn)} · ${s.doneBy === 'rule' ? 'by the module’s own rule' : 'by its action step'}` : st === 'open' ? 'Open now' : `Opens when session ${n - 1}'s action step is done`}</div>
        ${expanded && st !== 'locked' ? `<div style="margin-top:10px" class="stack">
          <p class="small">The module’s reading and exercise, as today.</p>
          <div class="banner info is-new"><div class="grow"><b>Action step</b> ${NEW}<br>${esc(action)}</div></div>
          <label class="field">Note<textarea data-act="sessionNote" data-n="${n}">${esc(s.note || '')}</textarea></label>
          ${st === 'open' ? `<button class="btn primary small" data-act="sessionDone" data-n="${n}">I did the action step</button>` : '<span class="badge ok">Action step done</span>'}
        </div>` : ''}
      </div>
      <div><button class="btn small" data-act="openSession" data-n="${n}">${st === 'locked' ? 'Locked' : expanded ? 'Close' : 'Open'}</button></div>
    </div>`;
  }).join('')}</div>
  ${rule('BR-12 · modules unlock in order. Module N+1 opens when module N is done – by its own rule or by its action step.')}`;
};

/* ---------- Gaps & partners (FR-15, BR-13) – Strengths and Gaps gains a "By goal" view ---------- */
SCREENS.gaps = () => {
  const goals = activeGoals();
  const top = head('achiever', 'Super-achiever management', 'Gaps & Partners', 'What you bring and what you lack, as today – plus the gaps of each goal and who can fill them.', ['FR-15', 'BR-13', 'D-66-5', 'BO-5'], '', 'Strengths and Gaps');
  const tabBar = tabs('gapsTab', state.gapsTab, [['mine', 'What I bring and lack'], ['goal', 'By goal', true]]);
  if (state.gapsTab === 'mine') {
    return `${top}${tabBar}<div class="card"><div class="table-wrap"><table><thead><tr><th>Kind</th><th>Item</th><th>Relevance</th><th>How covered</th></tr></thead><tbody>
      ${state.strengths.map((i) => `<tr><td>${i.kind}</td><td>${esc(i.text)}</td><td>${i.relevance}</td><td>${i.cover || '–'}</td></tr>`).join('')}</tbody></table></div>
      <p class="small muted">The existing view is unchanged: strengths and gaps per dream, outside views, cover methods and linked partners.</p></div>`;
  }
  return `${top}${tabBar}
  ${goals.map((g) => {
    const gaps = state.gaps.filter((x) => x.goalId === g.id);
    const partners = state.partners.filter((p) => p.goalId === g.id);
    return `<div class="card achiever" style="margin-bottom:14px">
      <h2>${esc(g.title)} <span class="badge">${esc(g.area)}</span></h2>
      <h3>Gaps</h3>
      <div class="table-wrap"><table><thead><tr><th>Type</th><th>What is missing</th><th>Source</th></tr></thead><tbody>
        ${gaps.map((x) => `<tr class="${sourceNeeded(x) ? 'flag' : ''}"><td>${x.type}</td><td>${esc(x.desc)}</td><td>${sourceNeeded(x) ? `<span class="badge warn">Source needed</span> <input type="text" data-act="gapSource" data-id="${x.id}" placeholder="Who or what can supply it?" aria-label="Source for ${esc(x.desc)}" style="padding:4px;border:1px solid #cfd4dc;border-radius:6px">` : esc(x.source)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">No gaps listed.</td></tr>'}
      </tbody></table></div>
      <form class="row" data-form="addGap" data-goal="${g.id}" style="margin-top:8px">
        <select name="type" aria-label="Gap type"><option>Skill</option><option>Resource</option></select>
        <input type="text" name="desc" required placeholder="What is missing?" aria-label="What is missing" style="flex:1;min-width:160px;padding:6px;border:1px solid #cfd4dc;border-radius:6px">
        <input type="text" name="source" placeholder="Source (optional)" aria-label="Source" style="flex:1;min-width:140px;padding:6px;border:1px solid #cfd4dc;border-radius:6px">
        <button class="btn small">Add gap</button>
      </form>
      <h3>Partners for this goal <span class="small muted">(from your Partners page)</span></h3>
      ${partners.map((p) => `<div style="padding:10px 0;border-top:1px solid var(--line)">
        <div class="row between"><div><b>${esc(p.name)}</b> <span class="small muted">· ${esc(p.role)}</span></div><span class="small muted">Status since ${fmt(p.statusDate)}</span></div>
        <div class="grid g2 small" style="margin:6px 0"><div><b>They bring</b> ${NEW}: ${esc(p.brings)}</div><div><b>I offer:</b> ${esc(p.offer)}</div></div>
        <div class="row">
          <label class="field" style="margin:0">Status <span class="hint">(stored, as today)</span><select data-act="partnerStatus" data-id="${p.id}">${PARTNER_STATUSES.map((st) => `<option ${st === p.status ? 'selected' : ''}>${st}${st === 'In talks' ? ' (new)' : ''}</option>`).join('')}</select></label>
          <div class="is-new" style="padding:4px 6px;border-radius:6px"><div class="small"><b>BRD stage</b> ${NEW}</div>
            <div class="pipeline" aria-label="Stage: ${STAGE_OF[p.status]}">${BRD_STAGES.map((st) => `<button type="button" tabindex="-1" class="${st === 'Declined' ? 'declined' : ''}" aria-pressed="${STAGE_OF[p.status] === st}">${st}</button>`).join('<span aria-hidden="true">→</span>')}</div></div>
        </div>
        <div class="small" style="margin-top:6px"><a href="#/requests" data-act="planRequest" data-id="${p.id}">Plan a request to ${esc(p.name)}</a></div>
      </div>`).join('') || '<p class="muted small">No partners linked to this goal.</p>'}
      <details style="margin-top:8px"><summary class="small">Add a partner or mentor</summary>
        <form data-form="addPartner" data-goal="${g.id}" style="margin-top:8px">
          <div class="grid g2"><label class="field">Name<input type="text" name="name" required></label><label class="field">Role<input type="text" name="role"></label></div>
          <div class="grid g2"><label class="field">What they bring<input type="text" name="brings" required></label><label class="field">What I offer<input type="text" name="offer" required></label></div>
          <button class="btn small primary">Add partner</button>
        </form></details>
    </div>`;
  }).join('')}
  ${rule('BR-13 / D-66-5 · stored statuses stay. Stage view: To contact → Identified; Contacted → Contacted; In talks, Waiting → In talks; Agreed, Active, Completed → Agreed; Declined → Declined. Try changing Lina’s status.')}`;
};

/* ---------- Requests (FR-16) – the Communication builder gains three fields ---------- */
SCREENS.requests = () => {
  const p = state.partners.find((x) => x.id === state.requestFor);
  const items = [...state.requests].sort((a, b) => b.date.localeCompare(a.date));
  const text = (name, label, value = '', area = false, isNew = false) => `<label class="field">${label}${isNew ? ' ' + NEW : ''}${area ? `<textarea name="${name}">${esc(value)}</textarea>` : `<input type="text" name="${name}" value="${esc(value)}">`}</label>`;
  return `
  ${head('achiever', 'Super-achiever management', 'Requests', 'Plan an ask around what the other person gains: the Communication builder you know, with three new fields.', ['FR-16', 'D-66-15'], '', 'Communication')}
  <div class="grid g2">
    <form class="card achiever" data-form="request">
      <h2>Plan a request</h2>
      <label class="field">Partner<select name="partnerId"><option value="">Someone not in my list</option>${state.partners.map((x) => `<option value="${x.id}" ${p && p.id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      ${text('who', 'Audience (who)', p ? p.name : '')}
      ${text('purpose', 'Purpose')}
      ${text('hook', 'Hook')}
      ${text('problem', 'Problem')}
      ${text('want', 'Request (what I want)')}
      ${text('gain', 'Benefit to partner (their gain)', p ? p.offer : '')}
      <div class="is-new" style="padding:8px;border-radius:8px;margin-bottom:10px">
        ${text('loss', 'What they miss if they say no', '', false, true)}
        ${text('proof', 'My proof (why I will follow through)', '', false, true)}
      </div>
      ${text('outcome', 'Expected outcome')}
      ${text('ask', 'Message (my exact ask)', '', true)}
      <button class="btn primary small">Save message</button>
    </form>
    <div class="card"><h2>My messages</h2>
      <ul class="list">${items.map((r) => `<li><div class="row between"><span class="item-title">${esc(r.who)}: ${esc(r.want)}</span><span class="small muted">${fmtDay(r.date)}</span></div>
        <div class="small"><b>Their gain:</b> ${esc(r.gain)}<br>${r.loss ? `<b>If no:</b> ${esc(r.loss)}<br>` : ''}<b>Ask:</b> “${esc(r.ask)}”</div>
        <label class="field small is-new" style="margin-top:8px;padding:4px;border-radius:6px">Result ${NEW}<input type="text" data-act="requestResult" data-id="${r.id}" value="${esc(r.result)}"></label></li>`).join('') || '<li class="muted">No messages yet.</li>'}</ul>
      <p class="small muted">Status, follow-up date, contact log and “I sent it” stay as today.</p>
    </div>
  </div>`;
};

/* ---------- Setbacks & attempts (FR-17, BR-14) ---------- */
SCREENS.setbacks = () => {
  const items = [...state.setbacks].sort((a, b) => b.date.localeCompare(a.date));
  return `
  ${head('achiever', 'Super-achiever management', 'Setbacks & Attempts', 'Every attempt teaches something. Write the lesson and your next try.', ['FR-17', 'BR-14', 'NFR-03'])}
  <div class="grid g2">
    <form class="card achiever" data-form="setback">
      <h2>Log an attempt</h2>
      <label class="field">Goal<select name="goalId">${goalOptions(null)}</select></label>
      <label class="field">What happened<textarea name="what" required></textarea></label>
      <label class="field">Result<input type="text" name="result"></label>
      <label class="field">Causes<input type="text" name="causes"></label>
      <label class="field">Lesson <span class="hint">(needed to close it)</span><input type="text" name="lesson"></label>
      <label class="field">Next try <span class="hint">(needed to close it)</span><input type="text" name="next"></label>
      <button class="btn primary small">Save</button>
    </form>
    <div class="card"><h2>Log</h2><ul class="list">${items.map((s) => `<li>
      <div class="row between"><span class="item-title">${esc(s.what)}</span>${s.status === 'Complete' ? '<span class="badge ok">Complete</span>' : '<span class="badge warn">Open</span>'}</div>
      <div class="small muted">${esc(goalById(s.goalId)?.title || '')} · ${fmtDay(s.date)}</div>
      <div class="grid g2" style="margin-top:6px">
        <label class="field small">Lesson<input type="text" data-act="setbackField" data-f="lesson" data-id="${s.id}" value="${esc(s.lesson)}"></label>
        <label class="field small">Next try<input type="text" data-act="setbackField" data-f="next" data-id="${s.id}" value="${esc(s.next)}"></label>
      </div>
      ${s.status !== 'Complete' ? `<button class="btn small" data-act="setbackComplete" data-id="${s.id}">Mark complete</button>` : ''}
      <div class="err small" id="sb-err-${s.id}" style="color:var(--bad)"></div></li>`).join('')}</ul>
      ${rule('BR-14 · a setback is complete only when the lesson and next try are filled in.')}
    </div>
  </div>`;
};

/* ---------- Dream & goals (FR-03, FR-04, BR-06) – Dreams page gains "current dream" and goal life areas ---------- */
SCREENS.dream = () => {
  const dream = activeDream();
  const err = state.dreamError;
  return `
  ${head('dream', 'Dream conversion system', 'Dream & Goals', 'All your dreams, as today. Mark one as your current dream: the Daily Log, launch stage and weekly summary follow it.', ['FR-03', 'FR-04', 'BR-06', 'D-66-3', 'D-66-7'], '', 'Dreams')}
  ${!state.currentChosen ? `<div class="banner info is-new"><div class="grow">We marked <b>${esc(dream.title)}</b> as your current dream because you changed it most recently. Change it any time. ${NEW}</div><button class="btn small primary" data-act="keepCurrent">Keep this one</button></div>` : ''}
  <div class="card dream"><h2>My dreams</h2>
    <div class="table-wrap"><table><thead><tr><th>Dream</th><th>Vision area</th><th>Status</th><th>Target</th><th class="th-new">Current dream</th></tr></thead><tbody>
      ${state.dreams.map((d) => `<tr><td><b>${esc(d.title)}</b></td><td>${esc(d.area)}</td><td><span class="badge ${d.status === 'Completed' ? 'ok' : ''}">${d.status}</span></td><td>${fmt(d.target)}</td>
        <td>${d.active ? '<span class="badge brand">★ Current dream</span>' : d.status === 'Completed' ? '<span class="muted small">–</span>' : `<button class="btn small" data-act="makeCurrent" data-id="${d.id}">Make current</button>`}</td></tr>`).join('')}
    </tbody></table></div>
    ${rule('BR-06 / D-66-3 · one current dream. Moving the mark does not pause or change any dream; statuses stay as you set them.')}
  </div>
  <form class="card dream" style="margin-top:14px" data-form="dream" novalidate>
    <h2>${esc(dream.title)} <span class="badge brand">★ Current</span></h2>
    <label class="field">My dream<input type="text" name="title" value="${esc(dream.title)}"></label>
    <label class="field">What it looks like<textarea name="looksLike">${esc(dream.looksLike)}</textarea></label>
    <label class="field ${err ? 'error' : ''}">Why it matters <span class="hint">(required)</span><textarea name="why" aria-invalid="${!!err}" aria-describedby="why-err">${esc(state.dreamWhyDraft ?? dream.why)}</textarea>${err ? `<div class="err" id="why-err">${esc(err)}</div>` : ''}</label>
    <label class="field">Target date<input type="date" name="target" value="${dream.target}"></label>
    <button class="btn primary small">Save dream</button>
    <span class="small muted"> Tip: clear “why it matters” and save to see the check (FR-03).</span>
  </form>
  <div class="card dream" style="margin-top:14px">
    <h2>Goals of the current dream <span class="badge">${activeGoals().length}</span></h2>
    <div class="table-wrap"><table><thead><tr><th>#</th><th>Goal</th><th class="th-new">Life area</th><th>How you'll know it's done</th><th>Target</th><th>Steps</th></tr></thead><tbody>
      ${activeGoals().map((g) => { const st = stepsOf(g.id); return `<tr><td>${g.order}</td><td><b>${esc(g.title)}</b> ${goalDone(g) ? '<span class="badge ok">Done</span>' : ''}</td><td><span class="badge">${esc(g.area)}</span></td><td class="small">${esc(g.doneWell)}</td><td>${fmt(g.target)}</td>
        <td><a href="#/steps" data-act="goSteps" data-id="${g.id}">${st.filter((x) => x.done).length} of ${st.length} steps</a></td></tr>`; }).join('')}
    </tbody></table></div>
    <p class="small muted">● New in V66. Life areas are your Vision Areas; each goal starts with its dream’s area (D-66-7).</p>
    <details style="margin-top:10px"><summary><b>Add a goal</b></summary>
      <form data-form="addGoal" style="margin-top:8px">
        <label class="field">Goal<input type="text" name="title" required></label>
        <div class="grid g2"><label class="field">Life area ${NEW}<select name="area">${areaOptions(dream.area)}</select></label><label class="field">Target date<input type="date" name="target" required></label></div>
        <label class="field">How you'll know it's done<input type="text" name="doneWell" required></label>
        <button class="btn primary small">Add goal</button>
      </form></details>
    ${rule('FR-04 · a new goal shows “0 of 0 steps”.')}
  </div>`;
};

/* ---------- Steps (FR-05, BR-07, BR-08) ---------- */
SCREENS.steps = () => {
  const goals = activeGoals();
  const goalId = state.stepsGoal || goals[0]?.id;
  const goal = goalById(goalId);
  const steps = stepsOf(goalId);
  const mon = mondayOf(today());
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(mon, (i - 2) * 7));
  const wk = stepCompletion(mon);
  return `
  ${head('dream', 'Dream conversion system', 'Steps', 'Your steps, with four new columns: backup path, switch trigger, active path and planned week.', ['FR-05', 'BR-07', 'BR-08', 'FR-10'], '', 'Steps')}
  <div class="grid g4" style="margin-bottom:14px">
    <div class="card kpi"><div class="num">${pct(wk.pct)}</div><div class="lbl">Done this week (${wk.done} of ${wk.planned})</div></div>
    <div class="card kpi"><div class="num">${activeSteps().filter((s) => !s.done && needsBackup(s)).length}</div><div class="lbl">Open steps with no backup path</div></div>
    <div class="card kpi"><div class="num">${activeSteps().filter((s) => s.activePath === 'Backup').length}</div><div class="lbl">On the backup path</div></div>
    <div class="card kpi"><div class="num">${activeSteps().filter((s) => s.done).length}/${activeSteps().length}</div><div class="lbl">All steps done</div></div>
  </div>
  <div class="card dream">
    <div class="row between"><label class="field" style="margin:0">Goal<select data-act="stepsGoal">${goals.map((g) => `<option value="${g.id}" ${g.id === goalId ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</select></label>
      <span class="badge">${esc(goal.area)}</span></div>
    <div class="table-wrap" style="margin-top:10px"><table>
      <thead><tr><th>Order</th><th>Step</th><th class="th-new">Backup path</th><th class="th-new">Switch when…</th><th class="th-new">Active path</th><th class="th-new">Planned week</th><th>Done</th></tr></thead>
      <tbody>${steps.map((s, i) => `<tr class="${needsBackup(s) ? 'flag' : ''}">
        <td><div class="row" style="gap:2px"><b>${s.order}</b><button class="btn ghost small" data-act="moveStep" data-id="${s.id}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move ${esc(s.title)} up">↑</button><button class="btn ghost small" data-act="moveStep" data-id="${s.id}" data-d="1" ${i === steps.length - 1 ? 'disabled' : ''} aria-label="Move ${esc(s.title)} down">↓</button></div></td>
        <td>${esc(s.title)}</td>
        <td>${needsBackup(s) ? '<span class="badge warn">Add a backup path</span>' : ''}<input type="text" data-act="stepField" data-f="backup" data-id="${s.id}" value="${esc(s.backup)}" aria-label="Backup path for ${esc(s.title)}" placeholder="Another way to get there" style="width:100%;padding:5px;border:1px solid #cfd4dc;border-radius:6px;margin-top:4px"></td>
        <td><input type="text" data-act="stepField" data-f="trigger" data-id="${s.id}" value="${esc(s.trigger)}" aria-label="Switch trigger for ${esc(s.title)}" placeholder="When to switch" style="width:100%;padding:5px;border:1px solid #cfd4dc;border-radius:6px"></td>
        <td><div class="seg">${['Main', 'Backup'].map((p) => `<button type="button" data-act="stepPath" data-id="${s.id}" data-v="${p}" aria-pressed="${s.activePath === p}" ${p === 'Backup' && needsBackup(s) ? 'disabled' : ''}>${p}</button>`).join('')}</div></td>
        <td><select data-act="stepWeek" data-id="${s.id}" aria-label="Planned week for ${esc(s.title)}"><option value="">Not planned</option>${weeks.map((w) => `<option value="${w}" ${s.week === w ? 'selected' : ''}>${w === mon ? 'This week' : 'Week of ' + fmt(w)}</option>`).join('')}</select></td>
        <td><input type="checkbox" data-act="stepDone" data-id="${s.id}" ${s.done ? 'checked' : ''} aria-label="Done: ${esc(s.title)}"></td>
      </tr>`).join('') || '<tr><td colspan="7" class="muted">No steps yet.</td></tr>'}</tbody></table></div>
    <form class="row" data-form="addStep" data-goal="${goalId}" style="margin-top:10px">
      <input type="text" name="title" required placeholder="New step" aria-label="New step" style="flex:2;min-width:160px;padding:6px;border:1px solid #cfd4dc;border-radius:6px">
      <input type="text" name="backup" placeholder="Backup path (you can add it later)" aria-label="Backup path" style="flex:2;min-width:160px;padding:6px;border:1px solid #cfd4dc;border-radius:6px">
      <button class="btn small primary">Add step</button>
    </form>
    <p class="small muted">● New in V66. Order, status, priority, dates and the rest of the existing steps table stay as today (shortened here).</p>
    ${rule('FR-05 · a step with no backup path still saves, and is flagged “Add a backup path” here and in the weekly review. BR-08 · step completion % = steps done ÷ steps planned for that week.')}
  </div>`;
};

/* ---------- Chain assessment (FR-18, BR-11) – Assessment page keeps its quick check and gains a full check ---------- */
SCREENS.chain = () => {
  const top = head('dream', 'Dream conversion system', 'Chain Assessment', 'Your quick check stays as it is. The new full check has 18 statements and names your focus chain.', ['FR-18', 'BR-11', 'D-66-4', 'BO-6'], '', 'Assessment');
  const tabBar = tabs('chainTab', state.chainTab, [['quick', 'Quick check'], ['full', 'Full check', true]]);
  if (state.chainTab === 'quick') {
    const qd = state.quickDraft || {};
    return `${top}${tabBar}
    <form class="card" data-form="quick"><h2>Quick check <span class="badge">Existing, unchanged</span></h2>
      <p class="small muted">One statement per chain, 1 to 5. A low score shows a weak area.</p>
      ${CHAINS.map((c, i) => `<div class="statement"><p><b>${esc(c.label)}:</b> ${esc(QUICK_CHECK[i])}</p>
        <div class="seg" role="group" aria-label="${esc(c.label)}">${[1, 2, 3, 4, 5].map((v) => `<button type="button" data-act="quickAnswer" data-i="${c.n}" data-v="${v}" aria-pressed="${qd[c.n] === v}">${v}</button>`).join('')}</div></div>`).join('')}
      <button class="btn primary small" style="margin-top:10px" ${Object.keys(qd).length === 6 ? '' : 'disabled'}>Save quick check</button>
    </form>
    <div class="card" style="margin-top:14px"><h2>Quick check history</h2><div class="table-wrap"><table><thead><tr><th>Date</th>${CHAINS.map((c) => `<th>${c.n}</th>`).join('')}</tr></thead><tbody>
      ${[...state.quickChecks].reverse().map((t) => `<tr><td>${fmtDay(t.date)}</td>${CHAINS.map((c) => `<td>${t.scores[c.n]}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  }
  const take = lastChainTake();
  const retake = chainRetakeOn();
  const locked = retake && retake > today();
  const draft = state.chainDraft || [];
  const answered = draft.filter(Boolean).length;
  return `${top}${tabBar}
  ${take ? `<div class="card dream"><h2>Latest full check · ${fmtLong(take.date)}</h2>
    <div class="grid g3">${CHAINS.map((c) => `<div><div class="row between small"><span>${c.n}. ${esc(c.label)} ${c.n === take.focus ? '<span class="badge bad">Focus chain</span>' : ''}</span><b>${take.scores[c.n]}/10</b></div>${bar(take.scores[c.n] * 10, 'dream')}</div>`).join('')}</div>
    ${rule('BR-11 · chain score = average of its three statements, rounded. The highest is the focus chain; a tie goes to the lower chain number. Retake opens 30 days after the last full check.')}
    <p>${locked ? `<span class="badge lock">🔒 Next full check opens ${fmtLong(retake)}</span>` : '<span class="badge ok">Full check is open</span>'} <a href="#/chainplans">Open the plan for ${esc(chainLabel(take.focus))}</a></p></div>` : ''}
  ${locked ? '' : `<form class="card" style="margin-top:14px" data-form="chain">
    <h2>${take ? 'Retake' : 'Take'} the full check <span class="small muted">${answered} of 18</span></h2>
    <div class="banner warn"><div class="grow small">Statements are original placeholder wording, pending content review (Q-66-1). A high score means the chain holds you back more.</div></div>
    ${CHAINS.map((c, ci) => `<h3>${c.n}. ${esc(c.label)}</h3>${c.statements.map((st, si) => { const i = ci * 3 + si; return `<div class="statement"><p>${esc(st)}</p>
      <div class="scale" role="group" aria-label="${esc(st)}">${Array.from({ length: 10 }, (_, k) => `<button type="button" data-act="chainAnswer" data-i="${i}" data-v="${k + 1}" aria-pressed="${draft[i] === k + 1}">${k + 1}</button>`).join('')}</div>
      <div class="small muted">1 = not true of me · 10 = very true of me</div></div>`; }).join('')}`).join('')}
    <div class="row" style="margin-top:12px"><button class="btn primary" ${answered === 18 ? '' : 'disabled'}>See my chain scores</button></div>
  </form>`}
  <div class="card" style="margin-top:14px"><h2>Full check history</h2><div class="table-wrap"><table><thead><tr><th>Date</th>${CHAINS.map((c) => `<th>${c.n}</th>`).join('')}<th>Focus</th></tr></thead><tbody>
    ${[...state.chainTakes].reverse().map((t) => `<tr><td>${fmtDay(t.date)}</td>${CHAINS.map((c) => `<td>${t.scores[c.n]}</td>`).join('')}<td>${esc(chainLabel(t.focus))}</td></tr>`).join('')}
  </tbody></table></div><p class="small muted">Quick checks and full checks are kept apart and never converted.</p></div>`;
};

/* ---------- Chain plans (FR-19) ---------- */
SCREENS.chainplans = () => {
  const take = lastChainTake();
  const order = take ? [...CHAINS].sort((a, b) => (b.n === take.focus) - (a.n === take.focus) || take.scores[b.n] - take.scores[a.n] || a.n - b.n) : CHAINS;
  return `
  ${head('dream', 'Dream conversion system', 'Chain Plans', 'One plan per chain. Your focus chain comes first.', ['FR-19', 'NFR-03'])}
  <div class="banner info"><div class="grow small">Your inner blockers stay on their own page and stay private. Those linked to a chain are listed under its plan, read only.</div></div>
  ${order.map((c) => { const p = state.chainPlans[c.n]; const focus = take && take.focus === c.n; return `
    <form class="card dream" style="margin-bottom:14px" data-form="chainPlan" data-n="${c.n}">
      <h2>${c.n}. ${esc(c.label)} ${focus ? '<span class="badge bad">Focus chain</span>' : ''} ${take ? `<span class="badge">${take.scores[c.n]}/10</span>` : ''}</h2>
      ${state.innerBlockers.filter((b) => b.chain === c.n).map((b) => `<div class="small muted">Linked inner blocker: “${esc(b.blocker)}” · practice: ${esc(b.practice)}</div>`).join('')}
      <div class="grid g2">
        <label class="field">Limiting belief<textarea name="belief">${esc(p.belief)}</textarea></label>
        <label class="field">Counter-statement<textarea name="counter">${esc(p.counter)}</textarea></label>
      </div>
      <label class="field">This week's action<input type="text" name="action" value="${esc(p.action)}"></label>
      <div class="row between"><label class="field" style="margin:0">Status<select name="status">${['Not started', 'Working on it', 'Weaker now'].map((s) => `<option ${p.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <button class="btn small primary">Save plan</button></div>
    </form>`; }).join('')}`;
};

/* ---------- Passion check (FR-23, BR-15) ---------- */
SCREENS.passion = () => {
  const mon = mondayOf(today());
  const mine = state.passion.find((p) => p.week === mon);
  const draft = state.passionDraft ?? (mine ? mine.energy : null);
  const history = [...state.passion].sort((a, b) => a.week.localeCompare(b.week)).slice(-8);
  return `
  ${head('dream', 'Dream conversion system', 'Passion Check', 'Once a week: how much energy do you have for your dream?', ['FR-23', 'BR-15'])}
  ${lowPassion() ? `<div class="banner warn"><div class="grow"><b>Two low weeks in a row.</b> That happens to everyone. Take two minutes to read why your dream matters, and change it if it no longer fits.<br><i>“${esc(activeDream().why)}”</i></div><a class="btn small" href="#/dream">Look at my why</a></div>` : ''}
  <div class="grid g2">
    <form class="card dream" data-form="passion">
      <h2>Week of ${fmt(mon)} ${mine ? '<span class="badge ok">Done</span>' : ''}</h2>
      <fieldset><legend>Energy for my dream</legend>
        <div class="scale">${[1, 2, 3, 4, 5].map((v) => `<button type="button" data-act="passionEnergy" data-v="${v}" aria-pressed="${draft === v}">${v}</button>`).join('')}</div>
        <div class="small muted">1 = none · 5 = fired up</div></fieldset>
      <label class="field">Why my dream matters this week<textarea name="why">${esc(mine ? mine.why : '')}</textarea></label>
      <button class="btn primary small" ${draft ? '' : 'disabled'}>Save passion check</button>
      ${rule('BR-15 · two checks in a row at 2 or lower show a prompt to revisit why the dream matters. Try saving a 1 or 2 this week.')}
    </form>
    <div class="card"><h2>Last weeks</h2>${barChart(history.map((p) => ({ label: fmt(p.week), value: p.energy, color: p.energy <= 2 ? '#b3261e' : '#b5532b' })), { max: 5 })}
      <p class="small muted">The daily attitude check-in on Today stays as it is; this is a separate weekly check (D-66-13).</p></div>
  </div>`;
};

/* ---------- Guided setup (FR-02) ---------- */
SCREENS.setup = () => {
  const take = lastChainTake();
  const steps = [
    ['profile', 'Profile assessment', !!lastProfile()],
    ['chain', 'Chain assessment', !!take],
    ['dream', 'Your dream', !!(activeDream() && activeDream().why)],
    ['dream', 'Goals', activeGoals().length > 0],
    ['steps', 'Steps with backup paths', activeSteps().some((s) => !needsBackup(s))],
    ['chainplans', 'Focus-chain plan', !!(take && state.chainPlans[take.focus].action)],
  ];
  const next = steps.findIndex((s) => !s[2]);
  return `
  ${head('core', 'Start here', 'Guided setup', 'A checklist at the top of Build my plan: six steps from knowing where you are to a full plan. About 60 minutes.', ['FR-02', 'NFR-02', 'R-02'], '', 'Build my plan')}
  <div class="stepper">${steps.map(([r, l, done], i) => `<a href="#/${r}" class="${done ? 'done' : i === next ? 'next' : ''}"><div class="num">STEP ${i + 1}</div><b>${l}</b><div class="small">${done ? '✓ Done' : i === next ? 'Next' : 'Later'}</div></a>`).join('')}</div>
  <div class="card" style="margin-top:14px"><p class="small" style="margin:0">Build my plan’s seven stages, AI help included, stay unchanged below this checklist.</p></div>`;
};

/* ---------- Review notes ---------- */
SCREENS.notes = () => `
  ${head('core', 'For reviewers', 'Review notes', 'What this mock-up shows, the decisions behind it, and what to try. See docs/VMS_BRD_V66.0.0.md.', ['BRD V66'], '', 'none')}
  <div class="banner ok"><div class="grow"><b>Keep everything, add what is missing (D-66-1).</b> No page, menu item, table or record is removed or merged. <span class="badge kind-new">New page</span> marks the 9 new pages; <span class="badge kind-ext">Existing page · extended</span> marks the 10 existing pages that gain something; ${NEW} and a dashed outline mark each new part.</div></div>
  <div class="grid g2 notes">
    <div class="card"><h2>Decisions</h2><ul>
      <li><b>D-66-2</b> World English Bible, Proverbs 1–31.</li>
      <li><b>D-66-3</b> One <i>current dream</i>; other dreams keep their status.</li>
      <li><b>D-66-4</b> Full chain check (18, 1–10) beside the quick check.</li>
      <li><b>D-66-5</b> Partner stages are a view; only “In talks” is added.</li>
      <li><b>D-66-6</b> Task diligence % beside the Diligence checklist.</li>
      <li><b>D-66-7</b> Life areas are your Vision Areas.</li>
      <li><b>D-66-8</b> Modules done by their rule <i>or</i> an action step.</li>
      <li><b>D-66-9</b> New sidebar; every other page under More tools.</li>
      <li><b>D-66-10</b> AI, coaching and share links unchanged.</li>
      <li><b>D-66-16</b> V58 is committed first.</li>
    </ul></div>
    <div class="card"><h2>Try these rules</h2><ul>
      <li>Tasks › Today’s top 3: add a fourth task → limit dialog (BR-04).</li>
      <li>Daily Log: read, capture, plan, reflect → day complete and streak (BR-02).</li>
      <li>“Pretend today is” → chapter changes (BR-01); 20 Dec opens the weekly fields (BR-16).</li>
      <li>Session Path: open module 4 → stays locked (BR-12).</li>
      <li>Setbacks: “Mark complete” with no lesson → refused (BR-14).</li>
      <li>Passion: save 1 or 2 this week → prompt (BR-15).</li>
      <li>Steps: tick every step of a goal → launch stage moves (BR-09).</li>
      <li>Dream & Goals: clear “why it matters” and save → refused (FR-03); “Make current” moves the star only (BR-06).</li>
      <li>Gaps & Partners: set Lina to “Agreed” → stage moves, Dashboard counts her (BR-13).</li>
      <li>Chain Assessment › Full check: set the date to 20 Dec to retake; a tie → lower chain number (BR-11).</li>
      <li>Profile: set the date to 19 Dec to retake (BR-10).</li>
    </ul></div>
    <div class="card"><h2>More tools (unchanged pages)</h2><div class="row">${MORE_TOOLS.map((t) => `<a class="btn small" href="#/${t.route}">${esc(t.label)}</a>`).join('')}</div>
      <p class="small muted">Each still works as today; a few get a small addition.</p></div>
    <div class="card"><h2>Still open</h2><ul>
      <li>Q-66-1 Who writes the 15 action steps and 18 chain statements.</li>
      <li>Q-66-2 Seven booster engines vs the five counted.</li>
      <li>Q-66-3 Can a user hide the Wisdom group?</li>
      <li>Q-66-4 Can experienced users skip a locked module? (No here.)</li>
      <li>Q-66-5 Which professional-help links to show.</li>
    </ul></div>
  </div>`;

/* ---------- More tools: existing pages, kept (D-66-1, D-66-9) ---------- */
MORE_TOOLS.forEach((t) => {
  const changed = t.v66 !== 'No change.';
  SCREENS[t.route] = () => {
    const e = peekDay(today());
    const todayCard = t.route === 'today' ? `<div class="card wisdom is-new" style="margin-top:14px"><h2>Daily Log ${NEW}</h2>
      <div class="routine">${[['read', 'Read'], ['captured', 'Captured'], ['planned', 'Planned'], ['reflected', 'Reflected']].map(([k, l]) => `<div class="r ${e[k] ? 'on' : ''}"><b>${e[k] ? '✓' : '○'} ${l}</b></div>`).join('')}</div>
      <a class="btn small primary" href="#/daily">Open the Daily Log</a> <span class="badge brand">Streak: ${streak()} days</span></div>` : '';
    return `
    ${head('core', 'More tools', t.label, esc(t.desc), ['D-66-1', 'D-66-9'], '', changed ? t.label : 'same')}
    <div class="card"><h2>This page stays as it is</h2><p style="margin:0">${esc(t.desc)} Everything on it works as today, and none of its data changes.</p></div>
    <div class="card ${changed ? 'is-new' : ''}" style="margin-top:14px"><h2>In V66 ${changed ? NEW : ''}</h2><p style="margin:0">${esc(t.v66)}</p></div>
    ${todayCard}`;
  };
});
SCREENS.admin = () => `
  ${head('core', 'Admin', 'Admin pages', 'Coaching, users, roles, security access, cohorts, AI settings, security log and two-step sign-in.', ['D-66-10'], '', 'same')}
  <div class="card"><p style="margin:0">Shown only with a permission, exactly as today. V66 changes nothing here. The account menu and the Dream Coach also stay.</p></div>`;

const byId = (list, id) => list.find((x) => x.id === Number(id));

const ACTIONS = {
  toggleGroup(el) {
    const id = el.dataset.id;
    const current = groupOf(route());
    if (current && current.id === id) { toast('This group stays open while you are on one of its pages.'); return; }
    state.navOpen[id] = !state.navOpen[id];
  },
  weekNav(el) { state.reviewWeek = addDays(state.reviewWeek || mondayOf(today()), Number(el.dataset.d)); },
  monthNav(el) { state.reviewMonth = el.dataset.m; },
  pickVerse(el) { dayEntry(today()).pickRef = el.dataset.ref; },
  markRead() { dayEntry(today()).read = true; toast('Read ✓'); },
  applied(el) { dayEntry(today()).applied = el.dataset.v; },
  taskRight(el) { byId(state.tasks, el.dataset.id).right = el.dataset.v === 'true'; },
  taskQuality(el) { byId(state.tasks, el.dataset.id).quality = Number(el.dataset.v); },
  taskDone(el) { byId(state.tasks, el.dataset.id).finished = el.checked; },
  delTask(el) {
    const t = byId(state.tasks, el.dataset.id);
    state.tasks = state.tasks.filter((x) => x !== t);
    toast(`Removed “${t.title}”.`, () => { state.tasks.push(t); save(); render(); });
  },
  verseArea(el) { state.verseArea = el.dataset.v; },
  relCheck(el) { byId(state.relationships, el.dataset.id).checks[Number(el.dataset.i)] = el.checked; },
  relStatus(el) { const r = byId(state.relationships, el.dataset.id); r.status = r.status === 'Open' ? 'Resolved' : 'Open'; },
  profileAnswer(el) { (state.profileDraft ||= [])[Number(el.dataset.i)] = Number(el.dataset.v); },
  chainAnswer(el) { (state.chainDraft ||= [])[Number(el.dataset.i)] = Number(el.dataset.v); },
  openSession(el) {
    const n = Number(el.dataset.n);
    if (sessionState(n) === 'locked') {
      let pending = n - 1; while (pending > 1 && sessionState(pending) === 'locked') pending -= 1;
      dialog(`<div class="dlg-body"><h2>Session ${n} is still locked</h2><p>Session ${n} opens when you finish the action step of session ${n - 1}.</p>
        <div class="banner info"><div class="grow"><b>Waiting on session ${pending}:</b> ${esc(SESSIONS[pending - 1][1])}</div></div></div>
        <div class="dlg-actions"><button class="btn" data-close>Close</button><button class="btn primary" id="goPending">Go to session ${pending}</button></div>`,
      (d) => { d.querySelector('#goPending').onclick = () => { state.openSession = pending; d.close(); save(); render(); }; });
      return;
    }
    state.openSession = state.openSession === n ? null : n;
  },
  sessionDone(el) {
    const n = Number(el.dataset.n);
    state.sessions[n] = { ...(state.sessions[n] || {}), done: true, doneOn: today(), doneBy: 'action' };
    state.openSession = n < 15 ? n + 1 : null;
    toast(n < 15 ? `Session ${n + 1} is now open.` : 'You finished all 15 sessions!');
  },
  tasksTab(el) { state.tasksTab = el.dataset.v; },
  gapsTab(el) { state.gapsTab = el.dataset.v; },
  chainTab(el) { state.chainTab = el.dataset.v; },
  quickAnswer(el) { (state.quickDraft ||= {})[el.dataset.i] = Number(el.dataset.v); },
  planRequest(el) { state.requestFor = Number(el.dataset.id); },
  setbackComplete(el) {
    const s = byId(state.setbacks, el.dataset.id);
    if (!canComplete(s)) { document.getElementById(`sb-err-${s.id}`).textContent = 'Add the lesson and your next try first. Then you can close it.'; return 'noRender'; }
    s.status = 'Complete'; toast('Closed with a lesson and a next try.');
  },
  keepCurrent() { state.currentChosen = true; toast(`Current dream: ${activeDream().title}`); },
  makeCurrent(el) {
    state.dreams.forEach((d) => { d.active = d.id === Number(el.dataset.id); });
    state.currentChosen = true; state.stepsGoal = null;
    toast(`Current dream: ${activeDream().title}. No dream was paused or changed.`);
  },
  goSteps(el) { state.stepsGoal = Number(el.dataset.id); },
  moveStep(el) {
    const s = byId(state.steps, el.dataset.id);
    const list = stepsOf(s.goalId);
    const i = list.indexOf(s); const j = i + Number(el.dataset.d);
    [list[i].order, list[j].order] = [list[j].order, list[i].order];
  },
  stepPath(el) { byId(state.steps, el.dataset.id).activePath = el.dataset.v; },
  stepDone(el) { const s = byId(state.steps, el.dataset.id); s.done = el.checked; s.doneOn = el.checked ? today() : null; const g = goalById(s.goalId); if (el.checked && goalDone(g)) toast(`Goal done: ${g.title}. Launch stage updated.`); },
  passionEnergy(el) { state.passionDraft = Number(el.dataset.v); },
};

/* Inputs that save as you type (on change). */
const CHANGES = {
  partnerStatus(el) { const p = byId(state.partners, el.dataset.id); p.status = el.value.replace(' (new)', ''); p.statusDate = today(); toast(`${p.name}: ${p.status} → stage ${STAGE_OF[p.status]}`); },
  verseSearch(el) { state.verseQuery = el.value; return 'keepFocus'; },
  gapSource(el) { byId(state.gaps, el.dataset.id).source = el.value; toast('Source saved.'); },
  requestResult(el) { byId(state.requests, el.dataset.id).result = el.value; toast('Result saved.'); },
  setbackField(el) { byId(state.setbacks, el.dataset.id)[el.dataset.f] = el.value; },
  sessionNote(el) { state.sessions[el.dataset.n] = { ...(state.sessions[el.dataset.n] || { done: false }), note: el.value }; return 'noRender'; },
  stepField(el) { byId(state.steps, el.dataset.id)[el.dataset.f] = el.value; },
  stepWeek(el) { byId(state.steps, el.dataset.id).week = el.value || null; },
  stepsGoal(el) { state.stepsGoal = Number(el.value); },
};

const FORMS = {
  weeklyReview(f, data) {
    const mon = state.reviewWeek || mondayOf(today());
    state.weeklyForm = { completed: data.completed, delayed: data.delayed, blocked: data.blocked, lessons: data.lessons, next: data.next, checklist: DILIGENCE_CHECKLIST.map((_, i) => !!data[`d${i}`]) };
    const prev = state.reviews[mon] || {};
    state.reviews[mon] = { topVerseId: data.topVerseId === undefined ? prev.topVerseId : Number(data.topVerseId) || null, focus: data.focus === undefined ? prev.focus : data.focus, saved: true };
    toast('Weekly review saved.');
  },
  monthlyReview(f, data) {
    const goals = {}; Object.entries(data).forEach(([k, v]) => { if (k.startsWith('g')) goals[k.slice(1)] = v; });
    state.monthNotes[f.dataset.m] = { goals, change: data.change, saved: true };
    state.monthlyForm = { summary: data.summary, lessons: data.lessons, next: data.next };
    toast('Monthly review saved.');
  },
  verseOfDay(f, data) {
    const e = dayEntry(today());
    if (!data.ownWords.trim()) return;
    const ofDay = !e.verseId;
    const v = { id: newId(), date: today(), ref: data.ref, ownWords: data.ownWords, area: data.area, why: data.why, ofDay };
    state.verses.push(v);
    if (ofDay) { e.verseId = v.id; e.captured = true; toast('Saved as your verse of the day. It is in your library too.'); } else toast('Added to your library.');
  },
  todayPlan(f, data) {
    const e = dayEntry(today());
    e.action = data.action ?? e.action;
    e.topStepId = Number(data.topStepId) || null;
    e.stepDone = !!data.stepDone;
    e.minutes = Number(data.minutes) || 0;
    if (e.topStepId && e.stepDone) { const s = stepById(e.topStepId); s.done = true; s.doneOn = today(); }
    e.planned = !!(e.action && e.action.trim() && e.topStepId);
    toast(e.planned ? 'Today is planned.' : 'Saved. Add an action and a top step to count today as planned.');
  },
  reflection(f, data) {
    const e = dayEntry(today());
    if (!e.applied) { toast('Pick yes, partly or no first.'); return; }
    e.lesson = data.lesson;
    e.reflected = true;
    e.routineSeconds = Math.round((Date.now() - (e.routineStarted || Date.now())) / 1000);
    toast(isComplete(e) ? `Day complete. Streak: ${streak()} days.` : 'Reflection saved.');
  },
  addTask(f, data) {
    const task = { id: newId(), date: today(), title: data.title, goalId: Number(data.goalId) || null, stepId: Number(data.stepId) || null, right: true, quality: null, finished: false };
    if (tasksOn(today()).length >= MAX_TASKS) {
      dialog(`<div class="dlg-body"><h2>You already have 3 top tasks today</h2>
        <p>Three is the limit, so each one gets your best attention. You can replace one with “${esc(task.title)}”, or keep your list as it is.</p>
        ${tasksOn(today()).map((t) => `<label class="check"><input type="radio" name="rep" value="${t.id}"> Replace “${esc(t.title)}”</label>`).join('')}</div>
        <div class="dlg-actions"><button class="btn" data-close>Keep my 3 tasks</button><button class="btn primary" id="doReplace" disabled>Replace</button></div>`,
      (d) => {
        const btn = d.querySelector('#doReplace');
        d.querySelectorAll('input[name=rep]').forEach((r) => { r.onchange = () => { btn.disabled = false; }; });
        btn.onclick = () => { const id = Number(d.querySelector('input[name=rep]:checked').value); state.tasks = state.tasks.filter((t) => t.id !== id); state.tasks.push(task); d.close(); save(); render(); toast('Task replaced.'); };
      });
      return 'noRender';
    }
    state.tasks.push(task);
    toast('Task added.');
  },
  simpleLog(f, data) { state[f.dataset.key].push({ id: newId(), date: today(), ...data }); toast('Saved.'); },
  relationship(f, data) {
    state.relationships.push({ id: newId(), date: today(), person: data.person, what: data.what, checks: [0, 1, 2, 3].map((i) => !!data[`c${i}`]), status: 'Open' });
    toast('Saved.');
  },
  profile() {
    const answers = state.profileDraft;
    const total = answers.reduce((a, b) => a + b, 0);
    state.profiles.push({ date: today(), answers, total, band: profileBand(total) });
    state.profileDraft = [];
    toast(`Your profile: ${profileBand(total)} (${total}/50). Retake opens ${fmt(addDays(today(), 90))}.`);
  },
  chain() {
    const { scores, focus } = scoreChains(state.chainDraft);
    state.chainTakes.push({ date: today(), scale: 'new', scores, focus });
    state.chainDraft = [];
    toast(`Focus chain: ${chainLabel(focus)}. Retake opens ${fmt(addDays(today(), 30))}.`);
  },
  quick() {
    state.quickChecks.push({ date: today(), scores: { ...state.quickDraft } });
    state.quickDraft = {};
    toast('Quick check saved, as today.');
  },
  chainPlan(f, data) { Object.assign(state.chainPlans[f.dataset.n], data); toast('Plan saved.'); },
  addGap(f, data) { state.gaps.push({ id: newId(), goalId: Number(f.dataset.goal), ...data }); toast(data.source ? 'Gap added.' : 'Gap added. It shows “Source needed” until you add one.'); },
  addPartner(f, data) { state.partners.push({ id: newId(), goalId: Number(f.dataset.goal), status: 'Identified', statusDate: today(), ...data }); toast('Partner added as Identified.'); },
  request(f, data) { state.requests.push({ id: newId(), date: today(), ...data, partnerId: Number(data.partnerId) || null, result: '' }); state.requestFor = null; toast('Message saved.'); },
  setback(f, data) { state.setbacks.push({ id: newId(), date: today(), ...data, goalId: Number(data.goalId), status: 'Open' }); toast('Attempt logged.'); },
  dream(f, data) {
    const d = activeDream();
    if (!data.why.trim()) { state.dreamError = 'Please write why this dream matters before saving. It keeps you going when things get hard.'; state.dreamWhyDraft = ''; return; }
    Object.assign(d, data, { updated: today() });
    state.dreamError = null; state.dreamWhyDraft = null;
    toast('Dream saved.');
  },
  addGoal(f, data) {
    const goals = activeGoals();
    state.goals.push({ id: newId(), dreamId: activeDream().id, order: goals.length + 1, ...data });
    toast(`Goal added with 0 of 0 steps.`);
  },
  addStep(f, data) {
    const goalId = Number(f.dataset.goal);
    state.steps.push({ id: newId(), goalId, order: stepsOf(goalId).length + 1, title: data.title, backup: data.backup, trigger: '', activePath: 'Main', week: mondayOf(today()), done: false, doneOn: null });
    toast(data.backup ? 'Step added.' : 'Step added and flagged “Add a backup path”.');
  },
  passion(f, data) {
    const mon = mondayOf(today());
    state.passion = state.passion.filter((p) => p.week !== mon);
    state.passion.push({ week: mon, energy: state.passionDraft, why: data.why });
    state.passionDraft = null;
    toast(lowPassion() ? 'Saved. Two low weeks in a row – see the note above.' : 'Passion check saved.');
  },
};

/* =========================================================================
 * Router and wiring
 * ========================================================================= */
const route = () => (location.hash.replace(/^#\//, '') || 'dashboard').split('?')[0];

function render() {
  let r = route();
  if (!SCREENS[r]) { history.replaceState(null, '', '#/dashboard'); r = 'dashboard'; }
  renderSidebar(r);
  document.getElementById('view').innerHTML = SCREENS[r]();
  document.getElementById('demoDate').value = state.today;
  save();
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || !ACTIONS[el.dataset.act]) return;
  if (el.tagName === 'INPUT' && el.type !== 'radio' && el.type !== 'checkbox') return;
  if (el.tagName === 'A' && el.dataset.act !== 'planRequest' && el.dataset.act !== 'goSteps') e.preventDefault();
  const result = ACTIONS[el.dataset.act](el, e);
  if (result !== 'noRender') { save(); render(); }
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || !CHANGES[el.dataset.act]) return;
  const result = CHANGES[el.dataset.act](el);
  save();
  if (result !== 'noRender') render();
});

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset && el.dataset.act === 'verseSearch') {
    state.verseQuery = el.value;
    const pos = el.selectionStart;
    render();
    const again = document.querySelector('[data-act=verseSearch]');
    again.focus(); again.setSelectionRange(pos, pos);
  }
});

document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-form]');
  if (!f || !FORMS[f.dataset.form]) return;
  e.preventDefault();
  const data = Object.fromEntries(new FormData(f).entries());
  const result = FORMS[f.dataset.form](f, data);
  if (result !== 'noRender') { save(); render(); }
});

document.getElementById('demoDate').addEventListener('change', (e) => {
  if (!e.target.value) return;
  state.today = e.target.value;
  state.reviewWeek = null; state.reviewMonth = null;
  save(); render();
  toast(`Pretending today is ${fmtLong(state.today)}.`);
});
document.getElementById('showTags').addEventListener('change', (e) => { document.body.classList.toggle('hide-tags', !e.target.checked); });
document.getElementById('resetBtn').addEventListener('click', () => { state = seed(); save(); render(); toast('Sample data reset.'); });
document.getElementById('menuBtn').addEventListener('click', () => {
  const open = document.body.classList.toggle('nav-open');
  document.getElementById('menuBtn').setAttribute('aria-expanded', String(open));
});
window.addEventListener('hashchange', () => { document.body.classList.remove('nav-open'); render(); document.getElementById('view').focus(); window.scrollTo(0, 0); });

render();
