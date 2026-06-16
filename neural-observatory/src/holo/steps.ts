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
    body: 'The model receives plain text — it has no idea what the words mean yet.',
    notice: '',
  },
  {
    key: 'tokens',
    title: 'Text breaks into tokens',
    body: 'The sentence is split into pieces, each with a number — its ID in the model’s dictionary.',
    notice: '',
  },
  {
    key: 'vectors',
    title: 'Tokens become meaning',
    body: 'Each ID becomes a list of numbers. Words with similar meaning get similar numbers.',
    notice: '',
  },
  {
    key: 'stack',
    title: 'Many layers think',
    body: 'The numbers climb through dozens of layers. In each one, every word looks at every other to refine its meaning.',
    notice: '',
  },
  {
    key: 'predict',
    title: 'One word out — then repeat',
    body: 'The model scores every word and picks one. It adds that word to the sentence and runs the entire network again — building the answer one word at a time.',
    notice: '',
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
