const express = require("express");
const {
  createSavedReview,
  getSavedReviews,
  getSavedReview,
  updateSavedReview,
  deleteSavedReview,
} = require("../controllers/saved.controller");
const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

// Every saved-review route requires a logged-in user
router.use(protect);
/**
 * @swagger
 * /api/saved:
 *   post:
 *     summary: Save a code review
 *     tags: [Saved]
 *     responses:
 *       201:
 *         description: Review saved successfully
 *
 *   get:
 *     summary: Get all saved reviews
 *     tags: [Saved]
 *     responses:
 *       200:
 *         description: Returns all saved reviews
 */

/**
 * @swagger
 * /api/saved/{id}:
 *   get:
 *     summary: Get a saved review by ID
 *     tags: [Saved]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Saved review ID
 *     responses:
 *       200:
 *         description: Saved review found
 *
 *   patch:
 *     summary: Update a saved review
 *     tags: [Saved]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Saved review ID
 *     responses:
 *       200:
 *         description: Saved review updated successfully
 *
 *   delete:
 *     summary: Delete a saved review
 *     tags: [Saved]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Saved review ID
 *     responses:
 *       200:
 *         description: Saved review deleted successfully
 */

router.post("/", createSavedReview);
router.get("/", getSavedReviews);
router.get("/:id", getSavedReview);
router.patch("/:id", updateSavedReview);
router.delete("/:id", deleteSavedReview);

module.exports = router;
