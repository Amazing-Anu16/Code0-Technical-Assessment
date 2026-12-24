const express = require("express");
const router = express.Router();

const {
  getProblems,
  getDsaStats,
  createProblem,
  updateProblem,
  deleteProblem
} = require("../controllers/dsaController");
const protect = require("../middleware/authMiddleware");

router.use(protect);

router.get("/stats", getDsaStats);

router.route("/")
  .get(getProblems)
  .post(createProblem);

router.route("/:id")
  .put(updateProblem)
  .delete(deleteProblem);

module.exports = router;
