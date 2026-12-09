export default function errorHandler(err, _req, res, _next) {
  console.error(err);
  if (err.code === "LIMIT_FILE_SIZE") return res.status(400).json({ message: "File must be 5 MB or smaller" });
  return res.status(err.status || 500).json({ message: err.message || "Server error" });
}
