import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Monitor,
  MapPin,
  Wrench,
  RefreshCw,
  History,
  CheckCircle2,
  Clock,
} from "lucide-react";

import simulatorService from "../../services/simulatorService";
import styles from "./SimulatorDetails.module.css";

// Handle API responses with either { data: [...] } or { data: { data: [...] } }
const getRows = (response) => {
  const value = response?.data?.data ?? response?.data;
  return Array.isArray(value) ? value : [];
};

const getRecord = (response) => {
  return response?.data?.data ?? response?.data ?? null;
};

const formatDate = (value) => {
  if (!value) return "Not recorded";

  return new Date(value).toLocaleString();
};

const formatStatus = (value) => {
  return String(value || "UNKNOWN")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const SimulatorDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [simulator, setSimulator] = useState(null);
  const [workOrders, setWorkOrders] = useState([]);
  const [statusHistory, setStatusHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ========================================
  // FETCH SIMULATOR DETAILS
  // ========================================

  const fetchDetails = useCallback(
    async (showLoader = true) => {
      try {
        if (showLoader) {
          setLoading(true);
        } else {
          setRefreshing(true);
        }

        setError("");

        const [simulatorResponse, workOrderResponse, historyResponse] =
          await Promise.all([
            simulatorService.getById(id),
            simulatorService.getWorkOrders(id),
            simulatorService.getStatusHistory(id),
          ]);

        setSimulator(getRecord(simulatorResponse));
        setWorkOrders(getRows(workOrderResponse));
        setStatusHistory(getRows(historyResponse));
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load simulator details."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <div className={styles.loading}>
        <RefreshCw size={25} />
        Loading simulator details...
      </div>
    );
  }

  // ========================================
  // ERROR
  // ========================================

  if (error || !simulator) {
    return (
      <div className={styles.error}>
        <h3>Simulator unavailable</h3>
        <p>{error || "Simulator not found."}</p>

        <button onClick={() => navigate("/simulators")}>
          Back to Simulators
        </button>

        <button onClick={() => fetchDetails()}>Try Again</button>
      </div>
    );
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className={styles.page}>
      {/* PAGE HEADER */}

      <div className={styles.headerActions}>
        <button
          className={styles.backButton}
          onClick={() => navigate("/simulators")}
        >
          <ArrowLeft size={18} />
          Back to Simulators
        </button>

        <button
          className={styles.refreshButton}
          onClick={() => fetchDetails(false)}
          disabled={refreshing}
        >
          <RefreshCw size={16} className={refreshing ? styles.spinning : ""} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* SIMULATOR HEADER */}

      <div className={styles.header}>
        <div>
          <span>SIMULATOR DETAILS</span>

          <h1>{simulator.name || simulator.simulator_type}</h1>

          <p>{simulator.simulator_code}</p>
        </div>

        <div
          className={`${styles.status} ${styles[`status${simulator.status}`]}`}
        >
          {formatStatus(simulator.status)}
        </div>
      </div>

      {/* SIMULATOR IMAGE AREA */}

      <div className={styles.imageArea}>
        <Monitor size={70} />
        <h2>Flight Simulator</h2>
      </div>

      {/* SIMULATOR INFORMATION */}

      <section className={styles.detailsCard}>
        <h2>Simulator Information</h2>

        <div className={styles.detailsGrid}>
          <div>
            <span>Simulator Code</span>
            <strong>{simulator.simulator_code}</strong>
          </div>

          <div>
            <span>Simulator Type</span>
            <strong>
              {simulator.aircraft_type || simulator.name || "Not recorded"}
            </strong>
          </div>

          <div>
            <span>Manufacturer</span>
            <strong>{simulator.manufacturer || "Not recorded"}</strong>
          </div>

          <div>
            <span>Location</span>
            <strong>
              <MapPin size={15} />
              {simulator.location || "Not assigned"}
            </strong>
          </div>

          <div>
            <span>Last Maintenance</span>
            <strong>
              {simulator.last_maintenance_at
                ? new Date(simulator.last_maintenance_at).toLocaleDateString()
                : "Not recorded"}
            </strong>
          </div>

          <div>
            <span>Created</span>
            <strong>
              {simulator.created_at
                ? new Date(simulator.created_at).toLocaleDateString()
                : "Not recorded"}
            </strong>
          </div>
        </div>

        <div className={styles.description}>
          <span>Description</span>
          <p>{simulator.description || "No description available."}</p>
        </div>
      </section>

      {/* WORK ORDERS */}

      <section className={styles.workOrders}>
        <div className={styles.sectionHeader}>
          <div>
            <Wrench size={20} />
            <h2>Simulator Work Orders</h2>
          </div>

          <span>{workOrders.length} Work Orders</span>
        </div>

        {workOrders.length === 0 ? (
          <div className={styles.noOrders}>
            No work orders associated with this simulator.
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table>
              <thead>
                <tr>
                  <th>Work Order</th>
                  <th>System</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Completed</th>
                </tr>
              </thead>

              <tbody>
                {workOrders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.work_order_number}</td>
                    <td>{order.system_name || "—"}</td>
                    <td>{formatStatus(order.priority)}</td>
                    <td>{formatStatus(order.status)}</td>
                    <td>
                      {order.completed_at
                        ? new Date(order.completed_at).toLocaleDateString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SIMULATOR STATUS HISTORY */}

      <section className={styles.historySection}>
        <div className={styles.sectionHeader}>
          <div>
            <History size={20} />
            <h2>Simulator Status History</h2>
          </div>

          <span>{statusHistory.length} Records</span>
        </div>

        {statusHistory.length === 0 ? (
          <div className={styles.noOrders}>
            <Clock size={20} />
            No simulator status changes recorded yet.
          </div>
        ) : (
          <div className={styles.historyList}>
            {statusHistory.map((record) => (
              <div className={styles.historyItem} key={record.id}>
                <div className={styles.historyIcon}>
                  <CheckCircle2 size={19} />
                </div>

                <div className={styles.historyContent}>
                  <div className={styles.historyStatus}>
                    <span>{formatStatus(record.previous_status)}</span>

                    <span className={styles.historyArrow}>→</span>

                    <strong>{formatStatus(record.new_status)}</strong>
                  </div>

                  <p>
                    Changed by:{" "}
                    <strong>{record.changed_by_name || "Unknown user"}</strong>
                    {record.employee_id && <> ({record.employee_id})</>}
                  </p>

                  <p>{record.reason || "No reason provided."}</p>

                  <small>{formatDate(record.changed_at)}</small>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default SimulatorDetails;
