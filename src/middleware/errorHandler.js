export function errorHandler(error, _req, res, _next) {
  const message = error instanceof Error ? error.message : "Unexpected error";
  console.error(message);
  res.status(500).json({
    success: false,
    error: "Unexpected error",
  });
}
