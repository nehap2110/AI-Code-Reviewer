/**
 * SSE (Server-Sent Events) ke helpers: live streaming ke liye.
 */

/**
 * Response ko live stream mode mein daalta hai.
 * Ek AbortController return karta hai, jo tab "abort" hota hai jab user Stop dabaye ya tab band kare.
 */
const startSSE = (res) => {
  res.status(200).set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no", // nginx jaise proxy ko buffer karne se roko
  });
  res.flushHeaders();

  const abortController = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) abortController.abort();
  });

  return abortController;
};

const sendEvent = (res, event, data) => {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};

module.exports = { startSSE, sendEvent };