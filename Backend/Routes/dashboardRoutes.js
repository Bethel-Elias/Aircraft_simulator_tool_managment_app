const express = require("express");
const router = express.Router();

const dashboardController = require("../Controllers/dashboardController");

router.get("/", dashboardController.getOverview);

module.exports = router;
