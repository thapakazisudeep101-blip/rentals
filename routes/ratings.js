const express = require("express");
const router = express.Router();

const db = require("../db/knex");
const auth = require("../middleware/auth");


// POST /ratings/rentals/:id
router.post("/rentals/:id", auth, async (req, res) => {
  try {

    // No query parameters allowed
    const queryParams = Object.keys(req.query);

    if (queryParams.length > 0) {
      return res.status(400).json({
        error: true,
        message: `Invalid query parameters: ${queryParams.join(", ")}. Query parameters are not permitted.`
      });
    }

    const rentalId = parseInt(req.params.id);
    const userEmail = req.user.email;

    const { rating, comment } = req.body;

    // Check rental exists
    const rental = await db("data")
      .where("id", rentalId)
      .first();

    if (!rental) {
      return res.status(404).json({
        error: true,
        message: "No rental exists with this ID."
      });
    }

    // Validate rating
    if (
      rating === undefined ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      return res.status(400).json({
        error: true,
        message:
          "Invalid rating. Rating must be an integer value between 1 and 5."
      });
    }

    // Optional comment validation
    if (
      comment !== undefined &&
      (
        typeof comment !== "string" ||
        comment.length < 1 ||
        comment.length > 2000
      )
    ) {
      return res.status(400).json({
        error: true,
        message:
          "Invalid comment parameter. Comment must be a string 1-2000 characters long."
      });
    }

    const existingRating = await db("ratings")
      .where({
        rentalId,
        userEmail
      })
      .first();

    if (existingRating) {

      await db("ratings")
        .where({
          rentalId,
          userEmail
        })
        .update({
          rating,
          comment,
          dateTime: db.fn.now()
        });

    } else {

      await db("ratings")
        .insert({
          rentalId,
          userEmail,
          rating,
          comment
        });

    }

    // Return saved rating
    const savedRating = await db("ratings")
      .where({
        rentalId,
        userEmail
      })
      .first();

    res.status(201).json({
      rating: savedRating.rating,
      dateTime: savedRating.dateTime
    });

  } catch (err) {

    res.status(500).json({
      error: true,
      message: err.message
    });

  }
});

// GET /ratings/rentals/:id
router.get("/rentals/:id", auth, async (req, res) => {
  try {

    // Since No query parameters allowed - we count how many parameters we got in the request
    const queryParams = Object.keys(req.query);

    // If there is any, show error parameter message
    if (queryParams.length > 0) {
      return res.status(400).json({
        error: true,
        message: `Invalid query parameters: ${queryParams.join(", ")}. Query parameters are not permitted.`
      });
    }

    const rentalId = parseInt(req.params.id);
    const userEmail = req.user.email;

    const rating = await db("ratings")
      .where({
        rentalId,
        userEmail
      })
      .first();

    if (!rating) {
      return res.status(404).json({
        error: true,
        message: "No rating exists with this rental ID."
      });
    }

    const response = {
      rating: rating.rating,
      dateTime: rating.dateTime
    };

    // Include comment only if it exists
    if (rating.comment) {
      response.comment = rating.comment;
    }

    res.json(response);

  } catch (err) {

    res.status(500).json({
      error: true,
      message: err.message
    });

  }
});

// GET /ratings
router.get("/", auth, async (req, res) => {
  try {

    // Validate page parameter
    if (req.query.page !== undefined) {

      const page = Number(req.query.page);

      if (
        !Number.isInteger(page) ||
        page < 1
      ) {
        return res.status(400).json({
          error: true,
          message:
            "Invalid page parameter. Must be an integer greater than or equal to 1."
        });
      }

    }

    const userEmail = req.user.email;
    const page = parseInt(req.query.page) || 1;
    const perPage = 20;
    const offset = (page - 1) * perPage;

    // Count total ratings
    const totalResult = await db("ratings")
      .where("userEmail", userEmail)
      .count("* as count")
      .first();

    const total = Number(totalResult.count);

    // Fetch ratings
    const ratings = await db("ratings")
      .where("userEmail", userEmail)
      .select(
        "rentalId",
        "rating",
        "dateTime"
      )
      .limit(perPage)
      .offset(offset);

    res.json({
      data: ratings,
      pagination: {
        total,
        lastPage: Math.ceil(total / perPage),
        prevPage: page > 1 ? page - 1 : null,
        nextPage:
          page < Math.ceil(total / perPage)
            ? page + 1
            : null,
        perPage,
        currentPage: page,
        from: offset,
        to: offset + ratings.length
      }
    });

  } catch (err) {

    res.status(500).json({
      error: true,
      message: err.message
    });

  }
});

// POST /ratings/debugEraseRatings
router.post("/debugEraseRatings", async (req, res) => {
  try {

    await db("ratings").del();

    res.json({
      message: "All ratings successfully erased."
    });

  } catch (err) {

    res.status(500).json({
      error: true,
      message: err.message
    });

  }
});


module.exports = router;