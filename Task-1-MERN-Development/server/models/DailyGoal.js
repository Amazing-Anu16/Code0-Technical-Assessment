const mongoose = require("mongoose");

const dailyGoalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Daily goal must belong to a user"]
    },
    date: {
      type: String,
      required: [true, "Date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"]
    },
    targetProblems: {
      type: Number,
      default: 3,
      min: [0, "Target problems cannot be negative"],
      max: [100, "Target problems cannot exceed 100"]
    },
    completedProblems: {
      type: Number,
      default: 0,
      min: [0, "Completed problems cannot be negative"],
      max: [100, "Completed problems cannot exceed 100"]
    },
    targetTasks: {
      type: Number,
      default: 5,
      min: [0, "Target tasks cannot be negative"],
      max: [100, "Target tasks cannot exceed 100"]
    },
    completedTasks: {
      type: Number,
      default: 0,
      min: [0, "Completed tasks cannot be negative"],
      max: [100, "Completed tasks cannot exceed 100"]
    }
  },
  {
    timestamps: true
  }
);

dailyGoalSchema.index({ user: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("DailyGoal", dailyGoalSchema);
