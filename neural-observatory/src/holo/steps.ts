export type StepKey = 'prompt' | 'tokens' | 'vectors' | 'stack' | 'predict'

export type StepDef = {
  key: StepKey
  title: string
  body: string
  /** the one thing the viewer should actually look at */
  notice: string
}

export const STEPS: StepDef[] = [
  {
    key: 'prompt',
    title: 'Your words go in',
    body: 'The model receives plain text — nothing else. It has no idea what the words mean yet.',
    notice: 'This exact sentence is about to be transformed, step by step.',
  },
  {
    key: 'tokens',
    title: 'Text breaks into tokens',
    body: 'The sentence is chopped into pieces called tokens. Each piece maps to a number — its ID in a 50,000-word dictionary.',
    notice: 'Look at the ID under each chip — that number is ALL the model sees. Not letters.',
  },
  {
    key: 'vectors',
    title: 'Tokens become meaning',
    body: 'Each token ID is looked up in a giant table and becomes a list of hundreds of numbers — a vector.',
    notice: 'Words with similar meaning get similar numbers. "sky" and "blue" sit closer together than "sky" and "?".',
  },
  {
    key: 'stack',
    title: 'Layers think',
    body: 'The vectors rise through stacked layers. In each layer, every word looks at every other word and updates what it means in THIS sentence.',
    notice: 'Watch the glowing dots — those are your words travelling up. By the top, "blue" knows it\'s about the sky, not feeling sad.',
  },
  {
    key: 'predict',
    title: 'It guesses the next word',
    body: 'After the last layer, the model scores every word it knows. The highest probability wins and joins the answer.',
    notice: 'The model never writes a sentence. It only ever picks ONE next word — then the whole loop runs again. That\'s the entire trick.',
  },
]

export type Candidate = { text: string; prob: number }
export type DisplayToken = { text: string; id: number }

/**
 * Baked example so the experience works instantly, before (or without) the
 * in-browser model. Clearly labeled "example" in the HUD until live data
 * replaces it.
 */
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
    { text: ' Sunlight', prob: 0.31 },
    { text: ' The', prob: 0.22 },
    { text: ' Because', prob: 0.17 },
    { text: ' Light', prob: 0.09 },
    { text: ' Blue', prob: 0.05 },
  ] as Candidate[],
  response: ' Sunlight scatters in the atmosphere — blue light scatters most, so the sky looks blue.',
}
