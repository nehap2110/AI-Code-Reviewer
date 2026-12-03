import { streamPost } from "./sse";

// Code ke baare mein chat ka live jawab. `messages` = poori baatcheet, aakhri message naya sawal.
export const streamChat = ({ code, language, review, messages, ...handlers }) =>
  streamPost({ path: "/chat/stream", body: { code, language, review, messages }, ...handlers });