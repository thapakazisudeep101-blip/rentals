const jwt = require("jsonwebtoken");

const auth = (req, res, next) => {

  const authHeader = req.headers.authorization;

  // Missing header
  if (!authHeader) {
    return res.status(401).json({
      error: true,
      message: "Authorization header ('Bearer token') not found"
    });
  }

  // Malformed header
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: true,
      message: "Authorization header is malformed"
    });
  }

  // Extract token
  const token = authHeader.split(" ")[1];

  try {

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Attach user info
    req.user = decoded;

    next();

  } catch (err) {

    // Expired token
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({
        error: true,
        message: "JWT token has expired"
      });
    }

    // Invalid token
    return res.status(401).json({
      error: true,
      message: "Invalid JWT token"
    });

  }
};

module.exports = auth;