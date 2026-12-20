import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Plane,
  MapPin,
  Pencil,
  Trash2,
  Eye,
  X,
  RefreshCw,
  Monitor,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import simulatorService from "../../services/simulatorService";

import styles from "./Simulators.module.css";

import B787 from "../../assets/images/B787.jpg";
import B737NG from "../../assets/images/B737NG.jpg";
import A350 from "../../assets/images/A350.jpg";
import B737maxnew from "../../assets/images/B737max-new.jpg";
import B737maxold from "../../assets/images/B737max-old.jpg";
import Q400_CAE from "../../assets/images/Q400-CAE.jpg";
import Q400_FSI from "../../assets/images/FSI-Q2.jpg";
import B777 from "../../assets/images/B777.jpg";
import mpsNG from "../../assets/images/mps-NG.jpg";
import mpsMAX from "../../assets/images/mps-max.jpg";

const simulatorImages = { B787, B737NG, A350, B737maxnew, B737maxold, Q400_CAE, Q400_FSI, B777, mpsNG, mpsMAX };


const getSimulatorImage = (simulator) => {
  const searchText = [
    simulator.simulator_code,
    simulator.simulator_type,
    simulator.aircraft_type,
    simulator.name,
  ]
    .filter(Boolean)
    .join(" ")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

  // Q400
  if (searchText.includes("Q400CAE")) {
    return simulatorImages.Q400_CAE;
  }

  if (searchText.includes("Q400FSI") || searchText.includes("FSIQ2")) {
    return simulatorImages.Q400_FSI;
  }

  // Boeing 737 MAX
  if (searchText.includes("B737MAXNEW")) {
    return simulatorImages.B737maxnew;
  }

  if (searchText.includes("B737MAXOLD") || searchText.includes("B737MAX")) {
    return simulatorImages.B737maxold;
  }

  // Other aircraft
  if (searchText.includes("B737NG")) {
    return simulatorImages.B737NG;
  }

  if (searchText.includes("B787")) {
    return simulatorImages.B787;
  }

  if (searchText.includes("A350")) {
    return simulatorImages.A350;
  }

  if (searchText.includes("B777")) {
    return simulatorImages.B777;
  }

  if (searchText.includes("MPSNG")) {
    return simulatorImages.mpsNG;
  }

  if (searchText.includes("MPSMAX")) {
    return simulatorImages.mpsMAX;
  }

  return null;
};

const initialForm = {
  simulator_code: "",
  simulator_type: "",
  manufacturer: "",
  location: "",
  status: "OPERATIONAL",
  description: "",
};

const allowedRoles = ["ADMIN", "MANAGER", "SUPERVISOR"];

const statusOptions = ["OPERATIONAL", "MAINTENANCE", "AOG"];

