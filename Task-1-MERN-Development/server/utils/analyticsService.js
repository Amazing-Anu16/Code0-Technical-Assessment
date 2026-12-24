const DSAProblem = require("../models/DSAProblem");
const Task = require("../models/Task");
const Project = require("../models/Project");
const { formatDateKey, getValidDateKey } = require("./date");

const addDays = (dateKey, delta) => {
  const date = new Date(`${dateKey}T12:00:00.000`);
  date.setDate(date.getDate() + delta);
  return formatDateKey(date);
};

const getShortDayLabel = (dateKey) => {
  const date = new Date(`${dateKey}T12:00:00.000`);
  return date.toLocaleDateString("en-US", { weekday: "short" });
};

const computeStreaks = (activityMap, todayKey) => {
  const activeDates = Object.keys(activityMap)
    .filter((key) => activityMap[key] > 0)
    .sort();

  const activeDays = activeDates.length;
  if (activeDays === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDays: 0 };
  }

  // Longest streak across all recorded activity dates
  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < activeDates.length; i += 1) {
    if (addDays(activeDates[i - 1], 1) === activeDates[i]) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 1;
    }
  }

  // Current streak (counts backward from today, or yesterday if nothing logged yet today)
  let currentStreak = 0;
  let cursor = activityMap[todayKey] > 0 ? todayKey : addDays(todayKey, -1);
  while (activityMap[cursor] > 0) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  return { currentStreak, longestStreak, activeDays };
};

