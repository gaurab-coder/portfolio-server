// routes/reviews.js
const express = require("express");
const mongoose = require("mongoose");
const sanitizeHtml = require("sanitize-html");

const Review = require("../models/Review");
const News = require("../models/News");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// ------------------ Helpers ------------------

// Sanitize comment input
const sanitizeInput = (input = "") =>
  sanitizeHtml(input, { allowedTags: [], allowedAttributes: {} });

// Emoji aggregation for a news
const EMOJI_OPTIONS = ["like", "love", "sad", "angry", "wow"];

const getEmojiStatsForNews = async (newsId) => {
  if (!mongoose.Types.ObjectId.isValid(newsId)) {
    throw new Error("Invalid newsId");
  }

  // Use new ObjectId() to avoid constructor errors
  const newsObjectId = new mongoose.Types.ObjectId(newsId);

  // Aggregate emoji counts
  const stats = await Review.aggregate([
    { 
      $match: { 
        news: newsObjectId, 
        isApproved: true, 
        isHidden: false, 
        emoji: { $ne: null } 
      } 
    },
    { $group: { _id: "$emoji", count: { $sum: 1 } } },
  ]);

  // Initialize result with 0 for all emojis
  const result = EMOJI_OPTIONS.reduce((acc, emoji) => {
    acc[emoji] = 0;
    return acc;
  }, {});
 
  // Fill in counts from aggregation
  stats.forEach(s => {
    if (s._id && result.hasOwnProperty(s._id)) {
      result[s._id] = s.count;
    }
  });

  return result;
};


// ------------------ User Routes ------------------

// Add or update review for a news
router.post("/:newsId", authMiddleware(["user"]), async (req, res) => {
  try {
    const { newsId } = req.params;
    const { emoji, comment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(newsId)) {
      return res.status(400).json({ message: "Invalid news ID" });
    }

    if (emoji && !EMOJI_OPTIONS.includes(emoji)) {
      return res.status(400).json({ message: "Invalid emoji" });
    }

    const newsExists = await News.findById(newsId);
    if (!newsExists) return res.status(404).json({ message: "News not found" });

    const sanitizedComment = sanitizeInput(comment);

    // Upsert: one review per user per news
    const review = await Review.findOneAndUpdate(
      { news: newsId, user: req.user.id },
      { emoji: emoji || null, comment: sanitizedComment },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({ message: "Review submitted", review });
  } catch (err) {
    console.error("POST /reviews/:newsId Error:", err);
    res.status(500).json({ message: "Failed to submit review" });
  }
});

// Get reviews added by the logged-in user
router.get("/me", authMiddleware(["user"]), async (req, res) => {
  try {
    const reviews = await Review.find({ user: req.user.id })
      .populate("news", "nepali.title english.title")
      .sort({ createdAt: -1 })
      .lean();

    res.json({ reviews });
  } catch (err) {
    console.error("GET /reviews/me Error:", err);
    res.status(500).json({ message: "Failed to fetch your reviews" });
  }
});

// ------------------ Public Routes ------------------

// Get all reviews for a specific news (paginated)
router.get("/news/:newsId", async (req, res) => {
  try {
    const { newsId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    if (!mongoose.Types.ObjectId.isValid(newsId)) {
      return res.status(400).json({ message: "Invalid news ID" });
    }

    const query = { news: newsId, isApproved: true, isHidden: false };

    const total = await Review.countDocuments(query);
    const reviews = await Review.find(query)
      .populate("user", "username")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    res.json({ reviews, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    console.error("GET /reviews/news/:newsId Error:", err);
    res.status(500).json({ message: "Failed to fetch reviews" });
  }
});

// Get emoji stats for a news
router.get("/news/:newsId/emojis", async (req, res) => {
  try {
    const { newsId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(newsId)) {
      return res.status(400).json({ message: "Invalid news ID" });
    }

    const emojis = await getEmojiStatsForNews(newsId);
    res.json({ emojis });
  } catch (err) {
    console.error("GET /reviews/news/:newsId/emojis Error:", err);
    res.status(500).json({ message: "Failed to fetch emoji stats" });
  }
});

// ------------------ Admin Routes ------------------

// List all reviews (filter by news, user, emoji, status)
router.get("/", authMiddleware(["admin", "superadmin"]), async (req, res) => {
  try {
    const { newsId, userId, emoji, isApproved, page = 1, limit = 20 } = req.query;

    const query = {};
    if (newsId && mongoose.Types.ObjectId.isValid(newsId)) query.news = newsId;
    if (userId && mongoose.Types.ObjectId.isValid(userId)) query.user = userId;
    if (emoji && EMOJI_OPTIONS.includes(emoji)) query.emoji = emoji;
    if (isApproved !== undefined) query.isApproved = isApproved === "true";

    const total = await Review.countDocuments(query);
    const reviews = await Review.find(query)
      .populate("news", "nepali.title english.title")
      .populate("user", "username email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    res.json({ reviews, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    console.error("GET /reviews Error:", err);
    res.status(500).json({ message: "Failed to fetch reviews" });
  }
});

// Approve or hide a review
router.put("/:id/status", authMiddleware(["admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { isApproved, isHidden } = req.body;

    const review = await Review.findById(id);
    if (!review) return res.status(404).json({ message: "Review not found" });

    if (isApproved !== undefined) review.isApproved = !!isApproved;
    if (isHidden !== undefined) review.isHidden = !!isHidden;

    await review.save();
    res.json({ message: "Review status updated", review });
  } catch (err) {
    console.error("PUT /reviews/:id/status Error:", err);
    res.status(500).json({ message: "Failed to update review status" });
  }
});

// Delete a review
router.delete("/:id", authMiddleware(["admin", "superadmin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const review = await Review.findById(id);
    if (!review) return res.status(404).json({ message: "Review not found" });

    await review.remove();
    res.json({ message: "Review deleted" });
  } catch (err) {
    console.error("DELETE /reviews/:id Error:", err);
    res.status(500).json({ message: "Failed to delete review" });
  }
});

// Pending review count for admin dashboard
router.get("/admin/pending", authMiddleware(["admin", "superadmin"]), async (req, res) => {
  try {
    const pending = await Review.countDocuments({ isApproved: false, isHidden: false });
    res.json({ pending });
  } catch (err) {
    console.error("GET /reviews/admin/pending Error:", err);
    res.status(500).json({ message: "Failed to fetch pending reviews" });
  }
});

module.exports = router;
