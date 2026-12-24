const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const User = require("../models/User");
const Task = require("../models/Task");
const DailyGoal = require("../models/DailyGoal");
const DSAProblem = require("../models/DSAProblem");
const Project = require("../models/Project");
const { formatDateKey } = require("../utils/date");

const DEMO_EMAIL = process.env.SEED_EMAIL || "demo@devtrack.io";
const DEMO_PASSWORD = process.env.SEED_PASSWORD || "DevTrack@123";

const daysAgo = (n, hour = 18) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, 15, 0, 0);
  return d;
};

const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(23, 59, 0, 0);
  return d;
};

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not set in server/.env");
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB for seeding...");

  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 12);
    user = await User.create({
      name: "Alex Sharma",
      email: DEMO_EMAIL,
      password: hashedPassword,
      dailyGoalTarget: 3,
      weeklyGoalTarget: 18,
      dailyTaskTarget: 4
    });
    console.log(`Created demo user: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  } else {
    console.log(`Refreshing demo data for existing user: ${DEMO_EMAIL}`);
  }

  await Promise.all([
    Task.deleteMany({ user: user._id }),
    DailyGoal.deleteMany({ user: user._id }),
    DSAProblem.deleteMany({ user: user._id }),
    Project.deleteMany({ user: user._id })
  ]);

  const sampleProblems = [
    { title: "Two Sum", platform: "LeetCode", problemLink: "https://leetcode.com/problems/two-sum/", topic: "Arrays", difficulty: "Easy", status: "Solved", sheetTag: "Blind 75", notes: "Use HashMap to store seen values and complements in O(n).", solvedAt: daysAgo(0, 11) },
    { title: "Best Time to Buy and Sell Stock", platform: "LeetCode", problemLink: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/", topic: "Arrays", difficulty: "Easy", status: "Solved", sheetTag: "Striver", notes: "Track running minimum price and max profit.", solvedAt: daysAgo(1, 16) },
    { title: "Maximum Subarray (Kadane's)", platform: "LeetCode", problemLink: "https://leetcode.com/problems/maximum-subarray/", topic: "Arrays", difficulty: "Medium", status: "Solved", sheetTag: "Striver", notes: "Reset current sum whenever it drops below 0.", solvedAt: daysAgo(2, 19) },
    { title: "Product of Array Except Self", platform: "LeetCode", problemLink: "https://leetcode.com/problems/product-of-array-except-self/", topic: "Arrays", difficulty: "Medium", status: "Revisit", sheetTag: "Blind 75", notes: "Prefix & suffix passes without division." },
    { title: "Longest Substring Without Repeating Characters", platform: "LeetCode", problemLink: "https://leetcode.com/problems/longest-substring-without-repeating-characters/", topic: "Strings", difficulty: "Medium", status: "Solved", sheetTag: "Blind 75", notes: "Sliding window with last-seen index map.", solvedAt: daysAgo(0, 15) },
    { title: "Valid Anagram", platform: "LeetCode", problemLink: "https://leetcode.com/problems/valid-anagram/", topic: "Strings", difficulty: "Easy", status: "Solved", sheetTag: "Blind 75", notes: "26-char frequency array.", solvedAt: daysAgo(5, 17) },
    { title: "Reverse Linked List", platform: "LeetCode", problemLink: "https://leetcode.com/problems/reverse-linked-list/", topic: "Linked List", difficulty: "Easy", status: "Solved", sheetTag: "Love Babbar", notes: "Iterative prev/curr/next pointer reversal.", solvedAt: daysAgo(3, 14) },
    { title: "Detect Cycle in Linked List", platform: "GFG", problemLink: "https://www.geeksforgeeks.org/detect-loop-in-a-linked-list/", topic: "Linked List", difficulty: "Medium", status: "Solved", sheetTag: "Striver", notes: "Floyd's slow & fast pointers.", solvedAt: daysAgo(6, 20) },
    { title: "Lowest Common Ancestor of a Binary Tree", platform: "LeetCode", problemLink: "https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/", topic: "Trees", difficulty: "Medium", status: "Solved", sheetTag: "Striver", notes: "Post-order DFS returning matched nodes.", solvedAt: daysAgo(4, 18) },
    { title: "Binary Tree Maximum Path Sum", platform: "LeetCode", problemLink: "https://leetcode.com/problems/binary-tree-maximum-path-sum/", topic: "Trees", difficulty: "Hard", status: "Attempted", sheetTag: "Blind 75", notes: "Clamp negative child gains to 0." },
    { title: "Number of Islands", platform: "LeetCode", problemLink: "https://leetcode.com/problems/number-of-islands/", topic: "Graphs", difficulty: "Medium", status: "Solved", sheetTag: "Blind 75", notes: "DFS/BFS flood fill marking visited cells.", solvedAt: daysAgo(8, 17) },
    { title: "Course Schedule (Topo Sort)", platform: "LeetCode", problemLink: "https://leetcode.com/problems/course-schedule/", topic: "Graphs", difficulty: "Medium", status: "Solved", sheetTag: "Striver", notes: "Kahn's algorithm with in-degree queue.", solvedAt: daysAgo(11, 19) },
    { title: "Word Ladder", platform: "LeetCode", problemLink: "https://leetcode.com/problems/word-ladder/", topic: "Graphs", difficulty: "Hard", status: "Todo", sheetTag: "Striver", notes: "Shortest transformation sequence via BFS." },
    { title: "Climbing Stairs", platform: "LeetCode", problemLink: "https://leetcode.com/problems/climbing-stairs/", topic: "Dynamic Programming", difficulty: "Easy", status: "Solved", sheetTag: "Blind 75", notes: "Fibonacci recurrence in O(1) space.", solvedAt: daysAgo(12, 16) },
    { title: "Coin Change", platform: "LeetCode", problemLink: "https://leetcode.com/problems/coin-change/", topic: "Dynamic Programming", difficulty: "Medium", status: "Solved", sheetTag: "Striver", notes: "Bottom-up 1D DP for min coins.", solvedAt: daysAgo(9, 20) },
    { title: "Longest Increasing Subsequence", platform: "LeetCode", problemLink: "https://leetcode.com/problems/longest-increasing-subsequence/", topic: "Dynamic Programming", difficulty: "Medium", status: "Revisit", sheetTag: "Love Babbar", notes: "Review O(n log n) patience sorting variant." },
    { title: "Search in Rotated Sorted Array", platform: "LeetCode", problemLink: "https://leetcode.com/problems/search-in-rotated-sorted-array/", topic: "Binary Search", difficulty: "Medium", status: "Solved", sheetTag: "Striver", notes: "Identify sorted half each step.", solvedAt: daysAgo(14, 15) },
    { title: "Median of Two Sorted Arrays", platform: "LeetCode", problemLink: "https://leetcode.com/problems/median-of-two-sorted-arrays/", topic: "Binary Search", difficulty: "Hard", status: "Todo", sheetTag: "Striver", notes: "Partition binary search on shorter array." },
    { title: "Valid Parentheses", platform: "LeetCode", problemLink: "https://leetcode.com/problems/valid-parentheses/", topic: "Stack/Queue", difficulty: "Easy", status: "Solved", sheetTag: "Blind 75", notes: "Stack matching opening & closing brackets.", solvedAt: daysAgo(16, 18) },
    { title: "N-Queens", platform: "LeetCode", problemLink: "https://leetcode.com/problems/n-queens/", topic: "Recursion", difficulty: "Hard", status: "Attempted", sheetTag: "Striver", notes: "Backtracking with column/diagonal sets." },
    { title: "Jump Game", platform: "LeetCode", problemLink: "https://leetcode.com/problems/jump-game/", topic: "Greedy", difficulty: "Medium", status: "Solved", sheetTag: "Blind 75", notes: "Track farthest reachable index greedily.", solvedAt: daysAgo(20, 17) },
    { title: "Subsets II", platform: "LeetCode", problemLink: "https://leetcode.com/problems/subsets-ii/", topic: "Recursion", difficulty: "Medium", status: "Solved", sheetTag: "Striver", notes: "Sort and skip duplicates at the same recursion level.", solvedAt: daysAgo(24, 19) }
  ];

  await DSAProblem.insertMany(sampleProblems.map((p) => ({ ...p, user: user._id })));

  const sampleTasks = [
    { title: "Revise Sliding Window & Two Pointer notes", description: "Walk through 5 medium patterns before mock interview.", status: "todo", priority: "high", deadline: daysFromNow(1) },
    { title: "Apply to 5 backend SDE intern openings", description: "Tailor resume bullet points with DevTrack metrics.", status: "in-progress", priority: "high", deadline: daysFromNow(2) },
    { title: "Practice SQL joins & indexing queries", description: "Review B-tree indexes, GROUP BY, and window functions.", status: "todo", priority: "medium", deadline: daysFromNow(4) },
    { title: "Update GitHub README for Portfolio V2", description: "Add architecture diagram and deployment screenshots.", status: "todo", priority: "low", deadline: daysFromNow(6) },
    { title: "Fix overdue mock test review sheet", description: "Document mistakes from last weekend's Codeforces round.", status: "in-progress", priority: "high", deadline: daysAgo(1, 23) },
    { title: "Complete OS Deadlocks revision", description: "Banker's algorithm & Coffman conditions.", status: "completed", priority: "medium", deadline: daysAgo(0, 23), completedAt: daysAgo(0, 14) },
    { title: "Write unit tests for Auth middleware", description: "Cover missing token, malformed JWT, and expired cases.", status: "completed", priority: "high", deadline: daysAgo(1, 23), completedAt: daysAgo(1, 17) },
    { title: "Review System Design load balancing basics", description: "Round-robin, consistent hashing, L4 vs L7.", status: "completed", priority: "medium", deadline: daysAgo(2, 23), completedAt: daysAgo(2, 18) },
    { title: "Refactor Express error handling", description: "Standardize 400/401/404/409 JSON payloads.", status: "completed", priority: "medium", deadline: daysAgo(4, 23), completedAt: daysAgo(4, 20) },
    { title: "Watch Graph shortest path lecture", description: "Dijkstra vs Bellman-Ford trade-offs.", status: "completed", priority: "low", deadline: daysAgo(6, 23), completedAt: daysAgo(6, 15) }
  ];

  await Task.insertMany(sampleTasks.map((t) => ({ ...t, user: user._id })));

  const sampleProjects = [
    {
      name: "DevTrack Placement Platform",
      description: "Full-stack MERN productivity tracker for DSA sheets, Kanban tasks, project tracking, and coding consistency analytics.",
      category: "Personal",
      status: "In Progress",
      technologies: ["React", "Node.js", "Express", "MongoDB", "Recharts", "JWT"],
      githubUrl: "https://github.com/example/devtrack",
      liveUrl: "https://devtrack-demo.vercel.app",
      startDate: daysAgo(28),
      targetDate: daysFromNow(7),
      progress: 85
    },
    {
      name: "Smart Campus Scheduler",
      description: "Academic capstone tool generating clash-free lab and lecture timetables using constraint backtracking.",
      category: "Academic",
      status: "Completed",
      technologies: ["Python", "FastAPI", "PostgreSQL", "React"],
      githubUrl: "https://github.com/example/campus-scheduler",
      liveUrl: "",
      startDate: daysAgo(90),
      targetDate: daysAgo(15),
      progress: 100
    },
    {
      name: "Real-Time Code Collab Room",
      description: "Hackathon prototype enabling multi-cursor JavaScript editing and chat rooms via WebSockets.",
      category: "Hackathon",
      status: "Completed",
      technologies: ["React", "Socket.io", "Express", "Monaco Editor"],
      githubUrl: "https://github.com/example/code-collab",
      liveUrl: "https://collab-room.vercel.app",
      startDate: daysAgo(50),
      targetDate: daysAgo(40),
      progress: 100
    },
    {
      name: "CLI Git Release Helper",
      description: "Open-source Node CLI tool automating semantic changelog generation from conventional commits.",
      category: "Open Source",
      status: "Planning",
      technologies: ["Node.js", "TypeScript", "Commander"],
      githubUrl: "https://github.com/example/git-release-helper",
      liveUrl: "",
      startDate: daysAgo(3),
      targetDate: daysFromNow(25),
      progress: 15
    },
    {
      name: "Expense Split Mobile Web App",
      description: "Group expense settlement tracker using greedy min-cash-flow simplification.",
      category: "Personal",
      status: "On Hold",
      technologies: ["Next.js", "Prisma", "Tailwind CSS"],
      githubUrl: "",
      liveUrl: "",
      startDate: daysAgo(60),
      targetDate: daysFromNow(30),
      progress: 40
    }
  ];

  await Project.insertMany(sampleProjects.map((p) => ({ ...p, user: user._id })));

  await DailyGoal.create({
    user: user._id,
    date: formatDateKey(),
    targetProblems: user.dailyGoalTarget,
    completedProblems: 2,
    targetTasks: user.dailyTaskTarget,
    completedTasks: 1
  });

  console.log("Seeded successfully:");
  console.log(`- DSA Problems: ${sampleProblems.length}`);
  console.log(`- Tasks:        ${sampleTasks.length}`);
  console.log(`- Projects:     ${sampleProjects.length}`);
  console.log(`- Demo login:   ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
