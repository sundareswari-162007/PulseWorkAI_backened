import fs from "fs";
import path from "path";
import Task from "../models/Task.js";

const validStatuses = ["To do", "Doing", "Done"];
const validPriorities = ["Low", "Medium", "High", "Urgent"];

export async function listTasks(req, res, next) {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== "All") filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    const tasks = await Task.find(filter).populate("createdBy", "name").sort({ updatedAt: -1 });
    res.json({ tasks });
  } catch (err) { next(err); }
}

export async function createTask(req, res, next) {
  try {
    const { title, description = "", status = "To do", priority = "Medium", dueDate } = req.body;
    if (!title || title.trim().length < 3 || title.trim().length > 120) return res.status(400).json({ message: "Title must be 3-120 characters" });
    if (!validStatuses.includes(status) || !validPriorities.includes(priority)) return res.status(400).json({ message: "Invalid status or priority" });
    const task = await Task.create({ title: title.trim(), description, status, priority, dueDate: dueDate || null, createdBy: req.user._id });
    res.status(201).json({ task });
  } catch (err) { next(err); }
}

export async function getTask(req, res, next) {
  try {
    const task = await Task.findById(req.params.id).populate("createdBy", "name");
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json({ task });
  } catch (err) { next(err); }
}

export async function updateTask(req, res, next) {
  try {
    if (req.body.title !== undefined && (req.body.title.trim().length < 3 || req.body.title.trim().length > 120))
      return res.status(400).json({ message: "Title must be 3-120 characters" });
    if (req.body.status && !validStatuses.includes(req.body.status)) return res.status(400).json({ message: "Invalid status" });
    if (req.body.priority && !validPriorities.includes(req.body.priority)) return res.status(400).json({ message: "Invalid priority" });
    const allowed = ["title", "description", "status", "priority", "dueDate"];
    const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
    const task = await Task.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json({ task });
  } catch (err) { next(err); }
}

export async function deleteTask(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    task.attachments.forEach(file => { if (fs.existsSync(file.path)) fs.unlinkSync(file.path); });
    await task.deleteOne();
    res.json({ message: "Task deleted" });
  } catch (err) { next(err); }
}

export async function addAttachment(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) { if (req.file) fs.unlinkSync(req.file.path); return res.status(404).json({ message: "Task not found" }); }
    if (!req.file) return res.status(400).json({ message: "Choose a PNG or JPG file" });
    task.attachments.push({ originalName: req.file.originalname, filename: req.file.filename, mimetype: req.file.mimetype, size: req.file.size, path: req.file.path });
    await task.save();
    res.status(201).json({ task });
  } catch (err) { next(err); }
}

export async function removeAttachment(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    const file = task.attachments.id(req.params.attachmentId);
    if (!file) return res.status(404).json({ message: "Attachment not found" });
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    file.deleteOne();
    await task.save();
    res.json({ task });
  } catch (err) { next(err); }
}
