const express = require("express");
const {
  createComplaint,
  getComplaints,
  updateStatus
} = require("../controllers/complaintController");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, createComplaint);
router.get("/", protect, getComplaints);
router.put("/:id", protect, updateStatus);

module.exports = router;
