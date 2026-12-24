const mongoose = require("mongoose");
const DSAProblem = require("../models/DSAProblem");
const { syncTodaySolvedProblems } = require("../utils/dailyGoalSync");

const isValidHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

// GET /api/dsa?topic=&difficulty=&status=&sheetTag=&search=
exports.getProblems = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    const { topic, difficulty, status, sheetTag, search } = req.query;

    if (topic && topic !== "all") {
      if (!DSAProblem.TOPICS.includes(topic)) {
        return res.status(400).json({ success: false, message: "Invalid topic filter" });
      }
      filter.topic = topic;
    }

    if (difficulty && difficulty !== "all") {
      if (!DSAProblem.DIFFICULTIES.includes(difficulty)) {
        return res.status(400).json({ success: false, message: "Invalid difficulty filter" });
      }
      filter.difficulty = difficulty;
    }

    if (status && status !== "all") {
      if (!DSAProblem.STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: "Invalid status filter" });
      }
      filter.status = status;
    }

    if (sheetTag && sheetTag !== "all") {
      if (!DSAProblem.SHEET_TAGS.includes(sheetTag)) {
        return res.status(400).json({ success: false, message: "Invalid sheet tag filter" });
      }
      filter.sheetTag = sheetTag;
    }

    if (typeof search === "string" && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { title: { $regex: escaped, $options: "i" } },
        { notes: { $regex: escaped, $options: "i" } },
        { topic: { $regex: escaped, $options: "i" } }
      ];
    }

    const problems = await DSAProblem.find(filter).sort({ createdAt: -1 }).lean();

    return res.status(200).json({
      success: true,
      count: problems.length,
      problems
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/dsa/stats
exports.getDsaStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [overallAgg, difficultyAgg, topicAgg, sheetAgg] = await Promise.all([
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
            solved: { $sum: { $cond: [{ $eq: ["$status", "Solved"] }, 1, 0] } },
            attempted: { $sum: { $cond: [{ $eq: ["$status", "Attempted"] }, 1, 0] } },
            revisit: { $sum: { $cond: [{ $eq: ["$status", "Revisit"] }, 1, 0] } },
            todo: { $sum: { $cond: [{ $eq: ["$status", "Todo"] }, 1, 0] } }
          }
        },
        { $sort: { total: -1, _id: 1 } }
      ]),
      DSAProblem.aggregate([
        { $match: { user: userId } },
        {
          $group: {
            _id: "$sheetTag",
            total: { $sum: 1 },
            solved: { $sum: { $cond: [{ $eq: ["$status", "Solved"] }, 1, 0] } }
          }
        },
        { $sort: { total: -1, _id: 1 } }
      ])
    ]);

    const summary = overallAgg[0] || {
      total: 0,
      solved: 0,
      attempted: 0,
      revisit: 0,
      todo: 0
    };

    const byDifficulty = {
      Easy: { total: 0, solved: 0 },
      Medium: { total: 0, solved: 0 },
      Hard: { total: 0, solved: 0 }
    };
    for (const row of difficultyAgg) {
      if (byDifficulty[row._id]) {
        byDifficulty[row._id] = { total: row.total, solved: row.solved };
      }
    }

    const byTopic = topicAgg.map((row) => ({
      topic: row._id,
      total: row.total,
      solved: row.solved,
      attempted: row.attempted,
      revisit: row.revisit,
      todo: row.todo,
      percent: row.total > 0 ? Math.round((row.solved / row.total) * 100) : 0
    }));

    const bySheet = sheetAgg.map((row) => ({
      sheetTag: row._id,
      total: row.total,
      solved: row.solved,
      percent: row.total > 0 ? Math.round((row.solved / row.total) * 100) : 0
    }));

    return res.status(200).json({
      success: true,
      stats: {
        total: summary.total,
        solved: summary.solved,
        attempted: summary.attempted,
        revisit: summary.revisit,
        todo: summary.todo,
        completionPercent:
          summary.total > 0 ? Math.round((summary.solved / summary.total) * 100) : 0,
        byDifficulty,
        byTopic,
        bySheet
      }
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/dsa
exports.createProblem = async (req, res, next) => {
  try {
    const {
      title,
      platform,
      problemLink,
      topic,
      difficulty,
      status,
      sheetTag,
      notes,
      clientDate
    } = req.body || {};

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ success: false, message: "Problem title is required" });
    }

    const cleanLink = typeof problemLink === "string" ? problemLink.trim() : "";
    if (!isValidHttpUrl(cleanLink)) {
      return res.status(400).json({
        success: false,
        message: "Problem link must be a valid http(s) URL"
      });
    }

    const resolvedStatus = status || "Todo";
    if (!DSAProblem.STATUSES.includes(resolvedStatus)) {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }

    const problem = await DSAProblem.create({
      user: req.user._id,
      title: title.trim(),
      platform: platform || "LeetCode",
      problemLink: cleanLink,
      topic: topic || "Arrays",
      difficulty: difficulty || "Medium",
      status: resolvedStatus,
      sheetTag: sheetTag || "Striver",
      notes: typeof notes === "string" ? notes.trim() : "",
      solvedAt: resolvedStatus === "Solved" ? new Date() : null
    });

    await syncTodaySolvedProblems(req.user, clientDate);

    return res.status(201).json({
      success: true,
      message: "Problem added to tracker",
      problem
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/dsa/:id
exports.updateProblem = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid problem ID" });
    }

    const problem = await DSAProblem.findOne({ _id: id, user: req.user._id });
    if (!problem) {
      return res.status(404).json({ success: false, message: "Problem not found" });
    }

    const {
      title,
      platform,
      problemLink,
      topic,
      difficulty,
      status,
      sheetTag,
      notes,
      clientDate
    } = req.body || {};

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({ success: false, message: "Problem title cannot be empty" });
      }
      problem.title = title.trim();
    }

    if (platform !== undefined) problem.platform = platform;
    if (topic !== undefined) problem.topic = topic;
    if (difficulty !== undefined) problem.difficulty = difficulty;
    if (sheetTag !== undefined) problem.sheetTag = sheetTag;
    if (notes !== undefined) problem.notes = typeof notes === "string" ? notes.trim() : "";

    if (problemLink !== undefined) {
      const cleanLink = typeof problemLink === "string" ? problemLink.trim() : "";
      if (!isValidHttpUrl(cleanLink)) {
        return res.status(400).json({
          success: false,
          message: "Problem link must be a valid http(s) URL"
        });
      }
      problem.problemLink = cleanLink;
    }

    if (status !== undefined) {
      if (!DSAProblem.STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: "Invalid status value" });
      }
      const prevStatus = problem.status;
      problem.status = status;

      if (status === "Solved" && prevStatus !== "Solved") {
        problem.solvedAt = new Date();
      } else if (status !== "Solved" && prevStatus === "Solved") {
        problem.solvedAt = null;
      }
    }

    await problem.save();
    await syncTodaySolvedProblems(req.user, clientDate);

    return res.status(200).json({
      success: true,
      message: "Problem updated successfully",
      problem
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/dsa/:id
exports.deleteProblem = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid problem ID" });
    }

    const deleted = await DSAProblem.findOneAndDelete({ _id: id, user: req.user._id });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Problem not found" });
    }

    await syncTodaySolvedProblems(req.user, req.query.date);

    return res.status(200).json({
      success: true,
      message: "Problem deleted successfully",
      deletedId: deleted._id
    });
  } catch (error) {
    return next(error);
  }
};
