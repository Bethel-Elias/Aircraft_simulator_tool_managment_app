import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Wrench,
  CheckCircle2,
  Package,
  AlertTriangle,
  Cog,
  MapPin,
  Monitor,
  RefreshCw,
  CalendarDays,
  Clock,
  XCircle,
} from "lucide-react";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import simulatorService from "../../services/simulatorService";
import dashboardService from "../../services/dashboardService";
import calibrationService from "../../services/calibrationService";

import styles from "./Dashboard.module.css";


const getStatistics = (data) => [
  {
    label: "Total Tools",
    value: data.totalTools,
    icon: Wrench,
    color: "green",
  },
  {
    label: "Available",
    value: data.available,
    icon: CheckCircle2,
    color: "emerald",
  },
  {
    label: "Issued",
    value: data.issued,
    icon: Package,
    color: "blue",
  },
  {
    label: "Overdue",
    value: data.overdue,
    icon: AlertTriangle,
    color: "red",
  },
  {
    label: "Under Maintenance",
    value: data.maintenance,
    icon: Cog,
    color: "orange",
  },
  {
    label: "Missing",
    value: data.missing,
    icon: MapPin,
    color: "danger",
  },
];

// const toolStatus = [
//   { name: "Available", value: 986, color: "#079b4b" },
//   { name: "Issued", value: 231, color: "#1473e6" },
//   { name: "Overdue", value: 7, color: "#ed2929" },
//   { name: "Maintenance", value: 18, color: "#f59e0b" },
//   { name: "Missing", value: 3, color: "#dc2626" },
// ];


function StatCard({ item }) {
  const Icon = item.icon;

  return (
    <article className={styles.statCard}>
      <div className={`${styles.statIcon} ${styles[item.color]}`}>
        <Icon size={25} strokeWidth={2.5} />
      </div>

      <div className={styles.statInfo}>
        <span>{item.label}</span>
        <strong
          className={
            item.color === "red" || item.color === "danger"
              ? styles.dangerValue
              : ""
          }
        >
          {item.value}
        </strong>
      </div>
    </article>
  );
}

