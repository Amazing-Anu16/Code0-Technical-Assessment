const mongoose = require("mongoose");

const PROJECT_CATEGORIES = ["Personal", "Academic", "Open Source", "Hackathon"];
const PROJECT_STATUSES = ["Planning", "In Progress", "On Hold", "Completed"];

const projectSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Project must belong to a user"],
      index: true
    },
    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
      maxlength: [120, "Project name cannot exceed 120 characters"]
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"]
    },
    category: {
      type: String,
      enum: {
        values: PROJECT_CATEGORIES,
        message: "Category must be Personal, Academic, Open Source, or Hackathon"
      },
      default: "Personal"
    },
    status: {
      type: String,
      enum: {
        values: PROJECT_STATUSES,
        message: "Status must be Planning, In Progress, On Hold, or Completed"
      },
      default: "Planning"
    },
    technologies: {
      type: [String],
      default: []
    },
    githubUrl: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "GitHub URL cannot exceed 500 characters"]
    },
    liveUrl: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Live URL cannot exceed 500 characters"]
    },
    startDate: {
      type: Date,
      default: null
    },
    targetDate: {
      type: Date,
      default: null
    },
    progress: {
      type: Number,
      default: 0,
      min: [0, "Progress cannot be less than 0"],
      max: [100, "Progress cannot exceed 100"]
    }
  },
  {
    timestamps: true
  }
);

projectSchema.index({ user: 1, status: 1, updatedAt: -1 });

projectSchema.statics.CATEGORIES = PROJECT_CATEGORIES;
projectSchema.statics.STATUSES = PROJECT_STATUSES;

module.exports = mongoose.model("Project", projectSchema);
