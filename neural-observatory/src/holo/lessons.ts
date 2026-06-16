export type LessonKey =
  | 'overview'
  | 'tokenize'
  | 'embed'
  | 'attention'
  | 'layers'
  | 'predict'
  | 'loop'

export type Lesson = {
  key: LessonKey
  /** short tab label */
  tab: string
  title: string
  /** plain-language explanation, 1–2 short sentences */
  explain: string
  /** a concrete worked example, shown in its own styled block */
  example: string
  /** the single "so what" line */
  takeaway: string
}

export const LESSONS: Lesson[] = [
  {
    key: 'overview',
    tab: 'Flow',
    title: 'How a model turns your words into an answer',
    explain:
      'A language model never writes a whole sentence at once. It reads your text, then predicts the single most likely next word — over and over, until the answer is complete.',
    example:
      'You ask: “Why is the sky blue?” The model will build its reply one word at a time: “Sunlight” → “scatters” → “in” → “the” → …',
    takeaway: 'Everything that follows is how it picks each next word.',
  },
  {
    key: 'tokenize',
    tab: 'Tokens',
    title: 'Step 1 — It breaks text into pieces',
    explain:
      'The model doesn’t read letters or whole words. It splits text into “tokens” — common chunks it learned from training. Frequent words stay whole; rare ones break apart.',
    example:
      '“unbelievable” becomes three tokens: “un” · “believ” · “able”. The model saw these chunks millions of times, so it reuses them like LEGO bricks.',
    takeaway: 'Each token is just a number — an ID in a dictionary of ~49,000 pieces.',
  },
  {
    key: 'embed',
    tab: 'Meaning',
    title: 'Step 2 — Each piece becomes a point in “meaning space”',
    explain:
      'Every token ID is turned into a long list of numbers — coordinates. Tokens with similar meaning end up close together; unrelated ones land far apart.',
    example:
      '“king” sits near “queen” and “prince”, but far from “banana”. The model learned these positions so it can do math with meaning.',
    takeaway: 'Meaning is now a location the model can measure distances in.',
  },
  {
    key: 'attention',
    tab: 'Attention',
    title: 'Step 3 — Each word looks at the others (this is the key trick)',
    explain:
      'Every word asks a question — “who here is relevant to me?” — and checks it against every other word. The strongest matches get pulled in, so each word’s meaning is updated by its context.',
    example:
      'In “The cat sat because it was tired,” the word “it” looks back, matches strongly with “cat”, and absorbs its meaning — that’s how the model knows what “it” refers to.',
    takeaway: 'This matching, called attention, is what lets the model understand context.',
  },
  {
    key: 'layers',
    tab: 'Layers',
    title: 'Step 4 — This repeats through many layers',
    explain:
      'That look-and-update doesn’t happen once. It repeats through dozens of stacked layers. Early layers catch grammar; deeper layers capture meaning and intent.',
    example:
      'In this model the words pass through 32 layers, top to bottom — each one refining what every word means in this exact sentence.',
    takeaway: 'By the top layer, every word “knows” its role in your sentence.',
  },
  {
    key: 'predict',
    tab: 'Predict',
    title: 'Step 5 — It scores every possible next word',
    explain:
      'Now the model gives a score to all ~49,000 tokens at once — how likely each is to come next. Those scores are turned into percentages, and one word is chosen.',
    example:
      'After “The sky is”, the scores might be: “blue” 61% · “clear” 14% · “grey” 8% · … · “banana” 0.0001%. It picks “blue”.',
    takeaway: 'The whole dictionary competes; the winner becomes the next word.',
  },
  {
    key: 'loop',
    tab: 'Loop',
    title: 'Step 6 — Add the word, then do it all again',
    explain:
      'The chosen word is added to the text, and the entire process runs again from the start — now with one more word. This repeats until the answer is finished.',
    example:
      'It wrote “blue”, so next it predicts the word after “The sky is blue” — then the word after that, and so on, word by word.',
    takeaway: 'A long answer is just this single trick, repeated many times.',
  },
]

export type Candidate = { text: string; prob: number }
export type DisplayToken = { text: string; id: number }

/** Baked example so the experience works instantly, before the model loads. */
export const EXAMPLE = {
  prompt: 'Why is the sky blue?',
  tokens: [
    { text: 'Why', id: 5195 },
    { text: ' is', id: 314 },
    { text: ' the', id: 254 },
    { text: ' sky', id: 7161 },
    { text: ' blue', id: 4148 },
    { text: '?', id: 47 },
  ] as DisplayToken[],
  candidates: [
    { text: 'blue', prob: 0.61 },
    { text: 'clear', prob: 0.14 },
    { text: 'grey', prob: 0.08 },
    { text: 'bright', prob: 0.05 },
    { text: 'dark', prob: 0.03 },
  ] as Candidate[],
  response: ' Sunlight scatters in the atmosphere — blue light scatters most, so the sky looks blue.',
}

/** A fixed sentence used to demonstrate attention clearly (it → cat). */
export const ATTENTION_DEMO = {
  words: ['The', 'cat', 'sat', 'because', 'it', 'was', 'tired'],
  focusIndex: 4, // "it"
  // illustrative attention strengths from "it" to each word
  weights: [0.05, 0.78, 0.12, 0.03, 0.0, 0.2, 0.35],
}
