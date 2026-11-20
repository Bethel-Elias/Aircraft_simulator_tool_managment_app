import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  RefreshCw,
  Wrench,
  CalendarDays,
  MapPin,
  ClipboardList,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import toolService from "../../services/toolService";

import styles from "./ViewTool.module.css";

function ViewTool() {

    const { user } = useAuth();

    const canEditTools = [
      "ADMIN",
      "MANAGER",
      "SUPERVISOR",
      "TOOL_CONTROLLER",
    ].includes(user?.role);

  const { id } = useParams();
  const navigate = useNavigate();

  const [tool, setTool] = useState(null);
  const [history, setHistory] = useState([]);
  const [calibrations, setCalibrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadToolDetails = async () => {
      try {
        setLoading(true);
        setError("");

        const [toolResponse, historyResponse, calibrationResponse] =
          await Promise.all([
            toolService.getTool(id),
            toolService.getHistory(id),
            toolService.getCalibration(id),
          ]);

        setTool(toolResponse?.data || null);
        setHistory(historyResponse?.data || []);
        setCalibrations(calibrationResponse?.data || []);

        if (!toolResponse?.data) {
          setError("Tool information could not be found.");
        }
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load tool details.");
      } finally {
        setLoading(false);
      }
    };

    loadToolDetails();
  }, [id]);

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString();
  };

  const formatStatus = (status) => {
    if (!status) return "—";

    return status.replaceAll("_", " ");
  };

  if (loading) {
    return <div className={styles.page}>Loading tool details...</div>;
  }

  if (error || !tool) {
    return (
      <div className={styles.page}>
        <p className={styles.error}>{error || "Tool not found."}</p>

        <button onClick={() => navigate("/tools")}>
          <ArrowLeft size={18} />
          Back to Tools
        </button>
      </div>
    );
  }

  const activeAssignment = history.find(
    (item) => item.transaction_type === "ISSUE" && !item.return_date
  );

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <button
            className={styles.backButton}
            onClick={() => navigate("/tools")}
          >
            <ArrowLeft size={18} />
            Back to Tools
          </button>

          <h2>Tool Details</h2>
          <p>View complete information about this tool.</p>
        </div>
    { canEditTools && (
        <button
          className={styles.editButton}
          onClick={() => navigate(`/tools/${id}/edit`)}
        >
          <Pencil size={17} />
          Edit Tool
        </button>
    )}
      </div>

      <section className={styles.detailsCard}>
        <div className={styles.toolHeading}>
          <div className={styles.toolIcon}>
            <Wrench size={28} />
          </div>

          <div>
            <h3>{tool.tool_name}</h3>
            <p>{tool.tool_id}</p>
          </div>

          <span className={styles.status}>{formatStatus(tool.status)}</span>
        </div>

        <div className={styles.detailsGrid}>
          <div className={styles.detailItem}>
            <span>Part Number</span>
            <strong>{tool.part_number || "—"}</strong>
          </div>

          <div className={styles.detailItem}>
            <span>Serial Number</span>
            <strong>{tool.serial_number || "—"}</strong>
          </div>

          <div className={styles.detailItem}>
            <span>Category</span>
            <strong>{tool.category_name || "Uncategorized"}</strong>
          </div>

          <div className={styles.detailItem}>
            <span>Manufacturer</span>
            <strong>{tool.manufacturer || "—"}</strong>
          </div>

          <div className={styles.detailItem}>
            <span>Condition</span>
            <strong>{formatStatus(tool.condition_status)}</strong>
          </div>

          <div className={styles.detailItem}>
            <span>
              <MapPin size={15} /> Location
            </span>
            <strong>{tool.location || "—"}</strong>
          </div>

          <div className={styles.detailItem}>
            <span>
              <CalendarDays size={15} /> Purchase Date
            </span>
            <strong>{formatDate(tool.purchase_date)}</strong>
          </div>

          <div className={styles.detailItem}>
            <span>QR Code</span>
            <strong>{tool.qr_code || "Not generated"}</strong>
          </div>
        </div>

        <div className={styles.notesSection}>
          <h4>Notes</h4>
          <p>{tool.notes || "No additional notes available."}</p>
        </div>
      </section>

      <section className={styles.detailsCard}>
        <h3>
          <Wrench size={19} />
          Current Assignment
        </h3>

        {activeAssignment ? (
          <div className={styles.assignmentInfo}>
            <p>
              <strong>Simulator:</strong>{" "}
              {activeAssignment.simulator_code || "—"}
            </p>

            <p>
              <strong>Issued Date:</strong>{" "}
              {formatDate(activeAssignment.issue_date)}
            </p>

            <p>
              <strong>Expected Return:</strong>{" "}
              {formatDate(activeAssignment.expected_return)}
            </p>

            <p>
              <strong>Technician:</strong>{" "}
              {activeAssignment.technician_name || "—"}
            </p>
          </div>
        ) : (
          <p className={styles.emptyMessage}>
            This tool has no active assignment.
          </p>
        )}
      </section>

      <section className={styles.detailsCard}>
        <h3>
          <CalendarDays size={19} />
          Calibration History
        </h3>

        {calibrations.length > 0 ? (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Calibration Date</th>
                  <th>Next Due Date</th>
                  <th>Result</th>
                </tr>
              </thead>

              <tbody>
                {calibrations.map((item) => (
                  <tr key={item.id}>
                    <td>{formatDate(item.calibration_date)}</td>
                    <td>{formatDate(item.next_calibration_date)}</td>
                    <td>{formatStatus(item.result)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.emptyMessage}>
            No calibration records available.
          </p>
        )}
      </section>

      <section className={styles.detailsCard}>
        <h3>
          <ClipboardList size={19} />
          Transaction History
        </h3>

        {history.length > 0 ? (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Technician</th>
                  <th>Simulator</th>
                  <th>Issue Date</th>
                  <th>Return Date</th>
                </tr>
              </thead>

              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>{formatStatus(item.transaction_type)}</td>
                    <td>{item.technician_name || "—"}</td>
                    <td>{item.simulator_code || "—"}</td>
                    <td>{formatDate(item.issue_date)}</td>
                    <td>{formatDate(item.return_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.emptyMessage}>
            No transaction history available.
          </p>
        )}
      </section>

      <button
        className={styles.refreshButton}
        onClick={() => window.location.reload()}
      >
        <RefreshCw size={16} />
        Refresh Details
      </button>
    </div>
  );
}

export default ViewTool;
