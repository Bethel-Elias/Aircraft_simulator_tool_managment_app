const express = require('express');
const router = express.Router();

const installRouter = require('./installRoute');
const authRouter = require('./authRoute');
const userRouter = require('./userRoutes');
const notificationRouter = require("./notificationRoutes");
const passwordResetRoutes = require("./passwordResetRoutes");
const categoryRouter = require("./categoryRoute");
const toolRouter = require("./ toolRoutes");
const simulatorRouter = require("./simulatorRoutes");
const maintenanceRouter = require("./maintenanceRoutes");
const workOrderRouter = require("./workOrderRoutes");
const dashboardRouter = require("./dashboardRoutes");
const transactionRouter = require("./transactionRoutes");
const calibrationRouter = require("./calibrationRoutes");

router.use(installRouter);
router.use('/auth', authRouter);
router.use('/users', userRouter);
router.use("/notifications", notificationRouter);
router.use("/auth", passwordResetRoutes);
router.use("/categories", categoryRouter);
router.use("/tools", toolRouter);
router.use("/simulators", simulatorRouter);
router.use("/maintenance", maintenanceRouter);
router.use("/work-orders", workOrderRouter);
router.use("/dashboard", dashboardRouter);
router.use("/transactions", transactionRouter);
router.use("/calibration", calibrationRouter);





module.exports = router;