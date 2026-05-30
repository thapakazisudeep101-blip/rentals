const express = require("express");
const router = express.Router();

const db = require("../db/knex");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const rateLimit = require("express-rate-limit");

// I've made a separate limiter for authentication so that brute force attacks could be prevented. 
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15, // ONly allowing 15 login attempts every 15 minutes.    
  standardHeaders: true,
  legacyHeaders: false,
  message: "Too many login attempts, please try again later."
});


const optionalAuth = (req, res, next) => {

  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next();
  }

  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: true,
      message: "Authorization header is malformed"
    });
  }

  const token = authHeader.split(" ")[1];

  try {

    req.user = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    next();

  } catch (err) {

    if (err.name === "TokenExpiredError") {
      return res.status(401).json({
        error: true,
        message: "JWT token has expired"
      });
    }

    return res.status(401).json({
      error: true,
      message: "Invalid JWT token"
    });

  }
};


// Whenever the user registers, they do the post request on register route
router.post("/register", async (req, res) => {
    try {
        
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({
                error: true,
                message:
                "Request body incomplete, both email and password are required"
            });
        }
        
        const existingUser = await db("users")
        .where("email", email)
        .first();
        
        if (existingUser) {
            return res.status(409).json({
                error: true,
                message: "User already exists"
            });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Insert user
        await db("users").insert({
            email,
            password: hashedPassword
        });
        
        res.status(201).json({
            message: "User created"
        });
        
    } catch (err) {
        
        res.status(500).json({
            error: true,
            message: err.message
        });
        
    }
});


// While logging, the user does POST login request
router.post("/login", loginLimiter, async (req, res) => {
  try {

    const { email, password } = req.body;

    // Validate body
    if (!email || !password) {
      return res.status(400).json({
        error: true,
        message:
          "Request body incomplete, both email and password are required"
      });
    }

    // Find user
    const user = await db("users")
      .where("email", email)
      .first();

    // User not found
    if (!user) {
      return res.status(401).json({
        error: true,
        message: "Incorrect email or password"
      });
    }

    // Compare passwords
    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        error: true,
        message: "Incorrect email or password"
      });
    }

    // Generate JWT
    const token = jwt.sign(
      { email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    // Success response
    res.json({
      token,
      tokenType: "Bearer",
      expiresIn: 86400
    });

  } catch (err) {

    res.status(500).json({
      error: true,
      message: err.message
    });

  }
});


// This one is used for debugging. 

router.post("/debugLogin", loginLimiter, async (req, res) => {
  try {

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: true,
        message:
          "Request body incomplete, both email and password are required"
      });
    }

    const user = await db("users")
      .where("email", email)
      .first();

    if (!user) {
      return res.status(401).json({
        error: true,
        message: "Incorrect email or password"
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        error: true,
        message: "Incorrect email or password"
      });
    }

    // 1 SECOND TOKEN
    const token = jwt.sign(
      { email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "1s" }
    );

    res.json({
      token,
      tokenType: "Bearer",
      expiresIn: 1
    });

  } catch (err) {

    res.status(500).json({
      error: true,
      message: err.message
    });

  }
});




router.get("/:email/profile", optionalAuth, async (req, res) => {
  try {

    const email = req.params.email;

    const user = await db("users")
      .where("email", email)
      .first();

    if (!user) {
      return res.status(404).json({
        error: true,
        message: "User not found"
      });
    }

    const ownProfile =
      req.user &&
      req.user.email === email;

    if (ownProfile) {

      return res.json({
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        dob: user.dob,
        address: user.address
      });

    }

    return res.json({
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName
    });

  } catch (err) {

    res.status(500).json({
      error: true,
      message: err.message
    });

  }
});


const auth = require("../middleware/auth");
// This makes sure the request is passed through the middleware
router.get("/protected", auth, async (req, res) => {

  res.json({
    message: "Protected route accessed successfully",
    user: req.user
  });

});



router.put("/:email/profile", auth, async (req, res) => {
  try {

    const email = req.params.email;

    if (req.user.email !== email) {
      return res.status(403).json({
        error: true,
        message: "Forbidden"
      });
    }

    const user = await db("users")
      .where("email", email)
      .first();

    if (!user) {
      return res.status(404).json({
        error: true,
        message: "User not found"
      });
    }

    const {
      firstName,
      lastName,
      dob,
      address
    } = req.body;

    if (
      firstName === undefined ||
      lastName === undefined ||
      dob === undefined ||
      address === undefined
    ) {
      return res.status(400).json({
        error: true,
        message:
          "Request body incomplete: firstName, lastName, dob and address are required."
      });
    }

    if (
      typeof firstName !== "string" ||
      typeof lastName !== "string" ||
      typeof address !== "string"
    ) {
      return res.status(400).json({
        error: true,
        message:
          "Request body invalid: firstName, lastName and address must be strings only."
      });
    }

    const dobDate = new Date(dob);

    if (
      isNaN(dobDate.getTime()) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dob)
    ) {
      return res.status(400).json({
        error: true,
        message:
          "Invalid input: dob must be a real date in format YYYY-MM-DD."
      });
    }

    if (dobDate > new Date()) {
      return res.status(400).json({
        error: true,
        message:
          "Invalid input: dob must be a date in the past."
      });
    }

    await db("users")
      .where("email", email)
      .update({
        firstName,
        lastName,
        dob,
        address
      });

    res.json({
      email,
      firstName,
      lastName,
      dob,
      address
    });

  } catch (err) {

    res.status(500).json({
      error: true,
      message: err.message
    });

  }
});






module.exports = router;