const Simulators = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const canManage = allowedRoles.includes(user?.role);

  const [simulators, setSimulators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  const [showModal, setShowModal] = useState(false);
  const [editingSimulator, setEditingSimulator] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [notice, setNotice] = useState("");

  const fetchSimulators = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await simulatorService.getAll();

      setSimulators(response.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load simulators.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSimulators();
  }, [fetchSimulators]);

  const aircraftGroups = useMemo(() => {
    const groups = {};

    simulators.forEach((simulator) => {
      const aircraft =
        simulator.aircraft_type || simulator.simulator_type || simulator.name;

      if (!aircraft) return;

      groups[aircraft] = (groups[aircraft] || 0) + 1;
    });

    return Object.entries(groups);
  }, [simulators]);

  const filteredSimulators = useMemo(() => {
    return [...simulators]
    .sort((a, b) => Number(a.id) - Number(b.id))
    .filter((simulator) => {
      const searchText = [
        simulator.simulator_code,
        simulator.name,
        simulator.aircraft_type,
        simulator.simulator_type,
        simulator.location,
        simulator.manufacturer,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());

      const matchesStatus =
        filterStatus === "ALL" || simulator.status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [simulators, search, filterStatus]);

  const openAddModal = () => {
    setEditingSimulator(null);
    setFormData(initialForm);
    setShowModal(true);
  };

  const openEditModal = (simulator) => {
    setEditingSimulator(simulator);

    setFormData({
      simulator_code: simulator.simulator_code || "",
      simulator_type:
        simulator.simulator_type ||
        simulator.aircraft_type ||
        simulator.name ||
        "",
      manufacturer: simulator.manufacturer || "",
      location: simulator.location || "",
      status: simulator.status || "OPERATIONAL",
      description: simulator.description || "",
    });

    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingSimulator(null);
    setFormData(initialForm);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.simulator_code.trim() || !formData.simulator_type.trim()) {
      setNotice("Simulator code and type are required.");
      return;
    }

    try {
      setSaving(true);
      setNotice("");

      if (editingSimulator) {
        await simulatorService.update(editingSimulator.id, formData);

        setNotice("Simulator updated successfully.");
      } else {
        await simulatorService.create(formData);

        setNotice("Simulator created successfully.");
      }

      setShowModal(false);
      setEditingSimulator(null);
      setFormData(initialForm);

      await fetchSimulators();
    } catch (err) {
      setNotice(err.response?.data?.message || "Unable to save simulator.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      setDeleting(true);

      await simulatorService.delete(deleteTarget.id);

      setSimulators((prev) =>
        prev.filter((item) => item.id !== deleteTarget.id)
      );

      setDeleteTarget(null);
      setNotice("Simulator deleted successfully.");
    } catch (err) {
      setNotice(err.response?.data?.message || "Unable to delete simulator.");
    } finally {
      setDeleting(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await simulatorService.updateStatus(id, status);

      setSimulators((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );

      setNotice("Simulator status updated successfully.");
    } catch (err) {
      setNotice(
        err.response?.data?.message || "Unable to update simulator status."
      );
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "OPERATIONAL":
        return styles.operational;

      case "MAINTENANCE":
        return styles.maintenance;

      case "OUT_OF_SERVICE":
        return styles.outOfService;

      default:
        return "";
    }
  };

  const getStatusLabel = (status) => {
    return (
      {
        OPERATIONAL: "Operational",
        MAINTENANCE: "In Maintenance",
        OUT_OF_SERVICE: "Out of Service",
      }[status] || status
    );
  };

  return (
    <div className={styles.page}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div>
          <h1>Simulator Management</h1>

          <div className={styles.breadcrumb}>
            <span>Simulators</span>
            <ChevronRight size={16} />
            <span className={styles.current}>List</span>
          </div>
        </div>

        <div className={styles.headerActions}>
          <button
            className={styles.refreshButton}
            onClick={fetchSimulators}
            title="Refresh simulators"
          >
            <RefreshCw size={17} />
          </button>

          {canManage && (
            <button className={styles.addButton} onClick={openAddModal}>
              <Plus size={18} />
              Add Simulator
            </button>
          )}
        </div>
      </div>

      {/* Notification */}
      {notice && (
        <div className={styles.notice}>
          <span>{notice}</span>
          <button onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Search and Filters */}
      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <Search size={18} />

          <input
            type="text"
            placeholder="Search simulator, code or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          {statusOptions.map((status) => (
            <option key={status} value={status}>
              {getStatusLabel(status)}
            </option>
          ))}
        </select>
      </div>

      {/* Simulator List */}
      {loading ? (
        <div className={styles.loading}>
          <RefreshCw className={styles.spin} size={25} />
          <p>Loading simulators...</p>
        </div>
      ) : error ? (
        <div className={styles.emptyState}>
          <AlertCircle size={35} />
          <p>{error}</p>
          <button onClick={fetchSimulators}>Try Again</button>
        </div>
      ) : filteredSimulators.length === 0 ? (
        <div className={styles.emptyState}>
          <Monitor size={40} />
          <h3>No simulators found</h3>
          <p>Try changing your search or filter.</p>
        </div>
      ) : (
        <div className={styles.simulatorGrid}>
          {filteredSimulators.map((simulator) => (
            <div className={styles.simulatorCard} key={simulator.id}>
              {/* Simulator Image Area */}
              <div className={styles.simulatorImage}>
                {getSimulatorImage(simulator) ? (
                  <img
                    src={getSimulatorImage(simulator)}
                    alt={simulator.simulator_type || "Flight Simulator"}
                  />
                ) : (
                  <div className={styles.noImage}>
                    <Monitor size={45} />
                    <span>No Image Available</span>
                  </div>
                )}
              </div>

              <div className={styles.cardBody}>
                <div className={styles.cardTitle}>
                  <h2>
                    {simulator.name ||
                      simulator.simulator_type ||
                      simulator.aircraft_type}
                  </h2>

                  {canManage && (
                    <div className={styles.cardActions}>
                      <button
                        onClick={() => openEditModal(simulator)}
                        title="Edit simulator"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className={styles.deleteAction}
                        onClick={() => setDeleteTarget(simulator)}
                        title="Delete simulator"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>

                <div className={styles.infoGrid}>
                  <div>
                    <span>Simulator ID</span>
                    <strong>{simulator.simulator_code}</strong>
                  </div>

                  <div>
                    <span>Manufacturer</span>
                    <strong>{simulator.manufacturer || "Not recorded"}</strong>
                  </div>

                  <div>
                    <span>Location</span>
                    <strong>
                      <MapPin size={14} />
                      {simulator.location || "Not assigned"}
                    </strong>
                  </div>

                  <div>
                    <span>Last Maintenance</span>
                    <strong>
                      {simulator.last_maintenance_at
                        ? new Date(
                            simulator.last_maintenance_at
                          ).toLocaleDateString()
                        : "Not recorded"}
                    </strong>
                  </div>
                </div>

                <div className={styles.statusRow}>
                  <span>Status</span>

                  {canManage ? (
                    <select
                      className={`${styles.statusSelect} ${getStatusClass(
                        simulator.status
                      )}`}
                      value={simulator.status}
                      onChange={(e) =>
                        handleStatusChange(simulator.id, e.target.value)
                      }
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>
                          {getStatusLabel(status)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span
                      className={`${styles.statusBadge} ${getStatusClass(
                        simulator.status
                      )}`}
                    >
                      {getStatusLabel(simulator.status)}
                    </span>
                  )}
                </div>

                <button
                  className={styles.detailsButton}
                  onClick={() => navigate(`/simulators/${simulator.id}`)}
                >
                  <Eye size={17} />
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className={styles.modalOverlay}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <h2>
                  {editingSimulator ? "Edit Simulator" : "Add New Simulator"}
                </h2>
                <p>Enter simulator information below.</p>
              </div>

              <button onClick={closeModal} disabled={saving}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className={styles.formGrid}>
                <label>
                  Simulator Code *
                  <input
                    name="simulator_code"
                    value={formData.simulator_code}
                    onChange={handleChange}
                    placeholder="SIM-B737MAX-01"
                    required
                  />
                </label>

                <label>
                  Simulator Type *
                  <input
                    name="simulator_type"
                    value={formData.simulator_type}
                    onChange={handleChange}
                    placeholder="B737 MAX Full Flight Simulator"
                    required
                  />
                </label>

                <label>
                  Manufacturer
                  <input
                    name="manufacturer"
                    value={formData.manufacturer}
                    onChange={handleChange}
                    placeholder="CAE"
                  />
                </label>

                <label>
                  Location
                  <input
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="Training Centre"
                  />
                </label>

                <label>
                  Status
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {getStatusLabel(status)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={styles.fullWidth}>
                  Description
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Simulator description..."
                  />
                </label>
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className={styles.cancelButton}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className={styles.saveButton}
                >
                  {saving
                    ? "Saving..."
                    : editingSimulator
                    ? "Update Simulator"
                    : "Create Simulator"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className={styles.modalOverlay}>
          <div className={styles.confirmModal}>
            <div className={styles.warningIcon}>
              <Trash2 size={25} />
            </div>

            <h2>Delete Simulator?</h2>

            <p>
              Are you sure you want to delete{" "}
              <strong>{deleteTarget.simulator_code}</strong>? This action cannot
              be undone.
            </p>

            <div className={styles.modalFooter}>
              <button
                className={styles.cancelButton}
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                className={styles.deleteButton}
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete Simulator"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Simulators;
