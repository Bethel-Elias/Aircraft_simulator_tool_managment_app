import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Monitor, MapPin, Wrench, RefreshCw } from "lucide-react";

import simulatorService from "../../services/simulatorService";
import styles from "./SimulatorDetails.module.css";

const SimulatorDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [simulator, setSimulator] = useState(null);
  const [workOrders, setWorkOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [simulatorResponse, workOrderResponse] = await Promise.all([
        simulatorService.getById(id),
        simulatorService.getWorkOrders(id),
      ]);

      setSimulator(simulatorResponse.data);
      setWorkOrders(workOrderResponse.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load simulator details."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  if (loading) {
    return (
      <div className={styles.loading}>
        <RefreshCw size={25} />
        Loading simulator details...
      </div>
    );
  }

  if (error || !simulator) {
    return (
      <div className={styles.error}>
        <h3>Simulator unavailable</h3>
        <p>{error || "Simulator not found."}</p>
        <button onClick={() => navigate("/simulators")}>
          Back to Simulators
        </button>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <button
        className={styles.backButton}
        onClick={() => navigate("/simulators")}
      >
        <ArrowLeft size={18} />
        Back to Simulators
      </button>

      <div className={styles.header}>
        <div>
          <span>SIMULATOR DETAILS</span>

          <h1>{simulator.name || simulator.simulator_type}</h1>

          <p>{simulator.simulator_code}</p>
        </div>

        <div className={styles.status}>
          {simulator.status?.replaceAll("_", " ")}
        </div>
      </div>

      <div className={styles.imageArea}>
        <Monitor size={70} />
        <h2>Flight Simulator</h2>
      </div>

      <section className={styles.detailsCard}>
        <h2>Simulator Information</h2>

        <div className={styles.detailsGrid}>
          <div>
            <span>Simulator Code</span>
            <strong>{simulator.simulator_code}</strong>
          </div>

          <div>
            <span>Simulator Type</span>
            <strong>{simulator.aircraft_type || simulator.name}</strong>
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
                </tr>
              </thead>

              <tbody>
                {workOrders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.work_order_number}</td>
                    <td>{order.system_name}</td>
                    <td>{order.priority}</td>
                    <td>{order.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default SimulatorDetails;
