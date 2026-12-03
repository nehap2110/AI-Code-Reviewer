const express = require("express");
const { chatStream } = require("../controllers/chat.controller");
const { optionalAuth } = require("../middleware/auth.middleware");
const { chatLimiter } = require("../middleware/rateLimiter");
const { validateChat } = require("../middleware/validation");

const router = express.Router();

router.post("/stream", chatLimiter, optionalAuth, validateChat, chatStream);

module.exports = router;