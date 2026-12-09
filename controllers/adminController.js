import User from "../models/User.js";

export async function listUsers(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const [users, total] = await Promise.all([
      User.find().select("name email role createdAt").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      User.countDocuments()
    ]);
    res.json({ users, page, pages: Math.ceil(total / limit), total });
  } catch (err) { next(err); }
}
