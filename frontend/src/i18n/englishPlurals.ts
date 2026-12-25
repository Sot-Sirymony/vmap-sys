/**
 * V102 (FR-102-24): English texts stand with the right word for their number, "1 goal" or "3 goals", and never
 * show "goal(s)". The rule reads the template, before the values go in, so a title a person wrote is never changed.
 * Khmer has one form for both, so it does not come here.
 */
type Values = Record<string, string | number>;

/** Words that follow a number in the app's texts. */
const NOUNS = new Set(['accounts', 'actions', 'answers', 'areas', 'beliefs', 'blockers', 'changes', 'characters', 'comments',
  'contacts', 'dates', 'days', 'devices', 'disciplines', 'drafts', 'dreams', 'follow-ups', 'gaps', 'goals', 'helpers', 'hours',
  'issues', 'items', 'links', 'messages', 'minutes', 'months', 'obstacles', 'partners', 'parts', 'people', 'points', 'problems',
  'records', 'reminders', 'requests', 'results', 'reviews', 'rows', 'steps', 'strengths', 'suggestions', 'tasks', 'things', 'times',
  'users', 'weeks', 'years', 'figures']);

/** The two words after the number. The first may stand before the noun, as in "3 open steps", but not a small word as in "3 of your goals". */
const NEXT_WORDS = /^ ([A-Za-z-]+)(?: ([a-z-]+))?/;
const SMALL_WORDS = new Set(['of', 'on', 'as', 'in', 'to', 'with', 'under', 'at', 'and', 'or', 'from', 'by']);

const SINGULAR_VERBS: Record<string, string> = { are: 'is', have: 'has', need: 'needs', were: 'was', do: 'does' };

/** The verb of the counted word: the first one before the sentence ends or another number comes, not "you have". */
const VERB = /^([^.{]*?)(?<!\b(?:you|they|I)) (are|have|need|were|do)\b/;

export function englishFor(template: string, values: Values): string {
  const parts = template.split(/(\{\w+\})/);
  let one = false;
  let afterNumber = false;
  let text = '';
  for (const part of parts) {
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    if (name === undefined) {
      text += withWord(part, one, afterNumber);
    } else {
      // A word keeps the number before it: "1 {kind} obstacle(s)".
      afterNumber = /^[\d.,]+$/.test(String(values[name]));
      one = afterNumber ? String(values[name]) === '1' : one;
      text = (one && afterNumber ? text.replace(/\bthese $/, 'this ') : text) + part;
    }
  }
  return text;
}

/** The words after one number, up to the next one. */
function withWord(words: string, one: boolean, afterNumber: boolean): string {
  if (!one) {
    return words.replaceAll('(s)', 's');
  }
  const noun = afterNumber ? countedNoun(words) : undefined;
  if (!noun && !words.includes('(s)')) {
    return words;
  }
  const singular = noun ? words.replace(noun, singularOf(noun)) : words.replaceAll('(s)', '');
  const text = singular
    .replace(VERB, (_, before: string, verb: string) => `${before} ${SINGULAR_VERBS[verb]}`)
    .replace(/^((?: [\w-]+){1,2})(?<! to) (use|keep|fit|start)\b/, '$1 $2s')
    .replace('but are ', 'but is ').replace('that matter ', 'that matters ').replace('person or resources', 'person or resource');
  // One person stays "they"; one thing is "it".
  return noun === 'people' ? text : text.replace(/\bthey are\b/g, 'it is').replace(/\bthey\b/g, 'it')
    .replace(/\bthem\b(?: one at a time)?/g, 'it').replace(/\btheir\b/g, 'its');
}

/** The word of NOUNS that the number counts, or nothing. */
function countedNoun(words: string): string | undefined {
  const [, first, second] = NEXT_WORDS.exec(words) ?? [];
  if (first !== undefined && NOUNS.has(first)) {
    return first;
  }
  return second !== undefined && NOUNS.has(second) && !SMALL_WORDS.has(first) ? second : undefined;
}

function singularOf(noun: string): string {
  return noun === 'people' ? 'person' : noun.slice(0, -1);
}
