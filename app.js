require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

// Making Database connection
const db = require("./db/knex");

// Now trying to add rate limiting in the application
const rateLimit = require("express-rate-limit");

// Router Routes i guess
const rentalRoutes = require("./routes/rentals");
const userRoutes = require("./routes/users");
const ratingsRoutes = require("./routes/ratings");

// Swagger related documents
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./swagger/rentals-openapi.json");

// Requirements for https adding
const https = require("https");
const fs = require("fs");


// Middleware
app.use(cors());
app.use(express.json());


// I wasnt sure if this is the best approach.. For now, I've allowed 100 request per 15 minute. 
// This is the general limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: "Too many requests, please try again later."
});
app.use("/rentals", limiter);
app.use("/ratings", limiter);


// Swagger documentation
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Routes
app.use("/rentals", rentalRoutes);
app.use("/user", userRoutes);
app.use("/ratings", ratingsRoutes);
app.set("json spaces", 2);

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    message: "CAB230 Rentals API running"
  });
});

// Testing the  db connection
db.raw("SELECT 1")
  .then(() => {
    console.log("Database connected");
  })
  .catch((err) => {
    console.error("Database connection failed:");
    console.error(err);
  });



const credentials = {
  key: fs.readFileSync("./certs/selfsigned.key"),
  cert: fs.readFileSync("./certs/selfsigned.crt")
};

// Start server
const PORT = process.env.PORT || 3000;

https.createServer(
  credentials,
  app
).listen(PORT, () => {
  console.log(
    `Server listening on https://localhost:${PORT}`
  );
});