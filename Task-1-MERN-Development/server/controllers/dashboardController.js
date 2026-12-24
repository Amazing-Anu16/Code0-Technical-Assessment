const Task = require("../models/Task");
const DailyGoal = require("../models/DailyGoal");
const User = require("../models/User");
const { getValidDateKey } = require("../utils/date");
const { syncTodayCompletedTasks } = require("../utils/dailyGoalSync");
const { computeUserAnalytics } = require("../utils/analyticsService");

// GET /api/dashboard/summary?date=YYYY-MM-DD
exports.getDashboardSummary = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const dateKey = getValidDateKey(req.query.date);

    const [{ dailyGoal, completedToday }, analytics, allTasks] = await Promise.all([
      syncTodayCompletedTasks(req.user, dateKey),
      computeUserAnalytics(userId, dateKey),
      Task.find({ user: userId }).sort({ createdAt: -1 }).lean()
    ]);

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

    const todayDsaCount =
      analytics.weeklyProgress.last7Days[analytics.weeklyProgress.last7Days.length - 1]?.dsa || 0;
    const effectiveCompletedProblems = Math.max(dailyGoal.completedProblems || 0, todayDsaCount);

    const targetTotal = (dailyGoal.targetProblems || 0) + (dailyGoal.targetTasks || 0);
    const completedTotal = effectiveCompletedProblems + (dailyGoal.completedTasks || 0);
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
        completionRate: analytics.tasks.completionRate,
        upcoming,
        recent
      },
      dailyGoal: {
        id: dailyGoal._id,
        date: dailyGoal.date,
        targetProblems: dailyGoal.targetProblems,
        completedProblems: effectiveCompletedProblems,
        targetTasks: dailyGoal.targetTasks,
        completedTasks: dailyGoal.completedTasks,
        overallProgressPercent
      },
      goals: {
        dailyGoalTarget: req.user.dailyGoalTarget,
        weeklyGoalTarget: req.user.weeklyGoalTarget,
        dailyTaskTarget: req.user.dailyTaskTarget
      },
      dsa: {
        totalTracked: analytics.dsa.total,
        totalSolved: analytics.dsa.solved,
        solvedToday: todayDsaCount,
        targetDaily: dailyGoal.targetProblems,
        completionRate: analytics.dsa.completionRate,
        connected: true
      },
      projects: {
        totalCount: analytics.projects.total,
        activeCount: analytics.projects.active,
        inProgressCount: analytics.projects.inProgress,
        completedCount: analytics.projects.completed,
        connected: true
      },
      streak: {
        current: analytics.consistency.currentStreak,
        longest: analytics.consistency.longestStreak,
        activeDays: analytics.consistency.activeDays
      },
      weeklyActivity: analytics.weeklyProgress.last7Days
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
