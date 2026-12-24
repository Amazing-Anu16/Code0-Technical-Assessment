const express = require("express");
const router = express.Router();

const {
  getDashboardSummary,
  updateDailyGoal
} = require("../controllers/dashboardController");
const protect = require("../middleware/authMiddleware");

router.use(protect);

router.get("/summary", getDashboardSummary);
router.put("/daily-goal", updateDailyGoal);

module.exports = router;
