export interface ContemplativeSpark {
  id: string;
  category: 'stoic' | 'gratitude' | 'clarity' | 'shadow_work' | 'future_vision' | 'mindfulness';
  categoryLabel: string;
  quote?: {
    text: string;
    author: string;
  };
  prompt: string;
  context: string;
}

export const CONTEMPLATIVE_SPARKS: ContemplativeSpark[] = [
  {
    id: 'stoic-control',
    category: 'stoic',
    categoryLabel: 'Stoic Fortitude',
    quote: {
      text: 'You have power over your mind - not outside events. Realize this, and you will find strength.',
      author: 'Marcus Aurelius',
    },
    prompt: 'What circumstance is currently consuming your mental energy that is outside your direct control? How can you redirect that energy toward your own response and virtue?',
    context: 'Dichotomy of control & emotional mastery',
  },
  {
    id: 'stoic-obstacle',
    category: 'stoic',
    categoryLabel: 'Stoic Fortitude',
    quote: {
      text: 'The impediment to action advances action. What stands in the way becomes the way.',
      author: 'Marcus Aurelius',
    },
    prompt: 'What resistance or obstacle are you facing today? If this obstacle was deliberately placed to teach you something essential, what is the lesson?',
    context: 'Cognitive reframing of friction',
  },
  {
    id: 'clarity-essence',
    category: 'clarity',
    categoryLabel: 'Ruthless Clarity',
    quote: {
      text: 'Simplicity is the ultimate sophistication.',
      author: 'Leonardo da Vinci',
    },
    prompt: 'If you could only accomplish ONE single meaningful outcome this week, which one would make everything else easier or irrelevant?',
    context: 'First principles & 80/20 leverage',
  },
  {
    id: 'clarity-assumption',
    category: 'clarity',
    categoryLabel: 'Ruthless Clarity',
    quote: {
      text: 'The unexamined life is not worth living.',
      author: 'Socrates',
    },
    prompt: 'What unexamined assumption are you making about your current timeline, capabilities, or expectations that might be completely false?',
    context: 'Socratic inquiry into core premises',
  },
  {
    id: 'gratitude-ordinary',
    category: 'gratitude',
    categoryLabel: 'Deep Wonder',
    quote: {
      text: 'Dwell on the beauty of life. Watch the stars, and see yourself running with them.',
      author: 'Marcus Aurelius',
    },
    prompt: 'Describe three micro-moments from the past 48 hours that brought you quiet peace, unexpected warmth, or genuine awe.',
    context: 'Micro-gratitude and present awareness',
  },
  {
    id: 'future-ideal-day',
    category: 'future_vision',
    categoryLabel: 'Future Horizon',
    quote: {
      text: 'The future belongs to those who believe in the beauty of their dreams.',
      author: 'Eleanor Roosevelt',
    },
    prompt: 'Step into yourself three years from now living with complete clarity and purpose. What does an average Tuesday morning look and feel like?',
    context: 'Vivid future anchoring',
  },
  {
    id: 'shadow-unspoken',
    category: 'shadow_work',
    categoryLabel: 'Emotional Honesty',
    quote: {
      text: 'Until you make the unconscious conscious, it will direct your life and you will call it fate.',
      author: 'Carl Jung',
    },
    prompt: 'What is a feeling, frustration, or truth you have been avoiding acknowledging to yourself lately? Write it without judgment.',
    context: 'Radical acceptance & self-compassion',
  },
  {
    id: 'mindful-breath',
    category: 'mindfulness',
    categoryLabel: 'Present Grounding',
    quote: {
      text: 'Feelings come and go like clouds in a windy sky. Conscious breathing is my anchor.',
      author: 'Thich Nhat Hanh',
    },
    prompt: 'Close your eyes for three slow deep breaths. What physical sensations and subtle emotional states are present in your body right at this instant?',
    context: 'Somatic presence check',
  },
];

export function getRandomSpark(): ContemplativeSpark {
  const idx = Math.floor(Math.random() * CONTEMPLATIVE_SPARKS.length);
  return CONTEMPLATIVE_SPARKS[idx] || CONTEMPLATIVE_SPARKS[0];
}
