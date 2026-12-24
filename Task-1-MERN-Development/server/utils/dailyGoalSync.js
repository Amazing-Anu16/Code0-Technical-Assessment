const DailyGoal = require("../models/DailyGoal");
const Task = require("../models/Task");
const { getValidDateKey, getDayBounds } = require("../utils/date");

const syncTodayCompletedTasks = async (user, dateInput) => {
  const dateKey = getValidDateKey(dateInput);
  const { start, end } = getDayBounds(dateKey);

  const completedToday = await Task.countDocuments({
    user: user._id,
    status: "completed",
    completedAt: { $gte: start, $lte: end }
  });

  const dailyGoal = await DailyGoal.findOneAndUpdate(
    { user: user._id, date: dateKey },
    {
      $set: { completedTasks: completedToday },
      $setOnInsert: {
        targetProblems: user.dailyGoalTarget || 3,
        completedProblems: 0,
        targetTasks: user.dailyTaskTarget || 5
      }
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

  return { dailyGoal, completedToday, dateKey };
};

module.exports = {
  syncTodayCompletedTasks
};
