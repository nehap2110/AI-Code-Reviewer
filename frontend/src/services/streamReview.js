import api from "./api";

/**
 * Ek SSE event ("event: token\ndata: {...}") ko event-naam aur data mein todta hai
 */
const parseEvent = (raw) => {
  let event = "message";
  const dataLines = [];

  for (const line of raw.split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
  }

  return { event, data: dataLines.length ? JSON.parse(dataLines.join("\n")) : null };
};

/**
 * Backend ke /review/stream se live jawab padhta hai.
 *
 * Axios streaming ke liye achha nahi hai, isliye yahan browser ka `fetch` use hota hai.
 * (EventSource bhi nahi, kyunki wo sirf GET karta hai aur Authorization header nahi bhej sakta.)
 */
export async function streamReview({ code, language, action, signal, onToken, onDone }) {
  const token = localStorage.getItem("token");

  const response = await fetch(`${api.defaults.baseURL}/review/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify({ code, language, action }),
    signal,
  });

  // Validation / rate-limit jaise errors normal JSON mein aate hain (stream shuru hone se pehle)
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    // Network tukdon mein data laata hai. Ek event beech se kat sakta hai,
    // isliye adhoora hissa `buffer` mein rakhte hain aur agle tukde ka intezaar karte hain.
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop();

    for (const raw of events) {
      if (!raw.trim()) continue;
      const { event, data } = parseEvent(raw);

      if (event === "token") onToken?.(data.text);
      else if (event === "done") onDone?.(data);
      else if (event === "error") throw new Error(data.message);
    }
  }
}