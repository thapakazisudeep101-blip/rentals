const express = require("express");
const router = express.Router();

const db = require("../db/knex");

// GET /rentals/states
// GET /rentals/states
router.get("/states", async (req, res) => {
  try {

    // Since this endpoint does not take any query - We are checking if has any. 
    const queryParams = Object.keys(req.query);

    // If there was any parameter found, then errorn message is displayed as asked in the swagger documentation
    if (queryParams.length > 0) {
      return res.status(400).json({
        error: true,
        message: `Invalid query parameters: ${queryParams.join(", ")}. Query parameters are not permitted.`
      });
    }

    const states = await db("data")
      .distinct("state")
      .orderBy("state");

    const stateArray = states.map(
      (state) => state.state
    );

    res.json(stateArray);

  } catch (err) {

    res.status(500).json({
      error: true,
      message: err.message
    });

  }
});



// This endpoint is for property-types
router.get("/property-types", async (req, res) => {
  try {

    // Similar as above. No parameter is required. 
    const queryParams = Object.keys(req.query);

    // So if there is any parameter input, then error message is displayed.
    if (queryParams.length > 0) {
      return res.status(400).json({
        error: true,
        message: `Invalid query parameters: ${queryParams.join(", ")}. Query parameters are not permitted.`
      });
    }

    const propertyTypes = await db("data")
      .distinct("propertyType")
      .whereNotNull("propertyType")
      .orderBy("propertyType");

    const propertyTypeArray = propertyTypes.map(
      (property) => property.propertyType
    );

    res.json(propertyTypeArray);

  } catch (err) {

    res.status(500).json({
      error: true,
      message: err.message
    });

  }
});


// These are the allowed parameters while searching any rentals
const allowedParams = [
  "page",
  "state",
  "suburb",
  "postcode",
  "propertyType",
  "propertyTypes",
  "minimumRent",
  "maximumRent",
  "minimumBedrooms",
  "maximumBedrooms",
  "minimumBathrooms",
  "maximumBathrooms",
  "minimumParking",
  "maximumParking",
  "minimumRating",
  "maximumRating",
  "sortBy",
  "sortOrder"
];

