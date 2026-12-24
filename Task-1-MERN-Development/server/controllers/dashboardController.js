const Task = require("../models/Task");
const DailyGoal = require("../models/DailyGoal");
const User = require("../models/User");
const { getValidDateKey } = require("../utils/date");
const { syncTodayCompletedTasks } = require("../utils/dailyGoalSync");

// GET /api/dashboard/summary?date=YYYY-MM-DD
exports.getDashboardSummary = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { dailyGoal, completedToday, dateKey } = await syncTodayCompletedTasks(
      req.user,
      req.query.date
    );

    const allTasks = await Task.find({ user: userId }).sort({ createdAt: -1 }).lean();

    const now = new Date();
    const startOfToday = new Date(`${dateKey}T00:00:00.000`);

    let todo = 0;
    let inProgress = 0;
    let completed = 0;
    let overdue = 0;

    for (const task of allTasks) {
      if (task.status === "todo") todo += 1;
      else if (task.status === "in-progress") inProgress += 1;
      else if (task.status === "completed") completed += 1;

      if (
        task.status !== "completed" &&
        task.deadline &&
        new Date(task.deadline).getTime() < startOfToday.getTime()
      ) {
        overdue += 1;
      }
    }

    const upcoming = allTasks
      .filter((task) => task.status !== "completed" && task.deadline)
      .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
      .slice(0, 6);

    const recent = allTasks.slice(0, 6);

    const pending = todo + inProgress;
    const total = allTasks.length;

    const targetTotal = (dailyGoal.targetProblems || 0) + (dailyGoal.targetTasks || 0);
    const completedTotal = (dailyGoal.completedProblems || 0) + (dailyGoal.completedTasks || 0);
    const overallProgressPercent =
      targetTotal > 0 ? Math.min(100, Math.round((completedTotal / targetTotal) * 100)) : 0;

    return res.status(200).json({
      success: true,
      date: dateKey,
      generatedAt: now.toISOString(),
      tasks: {
        total,
        pending,
        todo,
        inProgress,
        completed,
        overdue,
        completedToday,
        upcoming,
        recent
      },
      dailyGoal: {
        id: dailyGoal._id,
        date: dailyGoal.date,
        targetProblems: dailyGoal.targetProblems,
        completedProblems: dailyGoal.completedProblems,
        targetTasks: dailyGoal.targetTasks,
        completedTasks: dailyGoal.completedTasks,
        overallProgressPercent
      },
      goals: {
        dailyGoalTarget: req.user.dailyGoalTarget,
        weeklyGoalTarget: req.user.weeklyGoalTarget,
        dailyTaskTarget: req.user.dailyTaskTarget
      },
      // Placeholder-ready fields to be connected to DSA & Project collections in Phase 2
      dsa: {
        totalSolved: 0,
        solvedToday: dailyGoal.completedProblems,
        targetDaily: dailyGoal.targetProblems,
        connected: false
      },
      projects: {
        totalCount: 0,
        activeCount: 0,
        completedCount: 0,
        connected: false
      }
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/dashboard/daily-goal
exports.updateDailyGoal = async (req, res, next) => {
  try {
    const { date, targetProblems, completedProblems, targetTasks, weeklyGoalTarget } =
      req.body || {};

    const dateKey = getValidDateKey(date);
    const updateSet = {};
    const userUpdates = {};

    const parseBoundedInt = (val, label, min, max) => {
      const num = Number(val);
      if (!Number.isFinite(num) || !Number.isInteger(num) || num < min || num > max) {
        return { error: `${label} must be a whole number between ${min} and ${max}` };
      }
      return { value: num };
    };

    if (targetProblems !== undefined) {
      const parsed = parseBoundedInt(targetProblems, "Target problems", 1, 50);
      if (parsed.error) {
        return res.status(400).json({ success: false, message: parsed.error });
      }
      updateSet.targetProblems = parsed.value;
      userUpdates.dailyGoalTarget = parsed.value;
    }

    if (completedProblems !== undefined) {
      const parsed = parseBoundedInt(completedProblems, "Completed problems", 0, 100);
      if (parsed.error) {
        return res.status(400).json({ success: false, message: parsed.error });
      }
      updateSet.completedProblems = parsed.value;
    }

    if (targetTasks !== undefined) {
      const parsed = parseBoundedInt(targetTasks, "Target tasks", 1, 50);
      if (parsed.error) {
        return res.status(400).json({ success: false, message: parsed.error });
      }
      updateSet.targetTasks = parsed.value;
      userUpdates.dailyTaskTarget = parsed.value;
    }

    if (weeklyGoalTarget !== undefined) {
      const parsed = parseBoundedInt(weeklyGoalTarget, "Weekly goal target", 1, 300);
      if (parsed.error) {
        return res.status(400).json({ success: false, message: parsed.error });
      }
      userUpdates.weeklyGoalTarget = parsed.value;
    }

    const { dailyGoal: syncedGoal } = await syncTodayCompletedTasks(req.user, dateKey);

    let updatedGoal = syncedGoal;
    if (Object.keys(updateSet).length > 0) {
      updatedGoal = await DailyGoal.findOneAndUpdate(
        { user: req.user._id, date: dateKey },
        { $set: updateSet },
        { returnDocument: "after" }
      );
    }

    let updatedUser = req.user;
    if (Object.keys(userUpdates).length > 0) {
      updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { $set: userUpdates },
        { returnDocument: "after", runValidators: true }
      ).select("-password");
    }

    const targetTotal = (updatedGoal.targetProblems || 0) + (updatedGoal.targetTasks || 0);
    const completedTotal =
      (updatedGoal.completedProblems || 0) + (updatedGoal.completedTasks || 0);
    const overallProgressPercent =
      targetTotal > 0 ? Math.min(100, Math.round((completedTotal / targetTotal) * 100)) : 0;

    return res.status(200).json({
      success: true,
      message: "Daily goal updated",
      dailyGoal: {
        id: updatedGoal._id,
        date: updatedGoal.date,
        targetProblems: updatedGoal.targetProblems,
        completedProblems: updatedGoal.completedProblems,
        targetTasks: updatedGoal.targetTasks,
        completedTasks: updatedGoal.completedTasks,
        overallProgressPercent
      },
      user: updatedUser.toSafeObject()
    });
  } catch (error) {
    return next(error);
  }
};
