const mongoose = require("mongoose");

const TASK_STATUSES = ["todo", "in-progress", "completed"];
const TASK_PRIORITIES = ["low", "medium", "high"];

const taskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Task must belong to a user"],
      index: true
    },
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      maxlength: [150, "Task title cannot exceed 150 characters"]
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"]
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: "Status must be todo, in-progress, or completed"
      },
      default: "todo"
    },
    priority: {
      type: String,
      enum: {
        values: TASK_PRIORITIES,
        message: "Priority must be low, medium, or high"
      },
      default: "medium"
    },
    deadline: {
      type: Date,
      default: null
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

taskSchema.index({ user: 1, status: 1, deadline: 1 });
taskSchema.index({ user: 1, completedAt: -1 });

taskSchema.statics.STATUSES = TASK_STATUSES;
taskSchema.statics.PRIORITIES = TASK_PRIORITIES;

module.exports = mongoose.model("Task", taskSchema);
