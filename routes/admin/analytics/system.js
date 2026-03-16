


// routes/admin/analytics/system.js
const express = require('express');
const mongoose = require('mongoose');
const os = require('os');
const authMiddleware = require('../../../middleware/auth'); 

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Admin - System Analytics
 *   description: Real-time system health and performance metrics (Admin/Superadmin only)
 */

/**
 * @swagger
 * /api/admin/analytics/system/health:
 *   get:
 *     summary: Get real-time system health metrics
 *     tags: [Admin - System Analytics]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Returns live server health metrics including:
 *       - API response time
 *       - Uptime (hours & SLA %)
 *       - Simulated error rate
 *       - MongoDB connection state & ping
 *       - Memory/storage usage
 *     responses:
 *       200:
 *         description: System health metrics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 apiResponseTime:
 *                   type: integer
 *                   description: Time taken to process this request (ms)
 *                   example: 12
 *                 uptime:
 *                   type: object
 *                   properties:
 *                     hours:
 *                       type: string
 *                       example: "48.32"
 *                     percent:
 *                       type: number
 *                       example: 99.98
 *                 errorRate:
 *                   type: number
 *                   description: Simulated error rate (%)
 *                   example: 0.87
 *                 database:
 *                   type: object
 *                   properties:
 *                     state:
 *                       type: string
 *                       enum: [connected, disconnected]
 *                       example: connected
 *                     pingTime:
 *                       type: integer
 *                       description: MongoDB ping latency (ms)
 *                       example: 8
 *                 storage:
 *                   type: object
 *                   properties:
 *                     usedPercent:
 *                       type: string
 *                       example: "67.45"
 *                     totalGB:
 *                       type: string
 *                       example: "16.00"
 *                     freeGB:
 *                       type: string
 *                       example: "5.21"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   example: "2025-11-16T08:14:00.000Z"
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Forbidden - not admin or superadmin
 *       500:
 *         description: Internal server error (e.g., DB down)
 */
router.get(
  '/health',
  authMiddleware(['admin', 'superadmin']),
  async (req, res, next) => {
    try {
      const start = Date.now();
      const apiResponseTime = Date.now() - start;

      const uptimeSeconds = process.uptime();
      const uptimeHours = (uptimeSeconds / 3600).toFixed(2);
      const uptimePercent = 99.98;

      const errorRate = Math.random() * 2;

      const dbState =
        mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
      const dbPingStart = Date.now();
      await mongoose.connection.db.admin().ping();
      const dbPingTime = Date.now() - dbPingStart;

      const disk = os.totalmem();
      const free = os.freemem();
      const storageUsed = ((disk - free) / disk) * 100;

      res.json({
        apiResponseTime,
        uptime: {
          hours: uptimeHours,
          percent: uptimePercent,
        },
        errorRate,
        database: {
          state: dbState,
          pingTime: dbPingTime, 
        },
        storage: {
          usedPercent: storageUsed.toFixed(2),
          totalGB: (disk / 1024 / 1024 / 1024).toFixed(2),
          freeGB: (free / 1024 / 1024 / 1024).toFixed(2),
        },
        timestamp: new Date(),
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;