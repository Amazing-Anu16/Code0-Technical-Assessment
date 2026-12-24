const mongoose = require("mongoose");

const DSA_PLATFORMS = ["LeetCode", "GFG", "Codeforces", "CodeChef", "InterviewBit", "Custom"];
const DSA_TOPICS = [
  "Arrays",
  "Strings",
  "Linked List",
  "Trees",
  "Graphs",
  "Dynamic Programming",
  "Binary Search",
  "Recursion",
  "Stack/Queue",
  "Greedy",
  "Bit Manipulation",
  "Heap",
  "Trie",
  "Math",
  "Other"
];
const DSA_DIFFICULTIES = ["Easy", "Medium", "Hard"];
const DSA_STATUSES = ["Solved", "Attempted", "Revisit", "Todo"];
const DSA_SHEET_TAGS = ["Striver", "Blind 75", "Love Babbar", "NeetCode 150", "Custom"];

const dsaProblemSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Problem must belong to a user"],
      index: true
    },
    title: {
      type: String,
      required: [true, "Problem title is required"],
      trim: true,
      maxlength: [180, "Problem title cannot exceed 180 characters"]
    },
    platform: {
      type: String,
      enum: {
        values: DSA_PLATFORMS,
        message: "Invalid platform"
      },
      default: "LeetCode"
    },
    problemLink: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Problem link cannot exceed 500 characters"]
    },
    topic: {
      type: String,
      enum: {
        values: DSA_TOPICS,
        message: "Invalid topic"
      },
      default: "Arrays"
    },
    difficulty: {
      type: String,
      enum: {
        values: DSA_DIFFICULTIES,
        message: "Difficulty must be Easy, Medium, or Hard"
      },
      default: "Medium"
    },
    status: {
      type: String,
      enum: {
        values: DSA_STATUSES,
        message: "Status must be Solved, Attempted, Revisit, or Todo"
      },
      default: "Todo"
    },
    sheetTag: {
      type: String,
      enum: {
        values: DSA_SHEET_TAGS,
        message: "Invalid sheet tag"
      },
      default: "Striver"
    },
    notes: {
      type: String,
      default: "",
      trim: true,
      maxlength: [3000, "Notes cannot exceed 3000 characters"]
    },
    solvedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

dsaProblemSchema.index({ user: 1, topic: 1, status: 1 });
dsaProblemSchema.index({ user: 1, difficulty: 1 });
dsaProblemSchema.index({ user: 1, solvedAt: -1 });

dsaProblemSchema.statics.PLATFORMS = DSA_PLATFORMS;
dsaProblemSchema.statics.TOPICS = DSA_TOPICS;
dsaProblemSchema.statics.DIFFICULTIES = DSA_DIFFICULTIES;
dsaProblemSchema.statics.STATUSES = DSA_STATUSES;
dsaProblemSchema.statics.SHEET_TAGS = DSA_SHEET_TAGS;

module.exports = mongoose.model("DSAProblem", dsaProblemSchema);
