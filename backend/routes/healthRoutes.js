

const express = require("express");
const router = express.Router();

const {healthCheck} = require('../controllers/healthController.js');

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Health check endpoint
 *     responses:
 *       200:
 *         description: Returns the health status of the application
 */


router.get('/',healthCheck);

module.exports = router;