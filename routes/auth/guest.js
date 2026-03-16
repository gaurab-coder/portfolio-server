
// routes/auth/guest.js
const express = require('express');
const Guest = require('../../models/Guest');
const { generateFingerprint } = require('../../utils/fingerprint');

const router = express.Router();

/**
 * @swagger
 * /api/auth/guest:
 *   post:
 *     summary: Create or update anonymous guest session
 *     tags: [Auth]
 *     description: |
 *       Generates a browser fingerprint and tracks guest activity. 
 *       Creates new guest if fingerprint is unknown, otherwise updates visit count.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties: {}
 *           example: {}
 *     responses:
 *       200:
 *         description: Guest session tracked successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 msg:
 *                   type: string
 *                   example: Guest access granted
 *                 guestId:
 *                   type: string
 *                   example: 67a1b2c3d4e5f6789abcdef0
 *       500:
 *         description: Failed to generate fingerprint or save guest
 */
router.post('/', async (req, res, next) => {
  try {
    const fingerprint = generateFingerprint(req);
    let guest = await Guest.findOne({ fingerprint });

    if (guest) {
      guest.lastVisit = Date.now();
      guest.visitCount += 1;
      await guest.save();
    } else {
      guest = new Guest({ fingerprint });
      await guest.save();
    }

    res.status(200).json({ msg: 'Guest access granted', guestId: guest._id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;