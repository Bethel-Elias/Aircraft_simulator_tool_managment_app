import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";

import {
  Plus,
  Search,
  RefreshCw,
  MoreHorizontal,
  Pencil,
  Wrench,
  UserRound,
  CalendarDays,
  X,
  CheckCircle2,
  ClipboardList,
  Trash2,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../utils/api";
import maintenanceService from "../../services/maintenanceService";
import styles from "./Maintenance.module.css";

const MANAGER_ROLES = ["ADMIN", "MANAGER", "SUPERVISOR", "TOOL_CONTROLLER"];

const WRITER_ROLES = [
  "ADMIN",
  "MANAGER",
  "SUPERVISOR",
  "TOOL_CONTROLLER",
  "TECHNICIAN",
];

const maintenanceStatuses = [
  "REPORTED",
  "UNDER_INSPECTION",
  "UNDER_REPAIR",
  "AWAITING_PARTS",
  "COMPLETED",
  "SCRAPPED",
];

const emptyForm = {
  tool_id: "",
  issue_description: "",
  maintenance_action: "",
  technician_id: "",
};

const getRows = (response) => {
  const value = response?.data?.data ?? response?.data;
  return Array.isArray(value) ? value : [];
};

const getError = (error) =>
  error?.response?.data?.message || "Something went wrong. Please try again.";

const formatDate = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
};

