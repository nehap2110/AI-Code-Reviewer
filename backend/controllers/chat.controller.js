const { streamChat } = require("../services/ai.service");
const { asyncHandler } = require("../utils/errorHandler");
const { startSSE, sendEvent } = require("../utils/sse");

/**
  (live streaming)
 * POST /api/chat/stream
 * frontend sent whole talks to the server again
 */
const chatStream = asyncHandler(async (req, res) => {
  const { code, language, review, messages } = req.body;

  const abortController = startSSE(res);

  try {
    const stream = await streamChat({
      code,
      language: language || "javascript",
      review,
      messages,
      signal: abortController.signal,
    });

    for await (const chunk of stream) {
      sendEvent(res, "token", { text: chunk });
    }

    if (abortController.signal.aborted) return;
    sendEvent(res, "done", {});
  } catch (error) {
    if (abortController.signal.aborted) return;

    console.error("Chat stream failed:", error);
    sendEvent(res, "error", { message: "AI service error. Please try again." });
  } finally {
    res.end();
  }
});

module.exports = { chatStream };