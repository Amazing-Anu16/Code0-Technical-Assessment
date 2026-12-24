const { computeUserAnalytics } = require("../utils/analyticsService");

// GET /api/analytics?date=YYYY-MM-DD
exports.getAnalytics = async (req, res, next) => {
  try {
    const analytics = await computeUserAnalytics(req.user._id, req.query.date);
    return res.status(200).json({
      success: true,
      analytics
    });
  } catch (error) {
    return next(error);
  }
};
