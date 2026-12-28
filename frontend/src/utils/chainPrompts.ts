import type { ChainScoreKey } from '../types/vision';

/**
 * V69 (DC-FR-03, D-69-3): one prompt and one example for each field of each chain plan. Original wording.
 * PENDING CONTENT REVIEW (Q-66-1, R-69-4): the content advisor signs these off before public launch; they are
 * listed for review in docs/km-review-v69.csv.
 */
export type ChainPrompt = { prompt: string; example: string };
export type ChainPrompts = { limitingBelief: ChainPrompt; counterStatement: ChainPrompt; weekAction: ChainPrompt };

export const CHAIN_PROMPTS: Record<ChainScoreKey, ChainPrompts> = {
  settlingScore: {
    limitingBelief: {
      prompt: 'What do you tell yourself is good enough?',
      example: 'My job pays the bills, so wanting more would be asking too much.',
    },
    counterStatement: {
      prompt: 'What would you say if you expected more of yourself?',
      example: 'Comfort is a place to start from, and I am allowed to aim higher.',
    },
    weekAction: {
      prompt: 'One small step above your usual this week.',
      example: 'Write down what an excellent year would look like, and pick one part to begin.',
    },
  },
  fearScore: {
    limitingBelief: {
      prompt: 'What do you believe will happen if you try and it does not work?',
      example: 'If my proposal is turned down, people will see that I am not able to do this.',
    },
    counterStatement: {
      prompt: 'What is more true than that?',
      example: 'A try that does not work shows me what to change. It does not decide what I am worth.',
    },
    weekAction: {
      prompt: 'One low-risk try you can finish this week.',
      example: 'Send a one-page draft to one person I trust and ask what is unclear.',
    },
  },
  criticismScore: {
    limitingBelief: {
      prompt: 'What are you afraid someone will say?',
      example: 'If I speak up in the meeting, someone will say my idea is weak.',
    },
    counterStatement: {
      prompt: 'How would you like to hear what others say?',
      example: 'I can keep the useful part of what I hear and leave the rest.',
    },
    weekAction: {
      prompt: 'One thing to do this week where others can see it.',
      example: 'Share one idea at Thursday’s meeting and write down the useful part of the answer.',
    },
  },
  prioritiesScore: {
    limitingBelief: {
      prompt: 'Why does the loud work keep coming first?',
      example: 'I must answer every message at once, or people will think I do not care.',
    },
    counterStatement: {
      prompt: 'What deserves your first hour?',
      example: 'What matters most gets my first hour. Messages can wait until it is done.',
    },
    weekAction: {
      prompt: 'One block of time you will protect this week.',
      example: 'Keep 8 to 9 on three mornings for my dream step, with the phone in another room.',
    },
  },
  persistenceScore: {
    limitingBelief: {
      prompt: 'What do you say to yourself when progress is slow?',
      example: 'If I do not see results in a month, this is not for me.',
    },
    counterStatement: {
      prompt: 'What would keep you going on a slow week?',
      example: 'Slow is still moving. I will judge the plan after I have given it a fair time.',
    },
    weekAction: {
      prompt: 'One thing you stopped that you will pick up again.',
      example: 'Do 20 minutes on the step I left last month, on Tuesday and Friday.',
    },
  },
  visionScore: {
    limitingBelief: {
      prompt: 'What keeps you from naming exactly what you want?',
      example: 'If I name one goal, I will lose all the other chances.',
    },
    counterStatement: {
      prompt: 'What becomes possible when the picture is clear?',
      example: 'A clear aim helps me choose today, and I can change it as I learn.',
    },
    weekAction: {
      prompt: 'One action that makes the picture clearer this week.',
      example: 'Write three sentences: what I want, what it looks like when done, and by when.',
    },
  },
};
