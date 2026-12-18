import React, { useCallback, useEffect, useMemo, useState, useRef } from "react";

import {
  Plus,
  Search,
  RefreshCw,
  MoreHorizontal,
  Pencil,
  Trash2,
  Eye,
  X,
  ClipboardList,
  Wrench,
  UserRound,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import workOrderService from "../../services/workOrderservice";

import styles from "./WorkOrders.module.css";

// ========================================
// ROLE PERMISSIONS
// ========================================

const MANAGER_ROLES = ["ADMIN", "MANAGER", "SUPERVISOR"];

const STATUS_ROLES = [...MANAGER_ROLES, "TECHNICIAN"];

const priorities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

const statuses = ["OPEN", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CANCELLED"];

// ========================================
// INITIAL FORM
// ========================================

const emptyForm = {
  simulator_id: "",
  technician_ids: [],
  system_name: "",
  task_description: "",
  priority: "MEDIUM",
};

// ========================================
// HELPERS
// ========================================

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

    const getPageNumbers = (currentPage, totalPages) => {
      if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
      }

      if (currentPage <= 3) {
        return [1, 2, 3, 4, "...", totalPages];
      }

      if (currentPage >= totalPages - 2) {
        return [
          1,
          "...",
          totalPages - 3,
          totalPages - 2,
          totalPages - 1,
          totalPages,
        ];
      }

      return [
        1,
        "...",
        currentPage - 1,
        currentPage,
        currentPage + 1,
        "...",
        totalPages,
      ];
    };



// ========================================
// WORK ORDERS COMPONENT
// ========================================

export default function WorkOrders() {
  const { user } = useAuth();

  const role = user?.role;

  const canManage = MANAGER_ROLES.includes(role);

  const canChangeStatus = STATUS_ROLES.includes(role);

  // ========================================
  // STATES
  // ========================================

  const [records, setRecords] = useState([]);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    pageSize: 10,
    totalRecords: 0,
    totalPages: 0,
  });

  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    progress: 0,
    completed: 0,
  });

  const requestIdRef = useRef(0);

  const [simulators, setSimulators] = useState([]);

  const [technicians, setTechnicians] = useState([]);

  const [search, setSearch] = useState("");

  const [simulatorFilter, setSimulatorFilter] = useState("ALL");

  const [statusFilter, setStatusFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);

  const [editing, setEditing] = useState(null);

  const [form, setForm] = useState(emptyForm);

  const [saving, setSaving] = useState(false);

  const [activeMenu, setActiveMenu] = useState(null);

  const [notice, setNotice] = useState("");

  const [selectedOrder, setSelectedOrder] = useState(null);

  const [assignTarget, setAssignTarget] = useState(null);

  const [assignedTechnicianIds, setAssignedTechnicianIds] = useState([]);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const [completionTarget, setCompletionTarget] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  // ========================================
  // LOAD PAGINATED WORK ORDERS
  // ========================================

  const loadData = useCallback(
    async (options = {}) => {
      const requestedPage = options.page ?? currentPage;
      const requestedPageSize = options.pageSize ?? pageSize;

      const requestId = ++requestIdRef.current;

      setLoading(true);
      setError("");

      try {
        const response = await workOrderService.getAll(
          requestedPage,
          requestedPageSize,
          search.trim(),
          simulatorFilter,
          statusFilter
        );

        // Ignore older responses if a newer request has started.
        if (requestId !== requestIdRef.current) return;

        const rows = getRows(response);

        setRecords(rows);

        setStats(
          response?.stats || {
            total: rows.length,
            open: 0,
            progress: 0,
            completed: 0,
          }
        );

        const serverPagination = response?.pagination;

        if (serverPagination) {
          setPagination(serverPagination);

          // Handles deletion of the last record on the current page.
          if (serverPagination.currentPage !== requestedPage) {
            setCurrentPage(serverPagination.currentPage);
          }
        } else {
          setPagination({
            currentPage: requestedPage,
            pageSize: requestedPageSize,
            totalRecords: rows.length,
            totalPages: rows.length > 0 ? 1 : 0,
          });
        }
      } catch (err) {
        if (requestId === requestIdRef.current) {
          setError(getError(err));
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [currentPage, pageSize, search, simulatorFilter, statusFilter]
  );

  // Load work orders when pagination or filters change.
  useEffect(() => {
    const delay = search.trim() ? 350 : 0;

    const timer = setTimeout(() => {
      loadData();
    }, delay);

    return () => clearTimeout(timer);
  }, [loadData, search]);

  // Load simulator and technician dropdown data separately.
  // These lists do not need to reload on every page change.
  useEffect(() => {
    let active = true;

    const loadLookups = async () => {
      try {
        const [simulatorResponse, usersResponse] = await Promise.all([
          workOrderService.getSimulators(),
          workOrderService.getUsers().catch(() => ({
            data: { data: [] },
          })),
        ]);

        if (!active) return;

        setSimulators(getRows(simulatorResponse));

        const users = getRows(usersResponse);

        setTechnicians(
          users.filter(
            (item) => item.role === "TECHNICIAN" && item.status === "ACTIVE"
          )
        );
      } catch (err) {
        if (active) {
          setError(getError(err));
        }
      }
    };

    loadLookups();

    return () => {
      active = false;
    };
  }, []);

  // ========================================
  // CLOSE ACTION MENU ON OUTSIDE CLICK
  // ========================================

  useEffect(() => {
    const handleClickOutside = (event) => {
      const clickedMenu = event.target.closest("[data-menu-id]");

      setActiveMenu((current) => {
        if (!clickedMenu) return null;

        return String(clickedMenu.dataset.menuId) === String(current)
          ? current
          : null;
      });
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // ========================================
  // WORK ORDER STATISTICS & PAGINATION
  // ========================================

  const counts = stats;

  const startRecord =
    pagination.totalRecords === 0
      ? 0
      : (pagination.currentPage - 1) * pagination.pageSize + 1;

  const endRecord = Math.min(
    pagination.currentPage * pagination.pageSize,
    pagination.totalRecords
  );

  const pageNumbers = getPageNumbers(
    pagination.currentPage,
    pagination.totalPages
  );

  // ========================================
  // MODAL HANDLERS
  // ========================================

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm });
    setModalOpen(true);
    setActiveMenu(null);
  };

  const openEdit = (item) => {
    setEditing(item);

    setForm({
      simulator_id: item.simulator_id || "",
      technician_ids: [],
      system_name: item.system_name || "",
      task_description: item.task_description || "",
      priority: item.priority || "MEDIUM",
    });

    setModalOpen(true);
    setActiveMenu(null);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditing(null);
    setForm({ ...emptyForm });
  };

  // ========================================
  // CREATE / UPDATE WORK ORDER
  // ========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setNotice("");

    const payload = {
      simulator_id: Number(form.simulator_id),
      system_name: form.system_name.trim(),
      task_description: form.task_description.trim(),
      priority: form.priority,
    };

    try {
      if (editing) {
        await workOrderService.update(editing.id, payload);

        setNotice("Work order updated successfully.");
      } else {
        await workOrderService.create({
          ...payload,
          technician_ids: form.technician_ids.map(Number),
        });

        setNotice("Work order created successfully.");
      }

      setModalOpen(false);
      setEditing(null);
      setForm({ ...emptyForm });

      await loadData({
        page: editing ? currentPage : 1,
      });
    } catch (err) {
      setNotice(getError(err));
    } finally {
      setSaving(false);
    }
  };

  
  // ========================================
  // CHANGE WORK ORDER STATUS
  // ========================================

  const handleStatusChange = async (item, status) => {
    setActiveMenu(null);

    // Ask for confirmation before completing.
    if (status === "COMPLETED") {
      setCompletionTarget(item);
      return;
    }

    await updateWorkOrderStatus(item, status);
  };

  // Perform the actual status update.
  const updateWorkOrderStatus = async (item, status) => {
    if (updatingStatusId) return;

    setUpdatingStatusId(item.id);
    setNotice("");

    try {
      const response = await workOrderService.updateStatus(item.id, status);

      const updatedOrder = response?.data?.data ?? response?.data ?? response;

      await loadData();

      if (status === "COMPLETED") {
        const simulatorStatus = updatedOrder?.simulator_status;

        if (simulatorStatus === "OPERATIONAL") {
          setNotice(
            "Work order completed successfully. Simulator returned to OPERATIONAL."
          );
        } else {
          setNotice(
            "Work order completed successfully. Simulator status was checked by the server."
          );
        }
      } else {
        setNotice("Work order status updated successfully.");
      }

      setCompletionTarget(null);
    } catch (err) {
      setNotice(getError(err));
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // Confirm work order completion.
  const confirmCompletion = async () => {
    if (!completionTarget) return;

    await updateWorkOrderStatus(completionTarget, "COMPLETED");
  };

  // ========================================
  // ASSIGN TECHNICIANS
  // ========================================

  const openAssign = (item) => {
    setAssignTarget(item);

    setAssignedTechnicianIds(
      (item.assigned_technicians || []).map((person) =>
        Number(person.technician_id || person.id)
      )
    );

    setActiveMenu(null);
  };

  const handleAssign = async (event) => {
    event.preventDefault();

    if (!assignTarget || saving) return;

    setSaving(true);

    try {
      await workOrderService.assignTechnicians(
        assignTarget.id,
        assignedTechnicianIds.map(Number)
      );

      setNotice("Technician assignments updated successfully.");

      setAssignTarget(null);

      await loadData();
    } catch (err) {
      setNotice(getError(err));
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // DELETE WORK ORDER
  // ========================================

  const handleDelete = (item) => {
    setActiveMenu(null);
    setDeleteTarget(item);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || saving) return;

    setSaving(true);

    try {
      await workOrderService.delete(deleteTarget.id);

      setNotice("Work order deleted successfully.");

      setDeleteTarget(null);

      await loadData();
    } catch (err) {
      setNotice(getError(err));
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // HELPERS
  // ========================================

  const closeOrder = (item) => ["COMPLETED", "CANCELLED"].includes(item.status);

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className={styles.page}>
      {/* PAGE HEADER */}

      <div className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>SIMULATOR WORKSHOP</span>

          <h1>Work Orders</h1>

          <p>Manage simulator maintenance tasks and technician assignments.</p>
        </div>

        <div className={styles.headerActions}>
          <button
            className={styles.refreshButton}
            // onClick={loadData}
            onClick={() => loadData()}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? styles.spinning : ""} />
            Refresh
          </button>

          {canManage && (
            <button className={styles.primaryButton} onClick={openCreate}>
              <Plus size={18} />
              New Work Order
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
            <small>Total Work Orders</small>
            <strong>{counts.total}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>
            <CalendarDays size={19} />
          </span>

          <div>
            <small>Open</small>
            <strong>{counts.open}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>
            <Wrench size={19} />
          </span>

          <div>
            <small>In Progress</small>
            <strong>{counts.progress}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon}>
            <ClipboardList size={19} />
          </span>

          <div>
            <small>Completed</small>
            <strong>{counts.completed}</strong>
          </div>
        </div>
      </div>

      {/* WORK ORDERS TABLE */}

      <section className={styles.tableCard}>
        <div className={styles.toolbar}>
          <div className={styles.searchBox}>
            <Search size={17} />

            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search work orders, systems, technicians..."
            />
          </div>

          <div className={styles.filters}>
            <select
              value={simulatorFilter}
              onChange={(event) => {
                setSimulatorFilter(event.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="ALL">All Simulators</option>

              {simulators.map((item) => (
                <option key={item.id} value={String(item.id)}>
                  {item.simulator_code ||
                    item.simulator_type ||
                    `Simulator ${item.id}`}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="ALL">All Statuses</option>

              {statuses.map((status) => (
                <option key={status} value={status}>
                  {label(status)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Work Order</th>
                <th>Simulator</th>
                <th>System / Task</th>
                <th>Assigned Technician</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created</th>
                <th className={styles.actionColumn}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className={styles.empty}>
                    Loading work orders...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="8" className={styles.empty}>
                    No work orders found.
                  </td>
                </tr>
              ) : (
                records.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong className={styles.orderNumber}>
                        {item.work_order_number || `WO-${item.id}`}
                      </strong>

                      <small>Created by {item.created_by_name || "—"}</small>
                    </td>

                    <td>
                      <strong>
                        {item.simulator_code || item.simulator_type || "—"}
                      </strong>

                      <small>{item.simulator_location || ""}</small>
                    </td>

                    <td className={styles.taskCell}>
                      <strong>{item.system_name || "General task"}</strong>

                      <small>{item.task_description || "No description"}</small>
                    </td>

                    <td>
                      {item.assigned_technicians?.length > 0 ? (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "5px",
                          }}
                        >
                          {item.assigned_technicians.map((person) => (
                            <span
                              className={styles.person}
                              key={person.technician_id}
                            >
                              <UserRound size={15} />
                              {person.full_name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span>Unassigned</span>
                      )}
                    </td>

                    <td>
                      <span
                        className={`${styles.badge} ${
                          styles[`priority${item.priority}`]
                        }`}
                      >
                        {label(item.priority)}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`${styles.badge} ${
                          styles[`status${item.status}`]
                        }`}
                      >
                        {label(item.status)}
                      </span>
                    </td>

                    <td>{formatDate(item.created_at)}</td>

                    {/* ACTION MENU */}

                    <td className={styles.actionColumn}>
                      <div className={styles.menuWrap} data-menu-id={item.id}>
                        <button
                          className={styles.iconButton}
                          onClick={() =>
                            setActiveMenu((current) =>
                              current === item.id ? null : item.id
                            )
                          }
                          aria-label="Work order actions"
                        >
                          <MoreHorizontal size={19} />
                        </button>

                        {activeMenu === item.id && (
                          <div className={styles.menu}>
                            <button
                              onClick={() => {
                                setSelectedOrder(item);
                                setActiveMenu(null);
                              }}
                            >
                              <Eye size={15} />
                              View details
                            </button>

                            {canManage && !closeOrder(item) && (
                              <>
                                <button onClick={() => openEdit(item)}>
                                  <Pencil size={15} />
                                  Edit
                                </button>

                                <button onClick={() => openAssign(item)}>
                                  <UserRound size={15} />
                                  Assign technician
                                </button>
                              </>
                            )}

                            {canChangeStatus && !closeOrder(item) && (
                              <div className={styles.statusMenu}>
                                <span>Change status</span>

                                {statuses
                                  .filter((status) => status !== item.status)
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
                            )}

                            {canManage && (
                              <button
                                className={styles.dangerAction}
                                onClick={() => handleDelete(item)}
                              >
                                <Trash2 size={15} />
                                Delete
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

        <div className={styles.pagination}>
          <div className={styles.paginationInfo}>
            <span>
              Showing <strong>{startRecord}</strong>–
              <strong>{endRecord}</strong> of{" "}
              <strong>{pagination.totalRecords}</strong> work orders
            </span>

            <label>
              Rows per page
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setCurrentPage(1);
                }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </label>
          </div>

          <div className={styles.paginationControls}>
            <button
              type="button"
              className={styles.pageButton}
              disabled={pagination.currentPage <= 1 || loading}
              onClick={() =>
                setCurrentPage((previous) => Math.max(1, previous - 1))
              }
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <div className={styles.pageNumbers}>
              {pageNumbers.map((pageNumber, index) =>
                pageNumber === "..." ? (
                  <span
                    key={`ellipsis-${index}`}
                    className={styles.pageEllipsis}
                  >
                    ...
                  </span>
                ) : (
                  <button
                    key={pageNumber}
                    type="button"
                    className={`${styles.pageNumber} ${
                      pagination.currentPage === pageNumber
                        ? styles.activePage
                        : ""
                    }`}
                    disabled={loading}
                    onClick={() => setCurrentPage(pageNumber)}
                  >
                    {pageNumber}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              className={styles.pageButton}
              disabled={
                pagination.currentPage >= pagination.totalPages || loading
              }
              onClick={() =>
                setCurrentPage((previous) =>
                  Math.min(pagination.totalPages, previous + 1)
                )
              }
              aria-label="Next page"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* CREATE / EDIT MODAL */}

      {modalOpen && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <form className={styles.modal} onSubmit={handleSubmit}>
            <div className={styles.modalHeader}>
              <div>
                <h2>{editing ? "Edit Work Order" : "Create Work Order"}</h2>

                <p>Enter the simulator task information below.</p>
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
              Simulator <span>*</span>
              <select
                required
                value={form.simulator_id}
                onChange={(event) =>
                  setForm({
                    ...form,
                    simulator_id: event.target.value,
                  })
                }
              >
                <option value="">Select simulator</option>

                {simulators.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.simulator_code ||
                      item.simulator_type ||
                      `Simulator ${item.id}`}
                  </option>
                ))}
              </select>
            </label>

            <label>
              System Name
              <input
                value={form.system_name}
                onChange={(event) =>
                  setForm({
                    ...form,
                    system_name: event.target.value,
                  })
                }
                placeholder="e.g. Visual System"
              />
            </label>

            <label>
              Task Description
              <textarea
                required
                rows="4"
                value={form.task_description}
                onChange={(event) =>
                  setForm({
                    ...form,
                    task_description: event.target.value,
                  })
                }
                placeholder="Describe the maintenance task..."
              />
            </label>

            <label>
              Priority
              <select
                value={form.priority}
                onChange={(event) =>
                  setForm({
                    ...form,
                    priority: event.target.value,
                  })
                }
              >
                {priorities.map((priority) => (
                  <option key={priority} value={priority}>
                    {label(priority)}
                  </option>
                ))}
              </select>
            </label>

            {/* TECHNICIAN SELECTION */}

            {!editing && (
              <div className={styles.technicianSelection}>
                <label className={styles.technicianLabel}>
                  Select Technicians
                </label>

                <div className={styles.technicianList}>
                  {technicians.length === 0 ? (
                    <p className={styles.noTechnicians}>
                      No active technicians available.
                    </p>
                  ) : (
                    technicians.map((person) => (
                      <label
                        key={person.id}
                        className={styles.technicianOption}
                      >
                        <input
                          type="checkbox"
                          checked={form.technician_ids.includes(
                            Number(person.id)
                          )}
                          onChange={(event) => {
                            const technicianId = Number(person.id);

                            setForm((previous) => ({
                              ...previous,
                              technician_ids: event.target.checked
                                ? [...previous.technician_ids, technicianId]
                                : previous.technician_ids.filter(
                                    (id) => id !== technicianId
                                  ),
                            }));
                          }}
                        />

                        <span className={styles.technicianInfo}>
                          <strong>{person.full_name}</strong>

                          <small>Employee ID: {person.employee_id}</small>
                        </span>
                      </label>
                    ))
                  )}
                </div>

                <small className={styles.selectedCount}>
                  {form.technician_ids.length} technician(s) selected
                </small>
              </div>
            )}

            {/* MODAL ACTIONS */}

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={closeModal}
                disabled={saving}
              >
                Cancel
              </button>

              <button className={styles.primaryButton} disabled={saving}>
                {saving
                  ? "Saving..."
                  : editing
                  ? "Save Changes"
                  : "Create Work Order"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ASSIGN TECHNICIANS MODAL */}
      {assignTarget && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setAssignTarget(null);
            }
          }}
        >
          <form className={styles.modal} onSubmit={handleAssign}>
            {/* MODAL HEADER */}

            <div className={styles.modalHeader}>
              <div>
                <h2>Assign Technicians</h2>
                <p>{assignTarget.work_order_number}</p>
              </div>

              <button
                type="button"
                className={styles.iconButton}
                onClick={() => setAssignTarget(null)}
                disabled={saving}
              >
                <X size={19} />
              </button>
            </div>

            {/* TECHNICIAN SELECTION */}

            <div className={styles.technicianSelection}>
              <label className={styles.technicianLabel}>
                Select Technicians
              </label>

              <div className={styles.technicianList}>
                {technicians.length === 0 ? (
                  <p className={styles.noTechnicians}>
                    No active technicians available.
                  </p>
                ) : (
                  technicians.map((person) => (
                    <label key={person.id} className={styles.technicianOption}>
                      <input
                        type="checkbox"
                        checked={assignedTechnicianIds.includes(
                          Number(person.id)
                        )}
                        onChange={(event) => {
                          const technicianId = Number(person.id);

                          setAssignedTechnicianIds((previous) =>
                            event.target.checked
                              ? [...previous, technicianId]
                              : previous.filter((id) => id !== technicianId)
                          );
                        }}
                      />

                      <span className={styles.technicianInfo}>
                        <strong>{person.full_name}</strong>

                        <small>Employee ID: {person.employee_id}</small>
                      </span>
                    </label>
                  ))
                )}
              </div>

              <small className={styles.selectedCount}>
                {assignedTechnicianIds.length} technician(s) selected
              </small>
            </div>

            {/* MODAL ACTIONS */}

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setAssignTarget(null)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={styles.primaryButton}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Technicians"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIEW DETAILS MODAL */}

      {selectedOrder && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedOrder(null);
            }
          }}
        >
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <h2>{selectedOrder.work_order_number}</h2>

                <p>Work order details</p>
              </div>

              <button
                className={styles.iconButton}
                onClick={() => setSelectedOrder(null)}
              >
                <X size={19} />
              </button>
            </div>

            <div className={styles.detailsGrid}>
              <div>
                <small>Simulator</small>

                <strong>
                  {selectedOrder.simulator_code ||
                    selectedOrder.simulator_type ||
                    selectedOrder.simulator_id}
                </strong>
              </div>

              <div>
                <small>System</small>

                <strong>{selectedOrder.system_name || "—"}</strong>
              </div>

              <div>
                <small>Assigned Technicians</small>

                {selectedOrder.assigned_technicians?.length > 0 ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "5px",
                    }}
                  >
                    {selectedOrder.assigned_technicians.map((person) => (
                      <strong key={person.technician_id}>
                        {person.full_name}
                      </strong>
                    ))}
                  </div>
                ) : (
                  <strong>Unassigned</strong>
                )}
              </div>

              <div>
                <small>Priority</small>
                <strong>{label(selectedOrder.priority)}</strong>
              </div>

              <div>
                <small>Status</small>
                <strong>{label(selectedOrder.status)}</strong>
              </div>

              <div>
                <small>Created</small>
                <strong>{formatDate(selectedOrder.created_at)}</strong>
              </div>
            </div>

            <div className={styles.descriptionBlock}>
              <small>Task description</small>

              <p>
                {selectedOrder.task_description || "No description provided."}
              </p>
            </div>

            <button
              className={styles.secondaryButton}
              onClick={() => setSelectedOrder(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}

      {deleteTarget && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <h2>Delete Work Order?</h2>

                <p>
                  Are you sure you want to delete{" "}
                  {deleteTarget.work_order_number}?
                </p>
              </div>

              <button
                className={styles.iconButton}
                onClick={() => setDeleteTarget(null)}
                disabled={saving}
              >
                <X size={19} />
              </button>
            </div>

            <div className={styles.modalActions}>
              <button
                className={styles.secondaryButton}
                onClick={() => setDeleteTarget(null)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                className={styles.deleteButton}
                onClick={confirmDelete}
                disabled={saving}
              >
                {saving ? "Deleting..." : "Delete Work Order"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* COMPLETE WORK ORDER CONFIRMATION */}

      {completionTarget && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <h2>Complete Work Order?</h2>

                <p>
                  Are you sure you want to complete{" "}
                  <strong>{completionTarget.work_order_number}</strong>?
                </p>
              </div>

              <button
                type="button"
                className={styles.iconButton}
                onClick={() => setCompletionTarget(null)}
                disabled={updatingStatusId !== null}
              >
                <X size={19} />
              </button>
            </div>

            <div className={styles.descriptionBlock}>
              <p>
                Once completed, the system will check whether other unresolved
                work orders exist for this simulator.
              </p>

              <p>
                If no unresolved work orders remain, the simulator will
                automatically return to OPERATIONAL.
              </p>
            </div>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setCompletionTarget(null)}
                disabled={updatingStatusId !== null}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.primaryButton}
                onClick={confirmCompletion}
                disabled={updatingStatusId !== null}
              >
                {updatingStatusId !== null
                  ? "Completing..."
                  : "Confirm Completion"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