router.get("/search", async (req, res) => {
  try {

    const queryParams = Object.keys(req.query);
    // Checking if any of the parameter is not from the list of allowed parameters. 
    const invalidParams = queryParams.filter(
      (param) => !allowedParams.includes(param)
    );

    // If anything was found, then there is invalid parameter
    if (invalidParams.length > 0) {
      return res.status(400).json({
        error: true,
        message: `Invalid query parameters: ${invalidParams.join(", ")}.`
      });
    }


    // Pagination is kind of a hack, which i find from stackoverflow. SOmehow it worked
    const page = parseInt(req.query.page) || 1;
    const perPage = 10;
    const offset = (page - 1) * perPage;

    // Main rentals query
    let rentalsQuery = db("data").select(
      "id",
      "title",
      "rent",
      "propertyType",
      "postcode",
      "state",
      "suburb",
      "bathrooms",
      "bedrooms",
      "parkingSpaces"
    );

    // Count query
    let countQuery = db("data");

    // Filtering by state
    if (req.query.state) {
      rentalsQuery = rentalsQuery.where("state",
        req.query.state
      );

      countQuery = countQuery.where(
        "state",
        req.query.state
      );
    }

    // Filtering by property type
    if (req.query.propertyType) {
      rentalsQuery = rentalsQuery.where(
        "propertyType",
        req.query.propertyType
      );

      countQuery = countQuery.where(
        "propertyType",
        req.query.propertyType
      );
    }

    // Filtering suburb
    if (req.query.suburb) {
      rentalsQuery = rentalsQuery.where(
        "suburb",
        "like",
        `%${req.query.suburb}%`
      );

      countQuery = countQuery.where(
        "suburb",
        "like",
        `%${req.query.suburb}%`
      );
    }

    // POSTCOde filter
    if (req.query.postcode) {
      rentalsQuery = rentalsQuery.where(
        "postcode",
        req.query.postcode
      );

      countQuery = countQuery.where(
        "postcode",
        req.query.postcode
      );
    }

    // Min Rent FIlters
    if (req.query.minimumRent) {
      rentalsQuery = rentalsQuery.where(
        "rent",
        ">=",
        req.query.minimumRent
      );

      countQuery = countQuery.where(
        "rent",
        ">=",
        req.query.minimumRent
      );

    }

    // MAX Rent Filters
    if (req.query.maximumRent) {
      rentalsQuery = rentalsQuery.where(
        "rent",
        "<=",
        req.query.maximumRent
      );

      countQuery = countQuery.where(
        "rent",
        "<=",
        req.query.maximumRent
      );
    }

    // Bedrooom filters
    if (req.query.minimumBedrooms) {
      rentalsQuery = rentalsQuery.where(
        "bedrooms",
        ">=",
        req.query.minimumBedrooms
      );

      countQuery = countQuery.where(
        "bedrooms",
        ">=",
        req.query.minimumBedrooms
      );

    }

    if (req.query.maximumBedrooms) {

      rentalsQuery = rentalsQuery.where(
        "bedrooms",
        "<=",
        req.query.maximumBedrooms
      );

      countQuery = countQuery.where(
        "bedrooms",
        "<=",
        req.query.maximumBedrooms
      );

    }

    // Bathroom FIlters
    if (req.query.minimumBathrooms) {
      rentalsQuery = rentalsQuery.where(
        "bathrooms",
        ">=",
        req.query.minimumBathrooms
      );

      countQuery = countQuery.where(
        "bathrooms",
        ">=",
        req.query.minimumBathrooms
      );

    }

    if (req.query.maximumBathrooms) {
      rentalsQuery = rentalsQuery.where(
        "bathrooms",
        "<=",
        req.query.maximumBathrooms
      );

      countQuery = countQuery.where(
        "bathrooms",
        "<=",
        req.query.maximumBathrooms
      );

    }


    // Parking Filters
    if (req.query.minimumParking) {
      rentalsQuery = rentalsQuery.where("parkingSpaces", ">=", req.query.minimumParking);
      countQuery = countQuery.where("parkingSpaces", ">=", req.query.minimumParking);
    }

    if (req.query.maximumParking) {
      rentalsQuery = rentalsQuery.where(
        "parkingSpaces",
        "<=",
        req.query.maximumParking
      );

      countQuery = countQuery.where(
        "parkingSpaces",
        "<=",
        req.query.maximumParking
      );
    }

    // Sorting
    const validSortFields = [
    "rent",
    "bedrooms",
    "bathrooms",
    "parkingSpaces"
    ];

    const sort = req.query.sortBy;
    const order = req.query.sortOrder || "asc";

    if (
        sort &&
        validSortFields.includes(sort)
    ) {
        rentalsQuery = rentalsQuery.orderBy(sort, order);
    }

    // Total count
    const totalResult = await countQuery
      .count("* as count")
      .first();

    const total = Number(totalResult.count);

    // Paginated rentals
    const rentals = await rentalsQuery
      .limit(perPage)
      .offset(offset);

    // Ensuring the output is well json format
    res.json({
      data: rentals,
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
        to: offset + rentals.length
      }
    });

  } catch (err) {

    res.status(500).json({
      error: true,
      message: err.message
    });

  }
});



// GET /rentals/:id
router.get("/:id", async (req, res) => {
  try {

     // No query parameters allowed
    const queryParams = Object.keys(req.query);
    if (queryParams.length > 0) {
      return res.status(400).json({
        error: true,
        message: `Invalid query parameters: ${queryParams.join(", ")}. Query parameters are not permitted.`
      });
    }

    // Find rental
    const rentalId = parseInt(req.params.id);
    const rental = await db("data")
      .where("id", rentalId)
      .first();

    if (!rental) {
      return res.status(404).json({
        error: true,
        message: "No rental exists with this ID."
      });
    }

    // Get reviews
    const reviews = await db("ratings")
      .where("rentalId", rentalId)
      .select(
        "rating",
        "userEmail as user",
        "comment",
        "dateTime"
      );

    // Calculate average + count
    const stats = await db("ratings")
      .where("rentalId", rentalId)
      .avg("rating as averageRating")
      .count("* as numRatings")
      .first();

    rental.averageRating = stats.averageRating
      ? Number(parseFloat(stats.averageRating).toFixed(2))
      : 0;

    rental.numRatings = Number(stats.numRatings);

    rental.reviews = reviews;

    res.json(rental);

  } catch (err) {

    res.status(500).json({
      error: true,
      message: err.message
    });

  }
});

module.exports = router;