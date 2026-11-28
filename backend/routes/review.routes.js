const express = require("express");
const { review ,reviewStream,analyze} = require("../controllers/review.controller.js");
const { optionalAuth } = require("../middleware/auth.middleware");
const { reviewLimiter } = require("../middleware/rateLimiter");
const { validateReview } = require("../middleware/validation");

const router = express.Router();

/**
 * @swagger
 * /api/review:
 *   post:
 *     summary: Submit a code review request
 *     tags: [Review]
 *     responses:
 *       200:
 *         description: Returns the AI review result
 */



router.post("/", reviewLimiter, optionalAuth, validateReview, review);
router.post("/analyze", reviewLimiter, optionalAuth, validateReview, analyze);
router.post("/stream", reviewLimiter, optionalAuth, validateReview, reviewStream);

module.exports = router;

