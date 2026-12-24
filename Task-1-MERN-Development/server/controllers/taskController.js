const mongoose = require("mongoose");
const Task = require("../models/Task");
const { syncTodayCompletedTasks } = require("../utils/dailyGoalSync");

const sortTasksByDeadline = (tasks) => {
  return [...tasks].sort((a, b) => {
    const aHasDeadline = Boolean(a.deadline);
    const bHasDeadline = Boolean(b.deadline);

    if (aHasDeadline && bHasDeadline) {
      const diff = new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      if (diff !== 0) return diff;
    } else if (aHasDeadline !== bHasDeadline) {
      return aHasDeadline ? -1 : 1;
    }

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
};

const parseDeadline = (value) => {
  if (value === undefined) return { provided: false, value: undefined };
  if (value === null || value === "") return { provided: true, value: null };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { provided: true, error: "Invalid deadline date" };
  }
  return { provided: true, value: parsed };
};

// GET /api/tasks?status=todo&priority=high&search=...
exports.getTasks = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    const { status, priority, search } = req.query;

    if (status && status !== "all") {
      if (!Task.STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status filter. Allowed: ${Task.STATUSES.join(", ")}`
        });
      }
      filter.status = status;
    }

    if (priority && priority !== "all") {
      if (!Task.PRIORITIES.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: `Invalid priority filter. Allowed: ${Task.PRIORITIES.join(", ")}`
        });
      }
      filter.priority = priority;
    }

    if (typeof search === "string" && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { title: { $regex: escaped, $options: "i" } },
        { description: { $regex: escaped, $options: "i" } }
      ];
    }

    const tasks = await Task.find(filter).sort({ deadline: 1, createdAt: -1 }).lean();
    const sorted = sortTasksByDeadline(tasks);

    return res.status(200).json({
      success: true,
      count: sorted.length,
      tasks: sorted
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/tasks/:id
exports.getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID"
      });
    }

    const task = await Task.findOne({ _id: id, user: req.user._id });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    return res.status(200).json({
      success: true,
      task
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/tasks
exports.createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, deadline, clientDate } = req.body || {};

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Task title is required"
      });
    }

    const resolvedStatus = status || "todo";
    if (!Task.STATUSES.includes(resolvedStatus)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${Task.STATUSES.join(", ")}`
      });
    }

    const resolvedPriority = priority || "medium";
    if (!Task.PRIORITIES.includes(resolvedPriority)) {
      return res.status(400).json({
        success: false,
        message: `Priority must be one of: ${Task.PRIORITIES.join(", ")}`
      });
    }

    const deadlineCheck = parseDeadline(deadline);
    if (deadlineCheck.error) {
      return res.status(400).json({
        success: false,
        message: deadlineCheck.error
      });
    }

    const task = await Task.create({
      user: req.user._id,
      title: title.trim(),
      description: typeof description === "string" ? description.trim() : "",
      status: resolvedStatus,
      priority: resolvedPriority,
      deadline: deadlineCheck.provided ? deadlineCheck.value : null,
      completedAt: resolvedStatus === "completed" ? new Date() : null
    });

    await syncTodayCompletedTasks(req.user, clientDate);

    return res.status(201).json({
      success: true,
      message: "Task created successfully",
      task
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/tasks/:id
exports.updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID"
      });
    }

    const task = await Task.findOne({ _id: id, user: req.user._id });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    const { title, description, status, priority, deadline, clientDate } = req.body || {};

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Task title cannot be empty"
        });
      }
      task.title = title.trim();
    }

    if (description !== undefined) {
      task.description = typeof description === "string" ? description.trim() : "";
    }

    if (priority !== undefined) {
      if (!Task.PRIORITIES.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: `Priority must be one of: ${Task.PRIORITIES.join(", ")}`
        });
      }
      task.priority = priority;
    }

    if (deadline !== undefined) {
      const deadlineCheck = parseDeadline(deadline);
      if (deadlineCheck.error) {
        return res.status(400).json({
          success: false,
          message: deadlineCheck.error
        });
      }
      task.deadline = deadlineCheck.value;
    }

    if (status !== undefined) {
      if (!Task.STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Status must be one of: ${Task.STATUSES.join(", ")}`
        });
      }

      const previousStatus = task.status;
      task.status = status;

      if (status === "completed" && previousStatus !== "completed") {
        task.completedAt = new Date();
      } else if (status !== "completed" && previousStatus === "completed") {
        task.completedAt = null;
      }
    }

    await task.save();
    await syncTodayCompletedTasks(req.user, clientDate);

    return res.status(200).json({
      success: true,
      message: "Task updated successfully",
      task
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/tasks/:id
exports.deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID"
      });
    }

    const deleted = await Task.findOneAndDelete({ _id: id, user: req.user._id });
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    await syncTodayCompletedTasks(req.user, req.query.date);

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
      deletedId: deleted._id
    });
  } catch (error) {
    return next(error);
  }
};
