const mongoose = require("mongoose");
const Project = require("../models/Project");

const isValidHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const normalizeTechnologies = (input) => {
  const raw = Array.isArray(input)
    ? input
    : typeof input === "string"
    ? input.split(",")
    : [];

  const seen = new Set();
  const result = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean.slice(0, 40));
    }
  }
  return result.slice(0, 20);
};

const parseOptionalDate = (value, fieldLabel) => {
  if (value === undefined) return { provided: false, value: undefined };
  if (value === null || value === "") return { provided: true, value: null };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { provided: true, error: `Invalid ${fieldLabel}` };
  }
  return { provided: true, value: parsed };
};

// GET /api/projects?status=&category=&search=
exports.getProjects = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    const { status, category, search } = req.query;

    if (status && status !== "all") {
      if (!Project.STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: "Invalid status filter" });
      }
      filter.status = status;
    }

    if (category && category !== "all") {
      if (!Project.CATEGORIES.includes(category)) {
        return res.status(400).json({ success: false, message: "Invalid category filter" });
      }
      filter.category = category;
    }

    if (typeof search === "string" && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { description: { $regex: escaped, $options: "i" } },
        { technologies: { $elemMatch: { $regex: escaped, $options: "i" } } }
      ];
    }

    const projects = await Project.find(filter).sort({ updatedAt: -1 }).lean();

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/projects
exports.createProject = async (req, res, next) => {
  try {
    const {
      name,
      description,
      category,
      status,
      technologies,
      githubUrl,
      liveUrl,
      startDate,
      targetDate,
      progress
    } = req.body || {};

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ success: false, message: "Project name is required" });
    }

    const cleanGithub = typeof githubUrl === "string" ? githubUrl.trim() : "";
    const cleanLive = typeof liveUrl === "string" ? liveUrl.trim() : "";

    if (!isValidHttpUrl(cleanGithub)) {
      return res.status(400).json({ success: false, message: "GitHub URL must be a valid http(s) URL" });
    }
    if (!isValidHttpUrl(cleanLive)) {
      return res.status(400).json({ success: false, message: "Live URL must be a valid http(s) URL" });
    }

    const startParsed = parseOptionalDate(startDate, "start date");
    if (startParsed.error) {
      return res.status(400).json({ success: false, message: startParsed.error });
    }
    const targetParsed = parseOptionalDate(targetDate, "target date");
    if (targetParsed.error) {
      return res.status(400).json({ success: false, message: targetParsed.error });
    }

    const resolvedStatus = status || "Planning";
    let resolvedProgress =
      progress !== undefined ? Math.max(0, Math.min(100, Math.round(Number(progress) || 0))) : 0;
    if (resolvedStatus === "Completed" && progress === undefined) {
      resolvedProgress = 100;
    }

    const project = await Project.create({
      user: req.user._id,
      name: name.trim(),
      description: typeof description === "string" ? description.trim() : "",
      category: category || "Personal",
      status: resolvedStatus,
      technologies: normalizeTechnologies(technologies),
      githubUrl: cleanGithub,
      liveUrl: cleanLive,
      startDate: startParsed.provided ? startParsed.value : null,
      targetDate: targetParsed.provided ? targetParsed.value : null,
      progress: resolvedProgress
    });

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      project
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/projects/:id
exports.updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid project ID" });
    }

    const project = await Project.findOne({ _id: id, user: req.user._id });
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    const {
      name,
      description,
      category,
      status,
      technologies,
      githubUrl,
      liveUrl,
      startDate,
      targetDate,
      progress
    } = req.body || {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ success: false, message: "Project name cannot be empty" });
      }
      project.name = name.trim();
    }

    if (description !== undefined) {
      project.description = typeof description === "string" ? description.trim() : "";
    }

    if (category !== undefined) project.category = category;

    if (technologies !== undefined) {
      project.technologies = normalizeTechnologies(technologies);
    }

    if (githubUrl !== undefined) {
      const cleanGithub = typeof githubUrl === "string" ? githubUrl.trim() : "";
      if (!isValidHttpUrl(cleanGithub)) {
        return res.status(400).json({ success: false, message: "GitHub URL must be a valid http(s) URL" });
      }
      project.githubUrl = cleanGithub;
    }

    if (liveUrl !== undefined) {
      const cleanLive = typeof liveUrl === "string" ? liveUrl.trim() : "";
      if (!isValidHttpUrl(cleanLive)) {
        return res.status(400).json({ success: false, message: "Live URL must be a valid http(s) URL" });
      }
      project.liveUrl = cleanLive;
    }

    if (startDate !== undefined) {
      const startParsed = parseOptionalDate(startDate, "start date");
      if (startParsed.error) {
        return res.status(400).json({ success: false, message: startParsed.error });
      }
      project.startDate = startParsed.value;
    }

    if (targetDate !== undefined) {
      const targetParsed = parseOptionalDate(targetDate, "target date");
      if (targetParsed.error) {
        return res.status(400).json({ success: false, message: targetParsed.error });
      }
      project.targetDate = targetParsed.value;
    }

    if (progress !== undefined) {
      const num = Number(progress);
      if (!Number.isFinite(num) || num < 0 || num > 100) {
        return res.status(400).json({ success: false, message: "Progress must be between 0 and 100" });
      }
      project.progress = Math.round(num);
    }

    if (status !== undefined) {
      if (!Project.STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: "Invalid status value" });
      }
      project.status = status;
      if (status === "Completed" && progress === undefined) {
        project.progress = 100;
      }
    }

    await project.save();

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/projects/:id
exports.deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid project ID" });
    }

    const deleted = await Project.findOneAndDelete({ _id: id, user: req.user._id });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Project deleted successfully",
      deletedId: deleted._id
    });
  } catch (error) {
    return next(error);
  }
};
