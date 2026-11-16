import React, { useCallback, useEffect, useState } from "react";
import {
  Search,
  Plus,
  RefreshCw,
  Pencil,
  UserX,
  UserCheck,
  Users as UsersIcon,
  ChevronLeft,
  ChevronRight,
  X,
  LoaderCircle,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import {
  getUsers,
  createUser,
  updateUser,
  updateUserStatus,
} from "../../services/userService";

import styles from "./Users.module.css";

const roles = [
  "ADMIN",
  "MANAGER",
  "SUPERVISOR",
  "TOOL_CONTROLLER",
  "TECHNICIAN",
  "CALIBRATION_OFFICER",
  "QUALITY",
  "VIEWER",
];

const initialForm = {
  employee_id: "",
  full_name: "",
  email: "",
  password: "",
  role: "TECHNICIAN",
  status: "ACTIVE",
};

const formatRole = (role) =>
  role
    ?.split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ") || "-";

export default function Users() {
  const { user } = useAuth();

  const isAdmin = user?.role === "ADMIN";
  const isManager = user?.role === "MANAGER";
  const isSupervisor = user?.role === "SUPERVISOR";

  const canManageUsers = isAdmin || isManager || isSupervisor;
  const canModifyUser = (item) => {
    return canManageUsers && (item.role !== "ADMIN" || isAdmin);
  };
  const canViewUsers = true;

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  //toast notification state
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0,
  });

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(initialForm);

  //pop-up confirmation dialog state to deactivate or activate user account
  const [confirmAction, setConfirmAction] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({
      show: true,
      message,
      type,
    });
  };

  // Load users from backend.
  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getUsers(page, limit);

      setUsers(response.data || []);

      setPagination({
        total: response.pagination?.total || 0,
        totalPages: response.pagination?.totalPages || 0,
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load users. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  //popup useeffect to hide the toast after 3 seconds
  useEffect(() => {
    if (!toast.show) return;

    const timer = setTimeout(() => {
      setToast((prev) => ({
        ...prev,
        show: false,
      }));
    }, 3500);

    return () => clearTimeout(timer);
  }, [toast.show]);

  // Search and filters.
  const filteredUsers = users.filter((item) => {
    const searchValue = search.toLowerCase();

    const matchesSearch =
      item.full_name?.toLowerCase().includes(searchValue) ||
      item.employee_id?.toLowerCase().includes(searchValue) ||
      item.email?.toLowerCase().includes(searchValue);

    const matchesRole = roleFilter === "ALL" || item.role === roleFilter;

    const matchesStatus =
      statusFilter === "ALL" || item.status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  // Open add user modal.
  const handleAddUser = () => {
    setEditingUser(null);
    setForm(initialForm);
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  // Open edit user modal.
  const handleEditUser = (item) => {
    setEditingUser(item);

    setForm({
      employee_id: item.employee_id || "",
      full_name: item.full_name || "",
      email: item.email || "",
      password: "",
      role: item.role || "TECHNICIAN",
      status: item.status || "ACTIVE",
    });

    setError("");
    setSuccess("");
    setShowModal(true);
  };

  // Handle input changes.
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Create or update user.
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.employee_id.trim() || !form.full_name.trim()) {
      setError("Employee ID and full name are required.");
      return;
    }

    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!editingUser && form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (form.password && form.password.length > 72) {
      setError("Password cannot exceed 72 characters.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        employee_id: form.employee_id.trim(),
        full_name: form.full_name.trim(),
        email: form.email.trim() || null,
        role: form.role,
        status: form.status,
      };

      if (form.password) {
        payload.password = form.password;
      }

      if (editingUser) {
        await updateUser(editingUser.id, payload);
        setSuccess("User updated successfully.");
      } else {
        await createUser(payload);
        setSuccess("User created successfully.");
      }

      setShowModal(false);
      setForm(initialForm);
      setEditingUser(null);

      await loadUsers();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save user. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Open confirmation popup. Activate or deactivate account.
  const handleStatusChange = (item) => {
    const newStatus = item.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    if (item.id === user?.id && newStatus === "INACTIVE") {
      showToast("You cannot deactivate your own account.", "error");
      return;
    }

    setConfirmAction({
      item,
      newStatus,
    });
  };

  // Execute status change after confirmation.
  const confirmStatusChange = async () => {
    if (!confirmAction) return;

    const { item, newStatus } = confirmAction;

    try {
      setSaving(true);

      await updateUserStatus(item.id, newStatus);

      setConfirmAction(null);

      showToast(
        `${item.full_name} has been ${
          newStatus === "ACTIVE" ? "activated" : "deactivated"
        } successfully.`,
        "success"
      );

      await loadUsers();
    } catch (err) {
      setConfirmAction(null);

      showToast(
        err.response?.data?.message || "Unable to update user status.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingUser(null);
    setForm(initialForm);
    setError("");
  };

  return (
    <div className={styles.usersPage}>
      {/* Page header */}
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.breadcrumb}>
            Users <span>›</span> List
          </div>

          <h1>
            <UsersIcon size={25} />
            Users &amp; Roles
          </h1>

          <p>Manage employee accounts, roles and access permissions.</p>
        </div>

        <div className={styles.headerActions}>
          <button
            className={styles.refreshButton}
            onClick={loadUsers}
            disabled={loading}
            title="Refresh users"
          >
            <RefreshCw size={17} />
          </button>

          {canManageUsers && (
            <button className={styles.addButton} onClick={handleAddUser}>
              <Plus size={19} />
              Add User
            </button>
          )}
        </div>
      </div>

      {/* Notifications */}
      {error && !showModal && (
        <div className={styles.errorAlert}>
          <AlertCircle size={18} />
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className={styles.successAlert}>
          <ShieldCheck size={18} />
          {success}
          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Summary */}
      <div className={styles.summaryCard}>
        <div className={styles.summaryIcon}>
          <UsersIcon size={24} />
        </div>

        <div>
          <span>Total registered users</span>
          <strong>{pagination.total}</strong>
        </div>
      </div>

      {/* Search and filters */}
      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <Search size={19} />

          <input
            type="text"
            placeholder="Search name, employee ID or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className={styles.filterSelect}
        >
          <option value="ALL">All Roles</option>

          {roles.map((role) => (
            <option key={role} value={role}>
              {formatRole(role)}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={styles.filterSelect}
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {/* Users table */}
      <div className={styles.tableCard}>
        <div className={styles.tableHeading}>
          <div>
            <h2>Employee Accounts</h2>
            <p>Manage registered workshop employees</p>
          </div>

          <span className={styles.recordCount}>
            {filteredUsers.length} displayed
          </span>
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.usersTable}>
            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className={styles.loadingCell}>
                    <LoaderCircle className={styles.spinner} size={25} />
                    Loading employees...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="6" className={styles.emptyCell}>
                    <UsersIcon size={35} />
                    <strong>No users found</strong>
                    <span>Try changing your search or filter.</span>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((item) => (
                  <tr key={item.id}>
                    <td className={styles.employeeId}>{item.employee_id}</td>

                    <td className={styles.employeeName}>{item.full_name}</td>

                    <td className={styles.emailCell}>{item.email || "-"}</td>

                    <td>
                      <span className={styles.roleBadge}>
                        {formatRole(item.role)}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          item.status === "ACTIVE"
                            ? styles.active
                            : styles.inactive
                        }`}
                      >
                        <span />
                        {item.status === "ACTIVE" ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className={styles.actionButtons}>
                        {canModifyUser(item) ? (
                          <>
                            <button
                              className={styles.editAction}
                              onClick={() => handleEditUser(item)}
                              title="Edit user"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              className={
                                item.status === "ACTIVE"
                                  ? styles.deactivateAction
                                  : styles.activateAction
                              }
                              onClick={() => handleStatusChange(item)}
                              disabled={item.id === user?.id}
                              title={
                                item.status === "ACTIVE"
                                  ? "Deactivate user"
                                  : "Activate user"
                              }
                            >
                              {item.status === "ACTIVE" ? (
                                <UserX size={17} />
                              ) : (
                                <UserCheck size={17} />
                              )}
                            </button>
                          </>
                        ) : (
                          <span className={styles.readOnly}>View only</span>
                      )
                        }
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className={styles.pagination}>
          <span>
            Page {page} of {Math.max(1, pagination.totalPages)}
          </span>

          <div>
            <button
              onClick={() => setPage((previous) => previous - 1)}
              disabled={page <= 1 || loading}
              title="Previous page"
            >
              <ChevronLeft size={19} />
            </button>

            <button
              onClick={() => setPage((previous) => previous + 1)}
              disabled={page >= pagination.totalPages || loading}
              title="Next page"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>
      </div>

      {/* Add/Edit User Modal */}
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
                <h2>{editingUser ? "Edit User" : "Add New User"}</h2>
                <p>
                  {editingUser
                    ? "Update employee account information."
                    : "Register a new workshop employee."}
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={saving}
                className={styles.closeButton}
              >
                <X size={21} />
              </button>
            </div>

            {error && (
              <div className={styles.errorAlert}>
                <AlertCircle size={17} />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className={styles.formGrid}>
                <label>
                  Employee ID *
                  <input
                    name="employee_id"
                    value={form.employee_id}
                    onChange={handleChange}
                    placeholder="eg. 18040"
                    required
                  />
                </label>

                <label>
                  Full Name *
                  <input
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    required
                  />
                </label>

                <label className={styles.fullWidth}>
                  Email Address
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="employee-email@gmail.com"
                  />
                </label>

                <label>
                  Role *
                  <select
                    name="role"
                    value={form.role}
                    onChange={handleChange}
                    required
                  >
                    {roles.map((role) => (
                      <option key={role} value={role}>
                        {formatRole(role)}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Account Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </label>

                <label className={styles.fullWidth}>
                  {editingUser
                    ? "New Password (optional)"
                    : "Initial Password *"}

                  <input
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder={
                      editingUser
                        ? "Leave blank to keep current password"
                        : "Minimum 8 characters"
                    }
                    required={!editingUser}
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                  />

                  <small>
                    {editingUser
                      ? "Only enter a password if you want to change it."
                      : "Password must contain 8–72 characters."}
                  </small>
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
                  {saving ? (
                    <>
                      <LoaderCircle size={17} className={styles.spinner} />
                      Saving...
                    </>
                  ) : editingUser ? (
                    "Save Changes"
                  ) : (
                    "Create User"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* toast notification popup */}
      {toast.show && (
        <div
          className={`${styles.toast} ${
            toast.type === "success" ? styles.toastSuccess : styles.toastError
          }`}
        >
          <div className={styles.toastIcon}>
            {toast.type === "success" ? "✓" : "!"}
          </div>

          <div className={styles.toastContent}>
            <strong>{toast.type === "success" ? "Success" : "Error"}</strong>

            <span>{toast.message}</span>
          </div>

          <button
            onClick={() => setToast((prev) => ({ ...prev, show: false }))}
          >
            <X size={17} />
          </button>
        </div>
      )}
      {/* confirmation popup for activating or deactivating user account */}
      {confirmAction && (
        <div className={styles.confirmOverlay}>
          <div className={styles.confirmModal}>
            <div className={styles.confirmIcon}>
              {confirmAction.newStatus === "ACTIVE" ? (
                <UserCheck size={28} />
              ) : (
                <UserX size={28} />
              )}
            </div>

            <h2>
              {confirmAction.newStatus === "ACTIVE"
                ? "Activate User?"
                : "Deactivate User?"}
            </h2>

            <p>
              Are you sure you want to{" "}
              {confirmAction.newStatus === "ACTIVE" ? "activate" : "deactivate"}{" "}
              <strong>{confirmAction.item.full_name}</strong>?
            </p>

            <div className={styles.confirmActions}>
              <button
                className={styles.cancelButton}
                onClick={() => setConfirmAction(null)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                className={styles.confirmButton}
                onClick={confirmStatusChange}
                disabled={saving}
              >
                {saving ? "Processing..." : "Yes, Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
