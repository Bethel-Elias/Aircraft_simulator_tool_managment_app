import React, { useCallback, useEffect, useState, useRef } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  MoreHorizontal,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import calibrationService from "../../services/calibrationService";
import styles from "./Calibration.module.css";

const initialForm = {
  tool_id: "",
  calibration_date: "",
  next_calibration_date: "",
  certificate_number: "",
  calibration_provider: "",
  result: "PASS",
  certificate_file: "",
  remarks: "",
};

const formatDate = (date) => {
  if (!date) return "-";

  const dateString = String(date).slice(0, 10);
  const [year, month, day] = dateString.split("-");

  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day)
  ).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const Calibration = () => {
  const { user } = useAuth();

  const canManage = [
    "ADMIN",
    "MANAGER",
    "SUPERVISOR",
    "TOOL_CONTROLLER",
    "CALIBRATION_OFFICER",
    "TECHNICIAN",
  ].includes(user?.role);

  const [calibrations, setCalibrations] = useState([]);
  const [tools, setTools] = useState([]);

  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  const [pagination, setPagination] = useState({
    totalRecords: 0,
    currentPage: 1,
    totalPages: 0,
    pageSize: 10,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(initialForm);
  const [menuId, setMenuId] = useState(null);
  const menuRef = useRef(null);

  //==========================================
  // LOAD CALIBRATIONS
  //==========================================

  const loadCalibrations = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await calibrationService.getAll(
        filter,
        search,
        page,
        limit
      );

      setCalibrations(response.data || []);

      const paginationData = response.pagination || {
        totalRecords: 0,
        currentPage: 1,
        totalPages: 0,
        pageSize: limit,
        hasNextPage: false,
        hasPreviousPage: false,
      };

      setPagination(paginationData);

      // Handle deletion of the last record on the current page.
      if (page > paginationData.totalPages && paginationData.totalPages > 0) {
        setPage(paginationData.totalPages);
      } else if (page > 1 && paginationData.totalPages === 0) {
        setPage(1);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load calibration records"
      );
    } finally {
      setLoading(false);
    }
  }, [filter, search, page, limit]);

  // ==========================================
  // LOAD TOOLS
  // ==========================================

  const loadTools = useCallback(async () => {
    try {
      const response = await calibrationService.getTools();
      setTools(response.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load tools");
    }
  }, []);

  useEffect(() => {
    loadCalibrations();
  }, [loadCalibrations]);

  useEffect(() => {
    loadTools();
  }, [loadTools]);

  // ==========================================
  // OPEN ADD MODAL
  // ==========================================

  const openAddModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  };

  // ==========================================
  // OPEN EDIT MODAL
  // ==========================================

  const openEditModal = (item) => {
    setEditingId(item.id);

    setForm({
      tool_id: String(item.tool_id),
      calibration_date: String(item.calibration_date).slice(0, 10),
      next_calibration_date: String(item.next_calibration_date).slice(0, 10),
      certificate_number: item.certificate_number || "",
      calibration_provider: item.calibration_provider || "",
      result: item.result || "PASS",
      certificate_file: item.certificate_file || "",
      remarks: item.remarks || "",
    });

    setError("");
    setMenuId(null);
    setModalOpen(true);
  };

  // ==========================================
  // FORM INPUT CHANGE
  // ==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ==========================================
  // CLOSE MODAL
  // ==========================================

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setForm(initialForm);
    setError("");
  };

  // ==========================================
  // CREATE / UPDATE CALIBRATION
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (
      new Date(form.next_calibration_date) < new Date(form.calibration_date)
    ) {
      setError("Next calibration date cannot be before calibration date");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...form,
        tool_id: Number(form.tool_id),
        certificate_number: form.certificate_number.trim(),
      };

      if (editingId) {
        await calibrationService.update(editingId, payload);
        setSuccess("Calibration updated successfully");
      } else {
        await calibrationService.create(payload);
        setSuccess("Calibration created successfully");
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(initialForm);

      await loadCalibrations();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save calibration");
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // DELETE CALIBRATION
  // ==========================================

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this calibration record?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await calibrationService.delete(id);

      setMenuId(null);
      setSuccess("Calibration deleted successfully");

      await loadCalibrations();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete calibration");
    }
  };

  // ==========================================
  // STATUS LABEL
  // ==========================================

  const getStatusLabel = (status) => {
    const labels = {
      VALID: "Valid",
      DUE_SOON: "Due Soon",
      OVERDUE: "Overdue",
      FAILED: "Failed",
    };

    return labels[status] || status;
  };

  // Close action menu when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuId(null);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className={styles.page}>
      {/* PAGE HEADER */}

      <div className={styles.heading}>
        <div>
          <h1>Calibration Management</h1>

          <p>
            <span>Calibration</span> &gt; List
          </p>
        </div>

        {canManage && (
          <button className={styles.addButton} onClick={openAddModal}>
            <Plus size={19} />
            Add Calibration
          </button>
        )}
      </div>

      {/* FILTERS AND SEARCH */}

      <div className={styles.toolbar}>
        <div className={styles.filters}>
          {[
            { label: "All", value: "ALL" },
            { label: "Due Soon", value: "DUE_SOON" },
            { label: "Overdue", value: "OVERDUE" },
          ].map((item) => (
            <button
              key={item.value}
              className={filter === item.value ? styles.activeFilter : ""}
              onClick={() => {
                setFilter(item.value);
                setPage(1);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className={styles.searchBox}>
          <Search size={19} />

          <input
            type="text"
            placeholder="Search tool ID, name or certificate..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <button
          className={styles.refreshButton}
          onClick={loadCalibrations}
          title="Refresh"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {/* ALERT MESSAGES */}

      {error && <div className={styles.error}>{error}</div>}

      {success && <div className={styles.success}>{success}</div>}

      {/* CALIBRATION TABLE */}

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Tool ID</th>
              <th>Tool Name</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Certificate</th>
              {canManage && <th>Actions</th>}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={canManage ? 6 : 5} className={styles.empty}>
                  Loading calibrations...
                </td>
              </tr>
            ) : calibrations.length === 0 ? (
              <tr>
                <td colSpan={canManage ? 6 : 5} className={styles.empty}>
                  No calibration records found.
                </td>
              </tr>
            ) : (
              calibrations.map((item) => (
                <tr key={item.id}>
                  <td className={styles.toolId}>{item.tool_code}</td>

                  <td>{item.tool_name}</td>

                  <td>{formatDate(item.next_calibration_date)}</td>

                  <td>
                    <span
                      className={`${styles.status} ${
                        styles[item.status?.toLowerCase()]
                      }`}
                    >
                      {getStatusLabel(item.status)}
                    </span>
                  </td>

                  <td>{item.certificate_number || "-"}</td>

                  {canManage && (
                    <td
                      className={styles.actionCell}
                      ref={menuId === item.id ? menuRef : null}
                    >
                      <button
                        className={styles.menuButton}
                        onClick={() =>
                          setMenuId(menuId === item.id ? null : item.id)
                        }
                        aria-label="Calibration actions"
                      >
                        <MoreHorizontal size={21} />
                      </button>

                      {menuId === item.id && (
                        <div className={styles.actionMenu}>
                          <button onClick={() => openEditModal(item)}>
                            <Pencil size={15} />
                            Edit
                          </button>

                          <button
                            className={styles.deleteAction}
                            onClick={() => handleDelete(item.id)}
                          >
                            <Trash2 size={15} />
                            Delete
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ADD / EDIT MODAL */}

      {modalOpen && (
        <div className={styles.modalOverlay} onClick={closeModal}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <h2>{editingId ? "Edit Calibration" : "Add Calibration"}</h2>

                <p>Enter calibration information</p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Tool
                <select
                  name="tool_id"
                  value={form.tool_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select a tool</option>

                  {tools.map((tool) => (
                    <option key={tool.id} value={tool.id}>
                      {tool.tool_id} - {tool.tool_name}
                    </option>
                  ))}
                </select>
              </label>

              <div className={styles.formGrid}>
                <label>
                  Calibration Date
                  <input
                    type="date"
                    name="calibration_date"
                    value={form.calibration_date}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Next Due Date
                  <input
                    type="date"
                    name="next_calibration_date"
                    value={form.next_calibration_date}
                    onChange={handleChange}
                    min={form.calibration_date || undefined}
                    required
                  />
                </label>
              </div>

              <label>
                Certificate Number
                <input
                  name="certificate_number"
                  value={form.certificate_number}
                  onChange={handleChange}
                  placeholder="e.g. CAL-1056"
                  required
                />
              </label>

              <label>
                Calibration Provider
                <input
                  name="calibration_provider"
                  value={form.calibration_provider}
                  onChange={handleChange}
                  placeholder="Enter calibration provider"
                />
              </label>

              <label>
                Calibration Result
                <select
                  name="result"
                  value={form.result}
                  onChange={handleChange}
                  required
                >
                  <option value="PASS">Pass</option>
                  <option value="FAIL">Fail</option>
                </select>
              </label>

              <label>
                Certificate File Reference
                <input
                  name="certificate_file"
                  value={form.certificate_file}
                  onChange={handleChange}
                  placeholder="Optional file path or URL"
                />
              </label>

              <label>
                Remarks
                <textarea
                  name="remarks"
                  value={form.remarks}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Additional notes..."
                />
              </label>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.saveButton}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Calibration"
                    : "Save Calibration"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* PAGINATION */}

      {!loading && pagination.totalRecords > 0 && (
        <div className={styles.pagination}>
          <div className={styles.paginationInfo}>
            Showing <strong>{(page - 1) * limit + 1}</strong>
            {" - "}
            <strong>{Math.min(page * limit, pagination.totalRecords)}</strong>
            {" of "}
            <strong>{pagination.totalRecords}</strong>
            {" calibrations"}
          </div>

          <div className={styles.paginationControls}>
            <button
              type="button"
              disabled={!pagination.hasPreviousPage}
              onClick={() => setPage((prev) => prev - 1)}
            >
              Previous
            </button>

            {Array.from(
              { length: pagination.totalPages },
              (_, index) => index + 1
            )
              .filter(
                (pageNumber) =>
                  pageNumber === 1 ||
                  pageNumber === pagination.totalPages ||
                  Math.abs(pageNumber - page) <= 1
              )
              .reduce((result, pageNumber, index, array) => {
                if (index > 0 && pageNumber - array[index - 1] > 1) {
                  result.push("...");
                }

                result.push(pageNumber);
                return result;
              }, [])
              .map((pageNumber, index) =>
                pageNumber === "..." ? (
                  <span key={`dots-${index}`}>...</span>
                ) : (
                  <button
                    key={pageNumber}
                    type="button"
                    className={page === pageNumber ? styles.activePage : ""}
                    onClick={() => setPage(pageNumber)}
                  >
                    {pageNumber}
                  </button>
                )
              )}

            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Calibration;
