const dashboardModel = require("../Models/dashboardModel");

const getOverview = async (req, res) => {
  try {
    const data = await dashboardModel.getOverview();

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Dashboard error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load dashboard information.",
    });
  }
};

module.exports = {
  getOverview,
};
