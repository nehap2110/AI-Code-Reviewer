import { streamPost } from "./sse";

// Review / Explain / Fix Bugs / Optimize / Tests ka live jawab
export const streamReview = ({ code, language, action, ...handlers }) =>
  streamPost({ path: "/review/stream", body: { code, language, action }, ...handlers });