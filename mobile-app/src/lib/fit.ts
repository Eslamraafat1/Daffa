/** Advance of one character in Alexandria ExtraBold, in ems. Slightly generous, so a sum is never cut. */
const em = (ch: string) => (/[.,\u066b\u066c' ]/.test(ch) ? 0.3 : /[\u2066-\u2069\u200e\u200f]/.test(ch) ? 0 : /[A-Z]/.test(ch) ? 0.76 : 0.65);
/** The largest size, up to `max`, at which one line of `s` fits in `room` at the reader's text scale. */
export const fitSize = (s: string, max: number, room: number, scale = 1) => Math.min(max, Math.floor(room / scale / [...s].reduce((n, ch) => n + em(ch), 0)));
