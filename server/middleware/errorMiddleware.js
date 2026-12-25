
const errorMiddleware = (err, req, res, next) => {
  console.error(err);

  if (err.code === 11000) {
    return res.status(409).json({
      message: "A record with this value already exists.",
    });
  }


  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: err.message,
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      message: "Invalid ID format.",
    });
  }

  if (err.name === "StrictModeError") {
    return res.status(400).json({
      message: "Invalid data provided.",
    });
  }

  if (err.statusCode) {
    return res.status(err.statusCode).json({
      message: err.message,
    });
  }

  return res.status(500).json({
    message: "Internal server error.",
  });
};

module.exports = errorMiddleware;