const computeUserAnalytics = async (userId, dateInput) => {
  const todayKey = getValidDateKey(dateInput);
  const start90Key = addDays(todayKey, -89);
  const start90Date = new Date(`${start90Key}T00:00:00.000`);
  const startOfToday = new Date(`${todayKey}T00:00:00.000`);

  const [
    dsaByDayAgg,
    tasksByDayAgg,
    dsaDifficultyAgg,
    dsaTopicAgg,
    dsaOverallAgg,
    tasksAllAgg,
    taskPriorityAgg,
    projectsAgg
  ] = await Promise.all([
    DSAProblem.aggregate([
      {
        $match: {
          user: userId,
          status: "Solved",
          solvedAt: { $gte: start90Date }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$solvedAt" } },
          count: { $sum: 1 }
        }
      }
    ]),
    Task.aggregate([
      {
        $match: {
          user: userId,
          status: "completed",
          completedAt: { $gte: start90Date }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$completedAt" } },
          count: { $sum: 1 }
        }
      }
    ]),
    DSAProblem.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: "$difficulty",
          total: { $sum: 1 },
          solved: { $sum: { $cond: [{ $eq: ["$status", "Solved"] }, 1, 0] } }
        }
      }
    ]),
    DSAProblem.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: "$topic",
          total: { $sum: 1 },
          solved: { $sum: { $cond: [{ $eq: ["$status", "Solved"] }, 1, 0] } }
        }
      },
      { $sort: { solved: -1, total: -1, _id: 1 } }
    ]),
    DSAProblem.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          solved: { $sum: { $cond: [{ $eq: ["$status", "Solved"] }, 1, 0] } },
          attempted: { $sum: { $cond: [{ $eq: ["$status", "Attempted"] }, 1, 0] } },
          revisit: { $sum: { $cond: [{ $eq: ["$status", "Revisit"] }, 1, 0] } },
          todo: { $sum: { $cond: [{ $eq: ["$status", "Todo"] }, 1, 0] } }
        }
      }
    ]),
    Task.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          todo: { $sum: { $cond: [{ $eq: ["$status", "todo"] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ["$status", "in-progress"] }, 1, 0] } },
          completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
          overdue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ["$status", "completed"] },
                    { $ne: ["$deadline", null] },
                    { $lt: ["$deadline", startOfToday] }
                  ]
                },
                1,
                0
              ]
            }
          }
        }
      }
    ]),
    Task.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: "$priority",
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } }
        }
      }
    ]),
    Project.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ])
  ]);

  const dsaDayMap = {};
  for (const row of dsaByDayAgg) {
    dsaDayMap[row._id] = row.count;
  }

  const taskDayMap = {};
  for (const row of tasksByDayAgg) {
    taskDayMap[row._id] = row.count;
  }

  const combinedActivityMap = {};
  const heatmap90 = [];
  for (let i = -89; i <= 0; i += 1) {
    const dateKey = addDays(todayKey, i);
    const dsaCount = dsaDayMap[dateKey] || 0;
    const taskCount = taskDayMap[dateKey] || 0;
    const total = dsaCount + taskCount;
    combinedActivityMap[dateKey] = total;
    heatmap90.push({
      date: dateKey,
      dsa: dsaCount,
      tasks: taskCount,
      count: total
    });
  }

  // Last 7 days daily breakdown
  const last7Days = [];
  for (let i = -6; i <= 0; i += 1) {
    const dateKey = addDays(todayKey, i);
    const dsa = dsaDayMap[dateKey] || 0;
    const tasks = taskDayMap[dateKey] || 0;
    last7Days.push({
      date: dateKey,
      label: getShortDayLabel(dateKey),
      dsa,
      tasks,
      total: dsa + tasks
    });
  }

  // Last 4 weeks breakdown (28 days split into 4 buckets)
  const last4Weeks = [];
  for (let w = 3; w >= 0; w -= 1) {
    const endOffset = -(w * 7);
    const startOffset = endOffset - 6;
    const startKey = addDays(todayKey, startOffset);
    const endKey = addDays(todayKey, endOffset);
    let dsa = 0;
    let tasks = 0;
    for (let d = startOffset; d <= endOffset; d += 1) {
      const k = addDays(todayKey, d);
      dsa += dsaDayMap[k] || 0;
      tasks += taskDayMap[k] || 0;
    }
    const label = w === 0 ? "This Week" : w === 1 ? "Last Week" : `${w + 1}w ago`;
    last4Weeks.push({
      label,
      range: `${startKey.slice(5)} – ${endKey.slice(5)}`,
      dsa,
      tasks,
      total: dsa + tasks
    });
  }

  const streaks = computeStreaks(combinedActivityMap, todayKey);

  const dsaSummary = dsaOverallAgg[0] || {
    total: 0,
    solved: 0,
    attempted: 0,
    revisit: 0,
    todo: 0
  };

  const difficultyDistribution = ["Easy", "Medium", "Hard"].map((level) => {
    const found = dsaDifficultyAgg.find((row) => row._id === level);
    return {
      difficulty: level,
      total: found?.total || 0,
      solved: found?.solved || 0
    };
  });

  const topicBreakdown = dsaTopicAgg.map((row) => ({
    topic: row._id,
    total: row.total,
    solved: row.solved,
    percent: row.total > 0 ? Math.round((row.solved / row.total) * 100) : 0
  }));

  const taskSummary = tasksAllAgg[0] || {
    total: 0,
    todo: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0
  };
  const pendingTasks = taskSummary.todo + taskSummary.inProgress;
  const taskCompletionRate =
    taskSummary.total > 0 ? Math.round((taskSummary.completed / taskSummary.total) * 100) : 0;

  const taskByPriority = ["high", "medium", "low"].map((priority) => {
    const found = taskPriorityAgg.find((row) => row._id === priority);
    return {
      priority,
      total: found?.total || 0,
      completed: found?.completed || 0
    };
  });

  const projectCounts = {
    total: 0,
    planning: 0,
    inProgress: 0,
    onHold: 0,
    completed: 0,
    active: 0
  };
  for (const row of projectsAgg) {
    projectCounts.total += row.count;
    if (row._id === "Planning") projectCounts.planning = row.count;
    else if (row._id === "In Progress") projectCounts.inProgress = row.count;
    else if (row._id === "On Hold") projectCounts.onHold = row.count;
    else if (row._id === "Completed") projectCounts.completed = row.count;
  }
  projectCounts.active = projectCounts.planning + projectCounts.inProgress;

  return {
    date: todayKey,
    weeklyProgress: {
      last7Days,
      last4Weeks
    },
    consistency: {
      currentStreak: streaks.currentStreak,
      longestStreak: streaks.longestStreak,
      activeDays: streaks.activeDays,
      totalActivities90d: heatmap90.reduce((sum, d) => sum + d.count, 0),
      heatmap: heatmap90
    },
    tasks: {
      total: taskSummary.total,
      todo: taskSummary.todo,
      inProgress: taskSummary.inProgress,
      completed: taskSummary.completed,
      pending: pendingTasks,
      overdue: taskSummary.overdue,
      completionRate: taskCompletionRate,
      byPriority: taskByPriority
    },
    dsa: {
      total: dsaSummary.total,
      solved: dsaSummary.solved,
      attempted: dsaSummary.attempted,
      revisit: dsaSummary.revisit,
      todo: dsaSummary.todo,
      completionRate:
        dsaSummary.total > 0 ? Math.round((dsaSummary.solved / dsaSummary.total) * 100) : 0,
      byDifficulty: difficultyDistribution,
      byTopic: topicBreakdown
    },
    projects: projectCounts
  };
};

module.exports = {
  computeUserAnalytics
};