function FleetStatus({ simulators, loading, onRefresh }) {
  return (
    <section className={`${styles.panel} ${styles.fleetPanel}`}>
      <div className={styles.panelHeading}>
        <h2>Simulator Fleet Status</h2>

        <button
          className={styles.viewAll}
          onClick={onRefresh}
          title="Refresh simulators"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {loading ? (
        <div className={styles.loadingState}>Loading simulator fleet...</div>
      ) : simulators.length === 0 ? (
        <div className={styles.loadingState}>No simulators found.</div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Simulator Code</th>
                <th>Aircraft Type</th>
                <th>Location</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {simulators.slice(0, 6).map((simulator) => (
                <tr key={simulator.id}>
                  <td>{simulator.simulator_code}</td>

                  <td>
                    {simulator.aircraft_type ||
                      simulator.simulator_type ||
                      simulator.name}
                  </td>

                  <td>{simulator.location || "Not assigned"}</td>

                  <td>
                    <span
                      className={
                        simulator.status === "OPERATIONAL"
                          ? styles.operational
                          : simulator.status === "MAINTENANCE"
                          ? styles.maintenance
                          : styles.outOfService
                      }
                    >
                      <span className={styles.statusDot} />

                      {simulator.status?.replaceAll("_", " ")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
function SimulatorOverview({ simulators, loading, onRefresh}) {
  const total = simulators.length;

  const operational = simulators.filter(
    (item) => item.status === "OPERATIONAL"
  ).length;

  const maintenance = simulators.filter(
    (item) => item.status === "MAINTENANCE"
  ).length;

  const AOG = simulators.filter(
    (item) => item.status === "AOG"
  ).length;

  const items = [
    {
      label: "Total Simulators",
      value: total,
      icon: Monitor,
      color: "simulatorGreen",
    },
    {
      label: "Operational",
      value: operational,
      icon: CheckCircle2,
      color: "simulatorBlue",
    },
    {
      label: "Under Maintenance",
      value: maintenance,
      icon: Cog,
      color: "simulatorOrange",
    },
    {
      label: "AOG",
      value: AOG,
      icon: AlertTriangle,
      color: "simulatorRed",
    },
  ];

  return (
    <section className={styles.simulatorOverview}>
      {/* <div className={styles.simulatorOverviewHeading}>
        <div>
          <h2>Simulator Overview</h2>
          <p>Current flight simulator fleet performance</p>
        </div>
      </div> */}
      {/* <div className={styles.simulatorOverviewHeading}>
        <div>
          <h2>Simulator Overview</h2>
          <p>Current flight simulator fleet performance</p>
        </div>

        <button
          type="button"
          className={`${styles.refreshButton} ${
            loading ? styles.spinning : ""
          }`}
          onClick={onRefresh}
          disabled={loading}
          title="Refresh simulator overview"
          aria-label="Refresh simulator overview"
        >
          <RefreshCw size={17} />
        </button>
      </div> */}
      <div className={styles.overviewHeader}>
        <div className={styles.overviewHeaderText}>
          <h2>Simulator Overview</h2>
          <p>Current flight simulator fleet performance</p>
        </div>

        <button
          type="button"
          className={`${styles.refreshButton} ${
            loading ? styles.spinning : ""
          }`}
          onClick={onRefresh}
          disabled={loading}
          title="Refresh simulator overview"
        >
          <RefreshCw size={17} />
        </button>
      </div>
      <div className={styles.simulatorStatsGrid}>
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <article className={styles.simulatorStatCard} key={item.label}>
              <div
                className={`${styles.simulatorStatIcon} ${styles[item.color]}`}
              >
                <Icon size={23} />
              </div>

              <div>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

const ToolStatus = ({ toolStatus = [], totalTools = 0, loading = false, onRefresh}) => {
  // Convert database status values into readable dashboard labels.
  const statusLabels = {
    AVAILABLE: "Available",
    ISSUED: "Issued",
    MAINTENANCE: "Under Maintenance",
    CALIBRATION: "Under Calibration",
    MISSING: "Missing",
    SCRAPPED: "Scrapped",
  };

  // Include every possible tool status, even when its count is zero.
  const allStatuses = [
    "AVAILABLE",
    "ISSUED",
    "MAINTENANCE",
    "CALIBRATION",
    "MISSING",
    "SCRAPPED",
  ];

  const statusColors = {
    AVAILABLE: "#22c55e",
    ISSUED: "#3b82f6",
    MAINTENANCE: "#f59e0b",
    CALIBRATION: "#8b5cf6",
    MISSING: "#ef4444",
    SCRAPPED: "#64748b",
  };

  // Convert API results into chart data.
  const chartData = allStatuses
    .map((status) => {
      const matchingStatus = toolStatus.find((item) => item.name === status);

      return {
        name: statusLabels[status],
        value: Number(matchingStatus?.value || 0),
        color: statusColors[status],
      };
    })
    .filter((item) => item.value > 0);

  const hasTools = Number(totalTools) > 0;

  return (
    <div className={styles.chartPanel}>
      {/* <div className={styles.panelHeader}>
        <div>
          <h3>Tool Status Overview</h3>
          <p>Current distribution of tools by status</p>
        </div>

        <button
          type="button"
          className={`${styles.refreshButton} ${
            loading ? styles.spinning : ""
          }`}
          onClick={onRefresh}
          disabled={loading}
          title="Refresh tool status"
          aria-label="Refresh tool status"
        >
          <RefreshCw size={17} />
        </button>
      </div> */}
      <div className={styles.panelHeader}>
        <div className={styles.panelHeaderContent}>
          <h3>Tool Status Overview</h3>
          <p>Current distribution of tools by status</p>
        </div>

        <button
          type="button"
          className={`${styles.refreshButton} ${
            loading ? styles.spinning : ""
          }`}
          onClick={onRefresh}
          disabled={loading}
          title="Refresh tool status"
          aria-label="Refresh tool status"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      {!hasTools ? (
        <div className={styles.emptyState}>
          <Package size={35} />
          <p>No tools available yet.</p>
        </div>
      ) : (
        <div className={styles.chartContent}>
          <div className={styles.pieChartWrapper}>
            <ResponsiveContainer width="100%" height={230}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                  nameKey="name"
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value, name) => [`${value} tools`, name]}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className={styles.chartCenter}>
              <strong>{totalTools.toLocaleString()}</strong>
              <span>Total Tools</span>
            </div>
          </div>

          <div className={styles.chartLegend}>
            {chartData.map((item) => {
              const percentage =
                totalTools > 0
                  ? ((item.value / totalTools) * 100).toFixed(1)
                  : 0;

              return (
                <div className={styles.legendItem} key={item.name}>
                  <div className={styles.legendLabel}>
                    <span
                      className={styles.legendDot}
                      style={{ backgroundColor: item.color }}
                    />

                    <span>{item.name}</span>
                  </div>

                  <div className={styles.legendValue}>
                    <strong>{item.value}</strong>
                    <span>{percentage}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

function RecentTransactions({ transactions = [], loading = false, onViewAll }) {
  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleString();
  };

  const getTransactionType = (transaction) => {
    if (transaction.transaction_type === "ISSUE" && transaction.return_date) {
      return "Tool Returned";
    }

    const labels = {
      ISSUE: "Tool Issued",
      TRANSFER: "Tool Transferred",
      MISSING: "Tool Missing",
      DAMAGED: "Tool Damaged",
    };

    return (
      labels[transaction.transaction_type] ||
      transaction.transaction_type ||
      "—"
    );
  };

  const getTypeClass = (transaction) => {
    if (transaction.transaction_type === "ISSUE" && transaction.return_date) {
      return styles.returnedType;
    }

    switch (transaction.transaction_type) {
      case "ISSUE":
        return styles.transactionType;
      case "TRANSFER":
        return styles.transferType;
      case "MISSING":
        return styles.missingType;
      case "DAMAGED":
        return styles.damagedType;
      default:
        return "";
    }
  };

  return (
    <section className={`${styles.panel} ${styles.transactionsPanel}`}>
      <div className={styles.panelHeading}>
        <h2>Recent Transactions</h2>

        <button type="button" className={styles.viewAll} onClick={onViewAll}>
          View all
        </button>
      </div>

      <div className={styles.tableWrapper}>
        <table className={`${styles.table} ${styles.transactionTable}`}>
          <thead>
            <tr>
              <th>Issue Date</th>
              <th>Return Date</th>
              <th>Type</th>
              <th>Tool ID</th>
              <th>Technician</th>
              <th>Simulator</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className={styles.emptyState}>
                  Loading recent transactions...
                </td>
              </tr>
            ) : transactions.length === 0 ? (
              <tr>
                <td colSpan="6" className={styles.emptyState}>
                  No recent transactions found.
                </td>
              </tr>
            ) : (
              transactions.slice(0, 5).map((transaction) => (
                <tr key={transaction.id}>
                  <td>
                    {formatDate(
                      transaction.issue_date || transaction.created_at
                    )}
                  </td>

                  <td>{formatDate(transaction.return_date)}</td>

                  <td>
                    <span className={getTypeClass(transaction)}>
                      {getTransactionType(transaction)}
                    </span>
                  </td>

                  <td>{transaction.tool_code || "—"}</td>

                  <td>{transaction.technician_name || "—"}</td>

                  <td>{transaction.simulator_code || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function CalibrationOverview({
  summary,
  loading,
  error,
  onRefresh,
  onViewAll,
}) {
  const items = [
    {
      label: "Total Calibrations",
      value: summary.total,
      icon: CalendarDays,
      color: "calibrationGreen",
    },
    {
      label: "Valid",
      value: summary.valid,
      icon: CheckCircle2,
      color: "calibrationValid",
    },
    {
      label: "Due Soon",
      value: summary.due_soon,
      icon: Clock,
      color: "calibrationOrange",
    },
    {
      label: "Overdue",
      value: summary.overdue,
      icon: AlertTriangle,
      color: "calibrationRed",
    },
    {
      label: "Failed",
      value: summary.failed,
      icon: XCircle,
      color: "calibrationFailed",
    },
  ];

  return (
    <section className={styles.calibrationOverview}>
      <div className={styles.calibrationHeading}>
        <div>
          <h2>Calibration Overview</h2>
          <p>Current calibration status of workshop tools</p>
        </div>

        <div className={styles.calibrationActions}>
          <button
            type="button"
            onClick={onRefresh}
            title="Refresh calibration"
            className={styles.calibrationRefresh}
          >
            <RefreshCw size={17} />
          </button>

          <button
            type="button"
            onClick={onViewAll}
            className={styles.calibrationViewAll}
          >
            View All
          </button>
        </div>
      </div>

      {error && <div className={styles.calibrationError}>{error}</div>}

      <div className={styles.calibrationStatsGrid}>
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <article className={styles.calibrationStatCard} key={item.label}>
              <div
                className={`${styles.calibrationStatIcon} ${
                  styles[item.color]
                }`}
              >
                <Icon size={23} />
              </div>

              <div className={styles.calibrationStatInfo}>
                <span>{item.label}</span>

                <strong>{loading ? "..." : item.value}</strong>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default function Dashboard() {
  const [simulators, setSimulators] = useState([]);
  const [simulatorLoading, setSimulatorLoading] = useState(true);
  const [simulatorError, setSimulatorError] = useState("");

  const [dashboardData, setDashboardData] = useState({
    statistics: {
      totalTools: 0,
      available: 0,
      issued: 0,
      overdue: 0,
      maintenance: 0,
      missing: 0,
    },
    toolStatus: [],
    recentTransactions: [],
  });

  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");

  const [calibrationSummary, setCalibrationSummary] = useState({
    total: 0,
    valid: 0,
    due_soon: 0,
    overdue: 0,
    failed: 0,
  });

  const [calibrationLoading, setCalibrationLoading] = useState(true);
  const [calibrationError, setCalibrationError] = useState("");
  const navigate = useNavigate();

  const fetchDashboard = useCallback(async () => {
    try {
      setDashboardLoading(true);
      setDashboardError("");

      const response = await dashboardService.getOverview();

      // Supports either an API response envelope or a direct data object.
      const data = response?.data ?? response;

      setDashboardData({
        statistics: {
          totalTools: Number(data?.statistics?.totalTools || 0),
          available: Number(data?.statistics?.available || 0),
          issued: Number(data?.statistics?.issued || 0),
          overdue: Number(data?.statistics?.overdue || 0),
          maintenance: Number(data?.statistics?.maintenance || 0),
          missing: Number(data?.statistics?.missing || 0),
        },
        toolStatus: Array.isArray(data?.toolStatus) ? data.toolStatus : [],
        recentTransactions: Array.isArray(data?.recentTransactions)
          ? data.recentTransactions
          : [],
      });
    } catch (error) {
      console.error("Dashboard error:", error);

      setDashboardError(
        error.response?.data?.message || "Unable to load dashboard information."
      );
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const fetchCalibrationSummary = useCallback(async () => {
    try {
      setCalibrationLoading(true);
      setCalibrationError("");

      const response = await calibrationService.getSummary();

      // The service returns response.data from Axios.
      // The API response contains { success, data }.
      const summary = response?.data || {};

      setCalibrationSummary({
        total: Number(summary.total || 0),
        valid: Number(summary.valid || 0),
        due_soon: Number(summary.due_soon || 0),
        overdue: Number(summary.overdue || 0),
        failed: Number(summary.failed || 0),
      });
    } catch (error) {
      console.error("Calibration dashboard error:", error);

      setCalibrationError(
        error.response?.data?.message ||
          "Unable to load calibration information."
      );
    } finally {
      setCalibrationLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCalibrationSummary();
  }, [fetchCalibrationSummary]);

const fetchSimulators = useCallback(async () => {
  try {
    setSimulatorLoading(true);
    setSimulatorError("");

    const response = await simulatorService.getAll();

    if (!Array.isArray(response?.data)) {
      throw new Error("Invalid simulator response from server.");
    }

    setSimulators(response.data);
  } catch (error) {
    console.error("Simulator dashboard error:", error);

    setSimulatorError(
      error.response?.data?.message ||
        error.message ||
        "Unable to load simulator information."
    );
  } finally {
    setSimulatorLoading(false);
  }
}, []);
  useEffect(() => {
    fetchSimulators();
  }, [fetchSimulators]);

  return (
    <div className={styles.dashboard}>
      <div className={styles.content}>
        {/* Dashboard Header */}
        <div className={styles.pageHeading}>
          <div>
            <h1>Simulator Workshop Tool Management System</h1>
            <p>Workshop Overview</p>
          </div>
        </div>
        {/* Existing Tool Statistics */}
        <section className={styles.statsSection}>
          <div className={styles.statusOverviewHeading}>
            <h2>Tool Statistics</h2>

            <button
              type="button"
              className={`${styles.refreshButton} ${
                dashboardLoading ? styles.spinning : ""
              }`}
              onClick={fetchDashboard}
              disabled={dashboardLoading}
              title="Refresh tool statistics"
              aria-label="Refresh tool statistics"
            >
              <RefreshCw size={17} />
            </button>
          </div>

          <div className={styles.statsGrid}>
            {getStatistics(dashboardData.statistics).map((item) => (
              <StatCard
                key={item.label}
                item={{
                  ...item,
                  value: dashboardLoading ? "..." : item.value,
                }}
              />
            ))}
          </div>
        </section>

        {/* New Simulator Statistics */}
        <SimulatorOverview 
          simulators={simulators}
          loading={simulatorLoading}
          onRefresh={fetchSimulators}
        />

        {/* Calibration Overview */}
        <CalibrationOverview
          summary={calibrationSummary}
          loading={calibrationLoading}
          error={calibrationError}
          onRefresh={fetchCalibrationSummary}
          onViewAll={() => navigate("/calibration")}
        />
        {/* Dashboard Main Grid */}
        <div className={styles.dashboardGrid}>
          <FleetStatus
            simulators={simulators}
            loading={simulatorLoading}
            onRefresh={fetchSimulators}
          />

          <div className={styles.rightColumn}>
            {/* <ToolStatus />
            <RecentTransactions /> */}
            <ToolStatus
              toolStatus={dashboardData.toolStatus}
              totalTools={dashboardData.statistics.totalTools}
              loading={dashboardLoading}
              onRefresh={fetchDashboard}
            />

            <RecentTransactions
              transactions={dashboardData.recentTransactions}
              loading={dashboardLoading}
              onViewAll={() => navigate("/transactions")}
            />
          </div>
        </div>

        {/* {simulatorError && (
          <div className={styles.simulatorError}>{simulatorError}</div>
        )} */}
        {dashboardError && (
          <div className={styles.simulatorError}>{dashboardError}</div>
        )}

        {/* Footer */}
        <footer className={styles.footer}>
          Ethiopian Airlines · Simulator Workshop Tool Management
        </footer>
      </div>
    </div>
  );
}

