const express = require("express");
const { getHistory, getHistoryItem, deleteHistoryItem, clearHistory } = require("../controllers/history.controller");
const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

/**
 * @swagger
 * /api/history:
 *   get:
 *     summary: Get user's history
 *     responses:
 *       200:
 *         description: Returns the user's history
 *
 *   delete:
 *     summary: Clear all history
 *     responses:
 *       200:
 *         description: History cleared successfully
 */
/**
 * @swagger
 * /api/history/{id}:
 *   get:
 *     summary: Get specific history item
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the history item
 *     responses:
 *       200:
 *         description: Returns the history item
 *
 *   delete:
 *     summary: Delete specific history item
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the history item
 *     responses:
 *       200:
 *         description: History item deleted successfully
 */


// All history routes require authentication
router.use(protect);

// GET /api/history - Get user's history (paginated)
router.get("/", getHistory);

// DELETE /api/history - Clear all history
router.delete("/", clearHistory);

// GET /api/history/:id - Get specific history item
router.get("/:id", getHistoryItem);

// DELETE /api/history/:id - Delete specific history item
router.delete("/:id", deleteHistoryItem);

module.exports = router;
