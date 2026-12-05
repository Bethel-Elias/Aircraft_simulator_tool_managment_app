import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  MoreHorizontal,
  Pencil,
  Eye,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

import toolService from "../../services/toolService";
import categoryService from "../../services/categoryService";

import styles from "./ToolList.module.css";

const statuses = [
  "AVAILABLE",
  "ISSUED",
  "MAINTENANCE",
  "CALIBRATION",
  "MISSING",
  "SCRAPPED",
];

export default function ToolsList() {

  const { user } = useAuth();

  const canManageTools = [
    "ADMIN",
    "MANAGER",
    "SUPERVISOR",
    "TOOL_CONTROLLER",
  ].includes(user?.role);
  const navigate = useNavigate();

  const [tools, setTools] = useState([]);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [location, setLocation] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openMenu, setOpenMenu] = useState(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedTool, setSelectedTool] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const menuRef = useRef(null);

  const loadTools = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await toolService.getTools({
        search,
        status,
        category_id: categoryId,
        location,
        page,
        limit: 20,
      });

      setTools(response.data || []);
      setPagination(
        response.pagination || {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load tool inventory.");
    } finally {
      setLoading(false);
    }
  }, [search, status, categoryId, location, page]);

  const loadCategories = async () => {
    try {
      const response = await categoryService.getCategories();
      setCategories(response.data || []);
    } catch (err) {
      console.error("Categories:", err);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTools();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadTools]);

  useEffect(() => {
    setLocations((previous) => {
      const values = [
        ...new Set(tools.map((tool) => tool.location).filter(Boolean)),
      ];

      return [...new Set([...previous, ...values])].sort();
    });
  }, [tools]);



useEffect(() => {
  const handleClickOutside = (event) => {
    if (menuRef.current && !menuRef.current.contains(event.target)) {
      setOpenMenu(null);
    }
  };

  document.addEventListener("click", handleClickOutside);

  return () => {
    document.removeEventListener("click", handleClickOutside);
  };
}, []);

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };


const handleDelete = (tool) => {
  setSelectedTool(tool);
  setShowDeleteModal(true);
};

const confirmDelete = async () => {
  if (!selectedTool) return;

  try {
    setDeleting(true);

    await toolService.deleteTool(selectedTool.id);

    setShowDeleteModal(false);
    setSelectedTool(null);

    await loadTools();
  } catch (err) {
    window.alert(err.response?.data?.message || "Failed to delete tool.");
  } finally {
    setDeleting(false);
  }
};

