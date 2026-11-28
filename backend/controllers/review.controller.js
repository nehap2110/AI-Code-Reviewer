const { reviewCode, streamReview, analyzeCode, ACTIONS } = require("../services/ai.service.js");
const { analysisToMarkdown } = require("../utils/analysisFormatter");
const History = require("../models/History");
const { asyncHandler } = require("../utils/errorHandler");
const { HISTORY_PREVIEW_LENGTH } = require("../constants");

const VALID_ACTIONS = Object.values(ACTIONS);

/**
 * Build code preview from first line
 */
const buildPreview = (code) => code.trim().split("\n")[0].slice(0, HISTORY_PREVIEW_LENGTH);

/**
 * Submit code for AI review (poora jawab ek saath)
 * POST /api/review
 */
const review = asyncHandler(async (req, res) => {
  const { code, language, action } = req.body;

  // Validate action
  const selectedAction = action || ACTIONS.REVIEW;
  if (!VALID_ACTIONS.includes(selectedAction)) {
    return res.status(400).json({
      success: false,
      message: `Invalid action "${selectedAction}". Must be one of: ${VALID_ACTIONS.join(", ")}`,
    });
  }

  // Call AI service
  const result = await reviewCode({
    code,
    language: language || "javascript",
    action: selectedAction,
  });

  // Save to history if user is authenticated
  if (req.user) {
    await History.create({
      user: req.user._id,
      code,
      preview: buildPreview(code),
      language: language || "javascript",
      action: selectedAction,
      result,
    });
  }

  // Return success response
  res.json({
    success: true,
    review: result,
    action: selectedAction,
    saved: !!req.user,
  });
});

/**
 * SSE ka ek event bhejne ka helper.
 * Format:  event: <naam>\n data: <json>\n\n   (khaali line = event khatam)
 */
const sendEvent = (res, event, data) => {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};

/**
 * Submit code for AI review (live streaming, token by token)
 * POST /api/review/stream
 */
const reviewStream = asyncHandler(async (req, res) => {
  const { code, language, action } = req.body;
  const selectedAction = action || ACTIONS.REVIEW;
  const selectedLanguage = language || "javascript";

  // 1. Browser ko batao: "yeh ek live stream hai, band mat karna"
  res.status(200).set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no", // nginx jaise proxy ko buffer karne se roko
  });
  res.flushHeaders();

  // 2. Agar user ne tab band kiya / Stop dabaya, to AI ko bhi rok do
  const abortController = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) abortController.abort();
  });

  let fullText = "";

  try {
    const stream = await streamReview({
      code,
      language: selectedLanguage,
      action: selectedAction,
      signal: abortController.signal,
    });

    // 3. AI jaise-jaise tukde banata hai, hum seedha frontend ko bhejte jaate hain
    for await (const chunk of stream) {
      fullText += chunk;
      sendEvent(res, "token", { text: chunk });
    }

    if (abortController.signal.aborted) return;

    if (!fullText.trim()) {
      throw new Error("Empty response from AI");
    }

    // 4. Poora jawab aa gaya, ab (login ho to) History mein save karo
    if (req.user) {
      await History.create({
        user: req.user._id,
        code,
        preview: buildPreview(code),
        language: selectedLanguage,
        action: selectedAction,
        result: fullText,
      });
    }

    sendEvent(res, "done", { action: selectedAction, saved: !!req.user });
  } catch (error) {
    // User ne khud roka to error nahi hai
    if (abortController.signal.aborted) return;

    console.error("Streaming review failed:", error);
    sendEvent(res, "error", { message: "AI service error. Please try again." });
  } finally {
    res.end();
  }
});



/**
 * Structured code review (JSON): score, issues with line numbers, improved code
 * POST /api/review/analyze
 */
const analyze = asyncHandler(async (req, res) => {
  const { code, language } = req.body;
  const selectedLanguage = language || "javascript";

  const analysis = await analyzeCode({ code, language: selectedLanguage });

  // History / Saved / Copy / Download ke liye Markdown version bhi banao
  const markdown = analysisToMarkdown(analysis, selectedLanguage);

  if (req.user) {
    await History.create({
      user: req.user._id,
      code,
      preview: buildPreview(code),
      language: selectedLanguage,
      action: ACTIONS.REVIEW,
      result: markdown,
    });
  }

  res.json({
    success: true,
    analysis,
    markdown,
    action: ACTIONS.REVIEW,
    saved: !!req.user,
  });
});

module.exports = { review, reviewStream ,analyze};