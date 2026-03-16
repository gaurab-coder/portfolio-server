const mongoose = require("mongoose");

const AboutMeSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: true,
      default: '<p>Start writing about yourself...</p>',
      trim: true,
    },
  },
  { timestamps: true }
);

// Enforce singleton: only one AboutMe document allowed
AboutMeSchema.pre("save", async function (next) {
  if (this.isNew) {
    const count = await this.constructor.countDocuments();
    if (count > 0) {
      const err = new Error("Only one About Me document is allowed");
      err.statusCode = 400;
      return next(err);
    }
  }
  next();
});

const AboutMe = mongoose.model("AboutMe", AboutMeSchema);

module.exports = {
  AboutMe,
  AboutMeSchema,
};