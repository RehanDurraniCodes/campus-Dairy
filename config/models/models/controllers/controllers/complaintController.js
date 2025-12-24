const Complaint = require("../models/Complaint");

/* Submit complaint */
exports.createComplaint = async (req, res) => {
  const complaint = await Complaint.create({
    ...req.body,
    user: req.user.id
  });
  res.status(201).json(complaint);
};

/* View complaints */
exports.getComplaints = async (req, res) => {
  const complaints =
    req.user.role === "admin"
      ? await Complaint.find().populate("user", "email")
      : await Complaint.find({ user: req.user.id });

  res.json(complaints);
};

/* Update status (admin) */
exports.updateStatus = async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  complaint.status = req.body.status;
  await complaint.save();

  res.json({ message: "Status updated" });
};
