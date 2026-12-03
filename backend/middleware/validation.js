const { body, validationResult } = require("express-validator");

const {
  MIN_PASSWORD_LENGTH,
  MAX_CODE_SIZE,
  MIN_CODE_SIZE,
  SUPPORTED_LANGUAGES,
  CHAT_MAX_MESSAGES,
  CHAT_MAX_MESSAGE_LENGTH,
  CHAT_MAX_REVIEW_LENGTH,
} = require("../constants");

const { ACTIONS } = require("../services/prompts");
const { AppError } = require("../utils/errorHandler");


/**
 * Validation middleware factory
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((err) => ({ field: err.param, message: err.msg })),
    });
  }
  next();
};

/**
 * Auth validation rules
 */
const validateRegister = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be between 2 and 100 characters"),
  body("email")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .toLowerCase(),
  body("password")
    .isLength({ min: MIN_PASSWORD_LENGTH })
    .withMessage(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .withMessage("Password must contain uppercase, lowercase, number, and special character"),
  validate,
];

const validateLogin = [
  body("email").isEmail().withMessage("Please provide a valid email address").toLowerCase(),
  body("password").notEmpty().withMessage("Password is required"),
  validate,
];

/**
 * Code review validation rules
 */
const validateReview = [
  body("code")
    .trim()
    .notEmpty()
    .withMessage("Code is required")
    .isLength({ min: MIN_CODE_SIZE, max: MAX_CODE_SIZE })
    .withMessage(`Code must be between ${MIN_CODE_SIZE} and ${MAX_CODE_SIZE} characters`),
  body("language")
    .optional()
    .isIn(SUPPORTED_LANGUAGES)
    .withMessage("Invalid programming language"),
  body("action")
    .optional()
    .isIn(Object.values(ACTIONS))
    .withMessage("Invalid action"),
  validate,
];


/**
 * Chat validation rules
 */
const validateChat = [
  body("code")
    .isString()
    .withMessage("Code is required")
    .trim()
    .isLength({ min: MIN_CODE_SIZE, max: MAX_CODE_SIZE })
    .withMessage(`Code must be between ${MIN_CODE_SIZE} and ${MAX_CODE_SIZE} characters`),
  body("language").optional().isIn(SUPPORTED_LANGUAGES).withMessage("Invalid programming language"),
  body("review")
    .optional()
    .isString()
    .isLength({ max: CHAT_MAX_REVIEW_LENGTH })
    .withMessage(`Review must be at most ${CHAT_MAX_REVIEW_LENGTH} characters`),
  body("messages")
    .isArray({ min: 1, max: CHAT_MAX_MESSAGES })
    .withMessage(`messages must be a list of 1 to ${CHAT_MAX_MESSAGES} items`),
  body("messages.*.role").isIn(["user", "assistant"]).withMessage("Role must be user or assistant"),
  body("messages.*.content")
    .isString()
    .withMessage("Message content must be text")
    .trim()
    .notEmpty()
    .withMessage("Message cannot be empty")
    .isLength({ max: CHAT_MAX_MESSAGE_LENGTH })
    .withMessage(`Each message must be at most ${CHAT_MAX_MESSAGE_LENGTH} characters`),
  // Aakhri message user ka sawal hona chahiye
  body("messages").custom((messages) => {
    if (Array.isArray(messages) && messages.length && messages[messages.length - 1]?.role !== "user") {
      throw new Error("The last message must be from the user");
    }
    return true;
  }),
  validate,
];

module.exports = {
  validateRegister,
  validateLogin,
  validateReview,
  validate,
  validateChat,
};