const closeDeleteModal = () => {
  if (deleting) return;

  setShowDeleteModal(false);
  setSelectedTool(null);
};

  const getStatusClass = (value) => {
    const classes = {
      AVAILABLE: styles.available,
      ISSUED: styles.issued,
      MAINTENANCE: styles.maintenance,
      CALIBRATION: styles.calibration,
      MISSING: styles.missing,
      SCRAPPED: styles.scrapped,
    };

    return classes[value] || "";
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  };

  const getCalibrationClass = (date) => {
    if (!date) return "";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(`${date.toString().slice(0, 10)}T00:00:00Z`);
    const difference = Math.ceil(
      (due.getTime() -
        Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
        86400000
    );

    if (difference < 0) return styles.expiredDate;
    if (difference <= 30) return styles.expiringDate;

    return "";
  };

  return (
    <div className={styles.inventoryPage}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Tool Inventory</h1>

          <div className={styles.breadcrumb}>
            <span>Tools</span>
            <span>›</span>
            <strong>Inventory</strong>
          </div>
        </div>

        {canManageTools && (
          <button
            className={styles.addButton}
            onClick={() => navigate("/tools/add")}
          >
            <Plus size={18} />
            Add Tool
          </button>
        )}
      </div>

      <div className={styles.filterBar}>
        <div className={styles.searchBox}>
          <Search size={19} />

          <input
            type="text"
            placeholder="Search by Tool ID, Name, Part Number..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => handleFilter(setCategoryId, e.target.value)}
        >
          <option value="">All Categories</option>

          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => handleFilter(setStatus, e.target.value)}
        >
          <option value="">All Statuses</option>

          {statuses.map((item) => (
            <option key={item} value={item}>
              {item.replace("_", " ")}
            </option>
          ))}
        </select>

        <select
          value={location}
          onChange={(e) => handleFilter(setLocation, e.target.value)}
        >
          <option value="">All Locations</option>

          {locations.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <button
          className={styles.refreshButton}
          onClick={loadTools}
          title="Refresh inventory"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {error && (
        <div className={styles.errorMessage}>
          {error}
          <button onClick={loadTools}>Retry</button>
        </div>
      )}

      <div className={styles.tableContainer}>
        <table className={styles.inventoryTable}>
          <thead>
            <tr>
              <th>Tool ID</th>
              <th>Tool Name</th>
              <th>Part Number</th>
              <th>Serial Number</th>
              <th>Category</th>
              <th>Manufacturer</th>
              <th>Simulator</th>
              <th>Condition</th>
              <th>Status</th>
              <th>Purchase Date</th>
              <th>Calibration Due</th>
              <th>Location</th>
              <th>Notes</th>
              <th>QR Code</th>
              <th>Actions</th>
            </tr>
          </thead>
          
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="15" className={styles.emptyState}>
                  Loading inventory...
                </td>
              </tr>
            ) : tools.length === 0 ? (
              <tr>
                <td colSpan="15" className={styles.emptyState}>
                  No tools found.
                </td>
              </tr>
            ) : (
              tools.map((tool) => (
                <tr key={tool.id}>
                  <td className={styles.toolId}>{tool.tool_id}</td>

                  <td>{tool.tool_name}</td>

                  <td>{tool.part_number || "—"}</td>

                  <td>{tool.serial_number || "—"}</td>

                  <td>{tool.category_name || "Uncategorized"}</td>

                  <td>{tool.manufacturer || "—"}</td>

                  <td>{tool.simulator_code || "—"}</td>

                  <td>
                    {tool.condition_status
                      ? tool.condition_status.replaceAll("_", " ")
                      : "—"}
                  </td>

                  <td>
                    <span
                      className={`${styles.statusBadge} ${getStatusClass(
                        tool.status
                      )}`}
                    >
                      {tool.status ? tool.status.replaceAll("_", " ") : "—"}
                    </span>
                  </td>

                  <td>{formatDate(tool.purchase_date)}</td>

                  <td>
                    <span
                      className={getCalibrationClass(
                        tool.next_calibration_date
                      )}
                    >
                      {formatDate(tool.next_calibration_date)}
                    </span>
                  </td>

                  <td>{tool.location || "—"}</td>

                  <td title={tool.notes || ""}>{tool.notes || "—"}</td>

                  <td>{tool.qr_code ? "Generated" : "—"}</td>

                  <td className={styles.actionCell}>
                    <button
                      type="button"
                      className={styles.actionButton}
                      onClick={(e) => {
                        e.stopPropagation();

                        setOpenMenu((current) =>
                          current === tool.id ? null : tool.id
                        );
                      }}
                    >
                      <MoreHorizontal size={20} />
                    </button>

                    {openMenu === tool.id && (
                      <div
                        ref={menuRef}
                        className={styles.actionMenu}
                        onMouseDown={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            navigate(`/tools/${tool.id}`);
                          }}
                        >
                          <Eye size={16} />
                          View
                        </button>

                        {canManageTools && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenu(null);
                                navigate(`/tools/${tool.id}/edit`);
                              }}
                            >
                              <Pencil size={16} />
                              Edit
                            </button>

                            <button
                              type="button"
                              className={styles.deleteAction}
                              onClick={() => {
                                setOpenMenu(null);
                                handleDelete(tool);
                              }}
                            >
                              <Trash2 size={16} />
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.pagination}>
        <span>
          Showing {tools.length} of {pagination.total} tools
        </span>

        <div>
          <button
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>

          <span>
            Page {pagination.page} of {pagination.totalPages || 1}
          </span>

          <button
            disabled={page >= pagination.totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>
      {showDeleteModal && (
        <div className={styles.modalOverlay} onClick={closeDeleteModal}>
          <div
            className={styles.deleteModal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.deleteIcon}>
              <Trash2 size={26} />
            </div>

            <h2>Delete Tool?</h2>

            <p>
              Are you sure you want to delete{" "}
              <strong>{selectedTool?.tool_name}</strong>?
            </p>

            <p className={styles.warningText}>This action cannot be undone.</p>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={closeDeleteModal}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.confirmDeleteButton}
                onClick={confirmDelete}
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
