/** Text of a case study, with code between backticks. */
export const prose = (text: string) =>
  text
    .split("`")
    .map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));