const label = (value) =>
  String(value || "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function Maintenance() {
  const { user } = useAuth();

  const canManage = MANAGER_ROLES.includes(user?.role);
  const canWrite = WRITER_ROLES.includes(user?.role);

  // ==========================================
  // STATES
  // ==========================================

  const [records, setRecords] = useState([]);
  const [tools, setTools] = useState([]);
  const [technicians, setTechnicians] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [activeTab, setActiveTab] = useState("ALL");
  const [activeMenu, setActiveMenu] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [notice, setNotice] = useState("");

  const [selectedRecord, setSelectedRecord] = useState(null);

  const [assignTarget, setAssignTarget] = useState(null);
  const [technicianId, setTechnicianId] = useState("");

  const [completeTarget, setCompleteTarget] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const menuRef = useRef(null);

  // ==========================================
  // LOAD DATA
  // ==========================================

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [maintenanceResponse, toolsResponse, usersResponse] =
        await Promise.all([
          maintenanceService.getAll({
            page: currentPage,
            limit: pageSize,
            search: search.trim(),
            status: activeTab,
          }),

          api.get("/tools"),

          api.get("/users").catch(() => ({
            data: { data: [] },
          })),
        ]);

      const maintenanceData = maintenanceResponse.data.data;

      const serverTotalPages = maintenanceData.pagination.totalPages;

      if (serverTotalPages > 0 && currentPage > serverTotalPages) {
        setCurrentPage(serverTotalPages);
        return;
      }

      if (serverTotalPages === 0 && currentPage !== 1) {
        setCurrentPage(1);
        return;
      }

      setRecords(maintenanceData.records || []);

      setPagination(
        maintenanceData.pagination || {
          total: 0,
          page: 1,
          limit: pageSize,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        }
      );

      setTools(getRows(toolsResponse));

      const users = getRows(usersResponse);

      setTechnicians(
        users.filter(
          (item) => item.role === "TECHNICIAN" && item.status === "ACTIVE"
        )
      );
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, activeTab]);

 useEffect(() => {
   loadData();
 }, [loadData]);

  // ==========================================
  // CLOSE MENU ON OUTSIDE CLICK
  // ==========================================

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setActiveMenu(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // ==========================================
  // FILTER RECORDS
  // ==========================================

 const filteredRecords = records;

// ==========================================
// PAGINATION
// ==========================================
  
const totalPages = pagination.totalPages;

  // Return to page 1 when the search or tab changes.
  // useEffect(() => {
  //   setCurrentPage(1);
  // }, [search, activeTab]);

  // Keep the current page valid after records are deleted.
  useEffect(() => {
    if (currentPage > Math.max(totalPages, 1)) {
      setCurrentPage(Math.max(totalPages, 1));
    }
  }, [currentPage, totalPages]);

  // ==========================================
  // MAINTENANCE COUNTS
  // ==========================================

  const counts = useMemo(() => {
    const result = {
      ALL: records.length,
    };

    maintenanceStatuses.forEach((status) => {
      result[status] = records.filter((item) => item.status === status).length;
    });

    return result;
  }, [records]);

  // ==========================================
  // CREATE MAINTENANCE
  // ==========================================

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
    setActiveMenu(null);
  };

  // ==========================================
  // EDIT MAINTENANCE
  // ==========================================

  const openEdit = (item) => {
    setEditing(item);

    setForm({
      tool_id: item.tool_id || "",
      issue_description: item.issue_description || "",
      maintenance_action:
        item.maintenance_action || item.resolution_notes || "",
      technician_id: item.technician_id || "",
    });

    setModalOpen(true);
    setActiveMenu(null);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setForm(emptyForm);
  };

  // ==========================================
  // SAVE MAINTENANCE
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setNotice("");

    try {
      if (editing) {
        await maintenanceService.update(editing.id, {
          tool_id: Number(form.tool_id),
          issue_description: form.issue_description.trim(),
          maintenance_action: form.maintenance_action.trim() || null,
        });

        setNotice("Maintenance record updated successfully.");
      } else {
        await maintenanceService.create({
          tool_id: Number(form.tool_id),
          issue_description: form.issue_description.trim(),
        });

        setNotice("Maintenance issue reported successfully.");
      }

      closeModal();

      await loadData();
    } catch (err) {
      setNotice(getError(err));
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // UPDATE STATUS
  // ==========================================

  const handleStatusChange = async (item, status) => {
    setActiveMenu(null);

    try {
      await maintenanceService.updateStatus(item.id, status);

      setNotice("Maintenance status updated.");

      await loadData();
    } catch (err) {
      setNotice(getError(err));
    }
  };

  // ==========================================
  // DELETE MAINTENANCE
  // ==========================================
  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;

    setDeleting(true);

    try {
      await maintenanceService.deleteRecord(deleteTarget.id);

      setNotice("Completed maintenance record deleted successfully.");
      setDeleteTarget(null);

      await loadData();
    } catch (err) {
      setNotice(getError(err));
    } finally {
      setDeleting(false);
    }
  };

  // ==========================================
  // ASSIGN TECHNICIAN
  // ==========================================

  const openAssign = (item) => {
    setAssignTarget(item);
    setTechnicianId(item.technician_id || "");
    setActiveMenu(null);
  };

  const handleAssign = async (event) => {
    event.preventDefault();

    if (!assignTarget || !technicianId) return;

    try {
      await maintenanceService.assignTechnician(
        assignTarget.id,
        Number(technicianId)
      );

      setNotice("Technician assigned successfully.");

      setAssignTarget(null);
      setTechnicianId("");

      await loadData();
    } catch (err) {
      setNotice(getError(err));
    }
  };

  // ==========================================
  // COMPLETE MAINTENANCE
  // ==========================================

  const handleComplete = async (event) => {
    event.preventDefault();

    if (!completeTarget) return;

    try {
      await maintenanceService.complete(
        completeTarget.id,
        resolutionNotes.trim()
      );

      setNotice("Maintenance completed successfully.");

      setCompleteTarget(null);
      setResolutionNotes("");

      await loadData();
    } catch (err) {
      setNotice(getError(err));
    }
  };

  // ==========================================
  // HELPERS
  // ==========================================

  const activeRecord = (item) =>
    !["COMPLETED", "SCRAPPED"].includes(item.status);

  const tabs = [
    { value: "ALL", text: "All Records" },
    { value: "REPORTED", text: "Reported" },
    { value: "UNDER_INSPECTION", text: "Inspection" },
    { value: "UNDER_REPAIR", text: "Under Repair" },
    { value: "AWAITING_PARTS", text: "Awaiting Parts" },
    { value: "COMPLETED", text: "Completed" },
    { value: "SCRAPPED", text: "Scrapped" },
  ];

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className={styles.page}>
      {/* PAGE HEADER */}

      <div className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>SIMULATOR WORKSHOP</span>

          <h1>Tool Maintenance</h1>

          <p>Track reported tool issues, repairs and maintenance history.</p>
        </div>

        <div className={styles.headerActions}>
          <button
            className={styles.refreshButton}
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {canWrite && (
            <button className={styles.primaryButton} onClick={openCreate}>
              <Plus size={18} />
              New Maintenance
            </button>
          )}
        </div>
      </div>

      {/* NOTIFICATION */}

      {notice && (
        <div className={styles.notice}>
          <span>{notice}</span>

          <button onClick={() => setNotice("")} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statIcon}>
            <ClipboardList size={19} />
          </span>

          <div>
            <small>Total Records</small>
            <strong>{counts.ALL}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>
            <CalendarDays size={19} />
          </span>

          <div>
            <small>Reported</small>
            <strong>{counts.REPORTED}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>
            <Wrench size={19} />
          </span>

          <div>
            <small>Under Repair</small>
            <strong>{counts.UNDER_REPAIR}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>
            <CheckCircle2 size={19} />
          </span>

          <div>
            <small>Completed</small>
            <strong>{counts.COMPLETED}</strong>
          </div>
        </div>
      </div>

      {/* MAINTENANCE TABLE */}

      <section className={styles.tableCard}>
        <div className={styles.tabs}>
          {tabs.map((tab) => (
            <button
              key={tab.value}
              className={activeTab === tab.value ? styles.activeTab : ""}
              onClick={() => {
                setActiveTab(tab.value);
                setCurrentPage(1);
              }}
            >
              {tab.text}

              <span>{counts[tab.value] ?? 0}</span>
            </button>
          ))}
        </div>

        {/* SEARCH TOOLBAR */}

        <div className={styles.toolbar}>
          <div className={styles.searchBox}>
            <Search size={17} />

            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search tool ID, tool name, issue or technician..."
            />
          </div>

          <span className={styles.resultCount}>
            {filteredRecords.length} records
          </span>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        {/* TABLE */}

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Tool</th>
                <th>Issue Description</th>
                <th>Reported By</th>
                <th>Assigned Technician</th>
                <th>Reported Date</th>
                <th>Status</th>
                <th className={styles.actionColumn}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className={styles.empty}>
                    Loading maintenance records...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan="7" className={styles.empty}>
                    No maintenance records found.
                  </td>
                </tr>
              ) : (
                records.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong className={styles.toolCode}>
                        {item.tool_code || item.tool_id}
                      </strong>

                      <small>{item.tool_name || "Tool record"}</small>

                      {item.serial_number && (
                        <small>SN: {item.serial_number}</small>
                      )}
                    </td>

                    <td className={styles.issueCell}>
                      {item.issue_description || "—"}
                    </td>

                    <td>
                      <strong>
                        {item.reporter_name || item.reported_by_name || "—"}
                      </strong>

                      <small>
                        {formatDate(item.reported_at || item.reported_date)}
                      </small>
                    </td>

                    <td>
                      <span className={styles.person}>
                        <UserRound size={15} />

                        {item.technician_name || "Unassigned"}
                      </span>
                    </td>

                    <td>
                      {formatDate(item.reported_at || item.reported_date)}
                    </td>

                    <td>
                      <span
                        className={`${styles.badge} ${
                          styles[`status${item.status}`] || ""
                        }`}
                      >
                        {label(item.status)}
                      </span>
                    </td>

                    {/* ACTION MENU */}

                    <td className={styles.actionColumn}>
                      <div
                        className={styles.menuWrap}
                        ref={activeMenu === item.id ? menuRef : null}
                      >
                        <button
                          className={styles.iconButton}
                          onClick={() =>
                            setActiveMenu(
                              activeMenu === item.id ? null : item.id
                            )
                          }
                          aria-label="Maintenance actions"
                        >
                          <MoreHorizontal size={19} />
                        </button>

                        {activeMenu === item.id && (
                          <div className={styles.menu}>
                            <button
                              onClick={() => {
                                setSelectedRecord(item);
                                setActiveMenu(null);
                              }}
                            >
                              <ClipboardList size={15} />
                              View details
                            </button>

                            {canManage && activeRecord(item) && (
                              <button onClick={() => openEdit(item)}>
                                <Pencil size={15} />
                                Edit record
                              </button>
                            )}

                            {canManage && activeRecord(item) && (
                              <button onClick={() => openAssign(item)}>
                                <UserRound size={15} />
                                Assign technician
                              </button>
                            )}

                            {canWrite && activeRecord(item) && (
                              <>
                                <div className={styles.statusMenu}>
                                  <span>Update status</span>

                                  {maintenanceStatuses
                                    .filter(
                                      (status) =>
                                        status !== item.status &&
                                        !["COMPLETED", "SCRAPPED"].includes(
                                          status
                                        )
                                    )
                                    .map((status) => (
                                      <button
                                        key={status}
                                        onClick={() =>
                                          handleStatusChange(item, status)
                                        }
                                      >
                                        {label(status)}
                                      </button>
                                    ))}
                                </div>

                                <button
                                  onClick={() => {
                                    setCompleteTarget(item);

                                    setResolutionNotes(
                                      item.maintenance_action || ""
                                    );

                                    setActiveMenu(null);
                                  }}
                                >
                                  <CheckCircle2 size={15} />
                                  Complete maintenance
                                </button>
                              </>
                            )}
                            {canManage && item.status === "COMPLETED" && (
                              <button
                                className={styles.deleteAction}
                                onClick={() => {
                                  setDeleteTarget(item);
                                  setActiveMenu(null);
                                }}
                              >
                                <Trash2 size={15} />
                                Delete completed record
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.tableFooter}>
          <span>
            Showing{" "}
            {pagination.total === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{" "}
            {Math.min(currentPage * pageSize, pagination.total)} of{" "}
            {pagination.total} records
          </span>

          <div className={styles.pagination}>
            <button
              type="button"
              className={styles.pageButton}
              disabled={!pagination.hasPreviousPage || loading}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            >
              Previous
            </button>

            <span className={styles.pageInfo}>
              Page {currentPage} of {Math.max(totalPages, 1)}
            </span>

            <button
              type="button"
              className={styles.pageButton}
              disabled={!pagination.hasNextPage || loading}
              onClick={() => setCurrentPage((page) => page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* CREATE / EDIT MODAL */}

      {modalOpen && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              closeModal();
            }
          }}
        >
          <form className={styles.modal} onSubmit={handleSubmit}>
            <div className={styles.modalHeader}>
              <div>
                <h2>
                  {editing ? "Edit Maintenance Record" : "Report Tool Issue"}
                </h2>

                <p>Enter the tool and issue details.</p>
              </div>

              <button
                type="button"
                className={styles.iconButton}
                onClick={closeModal}
                disabled={saving}
              >
                <X size={19} />
              </button>
            </div>

            <label>
              Tool <span>*</span>
              <select
                required
                value={form.tool_id}
                onChange={(event) =>
                  setForm({
                    ...form,
                    tool_id: event.target.value,
                  })
                }
              >
                <option value="">Select tool</option>

                {tools.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.tool_id} — {item.tool_name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Issue Description <span>*</span>
              <textarea
                required
                rows="4"
                value={form.issue_description}
                onChange={(event) =>
                  setForm({
                    ...form,
                    issue_description: event.target.value,
                  })
                }
                placeholder="Describe the tool problem..."
              />
            </label>

            {editing && (
              <label>
                Maintenance Action / Notes
                <textarea
                  rows="3"
                  value={form.maintenance_action}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      maintenance_action: event.target.value,
                    })
                  }
                  placeholder="Record inspection or repair notes..."
                />
              </label>
            )}

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={closeModal}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={styles.primaryButton}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editing
                  ? "Save Changes"
                  : "Report Issue"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ASSIGN TECHNICIAN MODAL */}

      {assignTarget && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setAssignTarget(null);
            }
          }}
        >
          <form className={styles.modal} onSubmit={handleAssign}>
            <div className={styles.modalHeader}>
              <div>
                <h2>Assign Technician</h2>

                <p>{assignTarget.tool_code || assignTarget.tool_id}</p>
              </div>

              <button
                type="button"
                className={styles.iconButton}
                onClick={() => setAssignTarget(null)}
              >
                <X size={19} />
              </button>
            </div>

            <label>
              Technician <span>*</span>
              <select
                required
                value={technicianId}
                onChange={(event) => setTechnicianId(event.target.value)}
              >
                <option value="">Select technician</option>

                {technicians.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.full_name} — {person.employee_id}
                  </option>
                ))}
              </select>
            </label>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setAssignTarget(null)}
              >
                Cancel
              </button>

              <button type="submit" className={styles.primaryButton}>
                Assign Technician
              </button>
            </div>
          </form>
        </div>
      )}

      {/* COMPLETE MAINTENANCE MODAL */}

      {completeTarget && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setCompleteTarget(null);
            }
          }}
        >
          <form className={styles.modal} onSubmit={handleComplete}>
            <div className={styles.modalHeader}>
              <div>
                <h2>Complete Maintenance</h2>

                <p>{completeTarget.tool_code || completeTarget.tool_id}</p>
              </div>

              <button
                type="button"
                className={styles.iconButton}
                onClick={() => setCompleteTarget(null)}
              >
                <X size={19} />
              </button>
            </div>

            <label>
              Resolution Notes
              <textarea
                rows="4"
                value={resolutionNotes}
                onChange={(event) => setResolutionNotes(event.target.value)}
                placeholder="Describe the repair completed and final condition..."
              />
            </label>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setCompleteTarget(null)}
              >
                Cancel
              </button>

              <button type="submit" className={styles.primaryButton}>
                Complete Record
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIEW MAINTENANCE DETAILS */}

      {selectedRecord && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRecord(null);
            }
          }}
        >
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <h2>Maintenance Details</h2>

                <p>{selectedRecord.tool_code || selectedRecord.tool_id}</p>
              </div>

              <button
                className={styles.iconButton}
                onClick={() => setSelectedRecord(null)}
              >
                <X size={19} />
              </button>
            </div>

            <div className={styles.detailsGrid}>
              <div>
                <small>Tool</small>

                <strong>{selectedRecord.tool_name || "—"}</strong>
              </div>

              <div>
                <small>Status</small>

                <strong>{label(selectedRecord.status)}</strong>
              </div>

              <div>
                <small>Reported By</small>

                <strong>
                  {selectedRecord.reported_by_name ||
                    selectedRecord.reporter_name ||
                    "Unknown User"}
                </strong>
              </div>

              <div>
                <small>Technician assigned</small>

                <strong>
                  {selectedRecord.technician_name || "Unassigned"}
                </strong>
              </div>

              <div>
                <small>Reported Date</small>

                <strong>
                  {formatDate(
                    selectedRecord.reported_at || selectedRecord.reported_date
                  )}
                </strong>
              </div>

              <div>
                <small>Completed Date</small>

                <strong>
                  {formatDate(
                    selectedRecord.completed_at || selectedRecord.completed_date
                  )}
                </strong>
              </div>
            </div>

            <div className={styles.descriptionBlock}>
              <small>Issue Description</small>

              <p>{selectedRecord.issue_description || "—"}</p>
            </div>

            <div className={styles.descriptionBlock}>
              <small>Maintenance Action / Resolution</small>

              <p>
                {selectedRecord.maintenance_action ||
                  selectedRecord.resolution_notes ||
                  "Not recorded yet."}
              </p>
            </div>

            <button
              className={styles.secondaryButton}
              onClick={() => setSelectedRecord(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
      {deleteTarget && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setDeleteTarget(null);
            }
          }}
        >
          <div className={styles.confirmModal}>
            <div className={styles.confirmIcon}>
              <Trash2 size={22} />
            </div>

            <h2>Delete Maintenance Record?</h2>

            <p>
              Are you sure you want to delete the completed maintenance record
              for{" "}
              <strong>{deleteTarget.tool_code || deleteTarget.tool_id}</strong>?
              This action cannot be undone.
            </p>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.deleteButton}
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
