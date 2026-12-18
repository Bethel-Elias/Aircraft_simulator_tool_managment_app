import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  FolderOpen,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import categoryService from "../../services/categoryService";

import styles from "./Categories.module.css";

const initialForm = {
  name: "",
  description: "",
};

const allowedRoles = ["ADMIN", "MANAGER", "SUPERVISOR"];
const DEFAULT_PAGE_SIZE = 10;

const getPageNumbers = (currentPage, totalPages) => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = [1];

  if (currentPage > 3) {
    pages.push("...");
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let page = start; page <= end; page++) {
    pages.push(page);
  }

  if (currentPage < totalPages - 2) {
    pages.push("...");
  }

  pages.push(totalPages);

  return pages;
};

export default function Categories() {
  const { user } = useAuth();

  const canManageCategories = allowedRoles.includes(user?.role);

  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    totalRecords: 0,
    totalPages: 0,
  });

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Delete confirmation
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Prevent older requests from overwriting newer results.
  const requestId = useRef(0);

  // ==============================
  // LOAD CATEGORIES
  // ==============================

  const loadCategories = useCallback(
    async (page = currentPage, limit = pageSize, searchTerm = search) => {
      const currentRequest = ++requestId.current;

      try {
        setLoading(true);
        setError("");

        const response = await categoryService.getCategories(
          page,
          limit,
          searchTerm
        );

        if (currentRequest !== requestId.current) return;

        setCategories(response.data || []);

        const serverPagination = response.pagination || {
          currentPage: page,
          pageSize: limit,
          totalRecords: response.data?.length || 0,
          totalPages: 1,
        };

        setPagination(serverPagination);

        // The backend may clamp the requested page after deletion.
        if (serverPagination.currentPage !== currentPage) {
          setCurrentPage(serverPagination.currentPage);
        }
      } catch (err) {
        if (currentRequest !== requestId.current) return;

        setError(err.response?.data?.message || "Failed to load categories.");
      } finally {
        if (currentRequest === requestId.current) {
          setLoading(false);
        }
      }
    },
    [currentPage, pageSize, search]
  );

  // Search is debounced to avoid sending a request for every keystroke.
  useEffect(() => {
    const timer = setTimeout(
      () => {
        loadCategories();
      },
      search ? 350 : 0
    );

    return () => clearTimeout(timer);
  }, [loadCategories, search]);

  // ==============================
  // SEARCH
  // ==============================

  const handleSearch = (value) => {
    setSearch(value);
    setCurrentPage(1);
  };

  // ==============================
  // PAGINATION
  // ==============================

  const handlePageChange = (page) => {
    if (page < 1 || page > pagination.totalPages || page === currentPage) {
      return;
    }

    setCurrentPage(page);
  };

  const handlePageSizeChange = (e) => {
    const newSize = Number(e.target.value);

    setPageSize(newSize);
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    loadCategories();
  };

  const startRecord =
    pagination.totalRecords === 0
      ? 0
      : (pagination.currentPage - 1) * pagination.pageSize + 1;

  const endRecord = Math.min(
    pagination.currentPage * pagination.pageSize,
    pagination.totalRecords
  );

  // ==============================
  // ADD / EDIT MODAL
  // ==============================

  const openAddModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (category) => {
    setEditingId(category.id);

    setForm({
      name: category.name || "",
      description: category.description || "",
    });

    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingId(null);
    setForm(initialForm);
    setError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ==============================
  // SAVE CATEGORY
  // ==============================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Category name is required.");
      return;
    }

    if (form.name.trim().length > 100) {
      setError("Category name cannot exceed 100 characters.");
      return;
    }

    try {
      setSaving(true);

      if (editingId) {
        await categoryService.updateCategory(editingId, {
          name: form.name.trim(),
          description: form.description.trim(),
        });

        setSuccess("Category updated successfully.");

        setShowModal(false);
        setEditingId(null);
        setForm(initialForm);

        await loadCategories();
      } else {
        await categoryService.createCategory({
          name: form.name.trim(),
          description: form.description.trim(),
        });

        setSuccess("Category created successfully.");

        setShowModal(false);
        setEditingId(null);
        setForm(initialForm);

        // Show the newly created category from the first page.
        const needsReset = currentPage !== 1 || search !== "";

        setCurrentPage(1);
        setSearch("");

        if (!needsReset) {
          await loadCategories(1, pageSize, "");
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save category.");
    } finally {
      setSaving(false);
    }
  };

  // ==============================
  // DELETE CATEGORY
  // ==============================

  const handleDelete = (category) => {
    setCategoryToDelete(category);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!categoryToDelete) return;

    try {
      setDeleting(true);
      setError("");
      setSuccess("");

      await categoryService.deleteCategory(categoryToDelete.id);

      setSuccess("Category deleted successfully.");

      setShowDeleteModal(false);
      setCategoryToDelete(null);

      // Backend clamps the page if the last record was deleted.
      await loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete category.");
    } finally {
      setDeleting(false);
    }
  };

  const closeDeleteModal = () => {
    if (deleting) return;

    setShowDeleteModal(false);
    setCategoryToDelete(null);
  };

  // ==============================
  // RENDER
  // ==============================

  const pageNumbers = getPageNumbers(
    pagination.currentPage,
    pagination.totalPages
  );

  return (
    <div className={styles.page}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div>
          <h1>Tool Categories</h1>

          <div className={styles.breadcrumb}>
            <span>Tools</span>
            <span>›</span>
            <strong>Categories</strong>
          </div>
        </div>

        {canManageCategories && (
          <button
            type="button"
            className={styles.addButton}
            onClick={openAddModal}
          >
            <Plus size={19} />
            Add Category
          </button>
        )}
      </div>

      {/* Notifications */}
      {success && (
        <div className={styles.successMessage}>
          {success}

          <button type="button" onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && !showModal && (
        <div className={styles.errorMessage}>
          {error}

          <button type="button" onClick={handleRefresh}>
            Retry
          </button>
        </div>
      )}

      {/* Summary */}
      <div className={styles.summaryCard}>
        <div className={styles.summaryIcon}>
          <FolderOpen size={25} />
        </div>

        <div>
          <span>{search ? "Matching Categories" : "Total Categories"}</span>

          <h2>{pagination.totalRecords}</h2>
        </div>
      </div>

      {/* Search and Refresh */}
      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <Search size={19} />

          <input
            type="text"
            placeholder="Search category name or description..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={handleRefresh}
          disabled={loading}
          title="Refresh categories"
        >
          <RefreshCw size={18} className={loading ? styles.spinning : ""} />
        </button>
      </div>

      {/* Categories Table */}
      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>#</th>
              <th>Category Name</th>
              <th>Description</th>
              <th>Created At</th>

              {canManageCategories && <th>Actions</th>}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={canManageCategories ? 5 : 4}
                  className={styles.emptyState}
                >
                  Loading categories...
                </td>
              </tr>
            ) : categories.length === 0 ? (
              <tr>
                <td
                  colSpan={canManageCategories ? 5 : 4}
                  className={styles.emptyState}
                >
                  {search
                    ? "No matching categories found."
                    : "No categories available. Add your first category."}
                </td>
              </tr>
            ) : (
              categories.map((category, index) => (
                <tr key={category.id}>
                  <td>
                    {(pagination.currentPage - 1) * pagination.pageSize +
                      index +
                      1}
                  </td>

                  <td className={styles.categoryName}>
                    <div className={styles.categoryIcon}>
                      <FolderOpen size={18} />
                    </div>

                    {category.name}
                  </td>

                  <td>{category.description || "—"}</td>

                  <td>
                    {category.created_at
                      ? new Date(category.created_at).toLocaleDateString(
                          "en-GB"
                        )
                      : "—"}
                  </td>

                  {canManageCategories && (
                    <td>
                      <div className={styles.actionButtons}>
                        <button
                          type="button"
                          className={styles.editButton}
                          onClick={() => openEditModal(category)}
                          title="Edit category"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          className={styles.deleteButton}
                          onClick={() => handleDelete(category)}
                          title="Delete category"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!loading && pagination.totalRecords > 0 && (
        <div className={styles.pagination}>
          <div className={styles.paginationInfo}>
            <span>
              Showing{" "}
              <strong>
                {startRecord}-{endRecord}
              </strong>{" "}
              of <strong>{pagination.totalRecords}</strong> records
            </span>

            <label>
              Rows per page
              <select value={pageSize} onChange={handlePageSizeChange}>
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
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage <= 1 || loading}
              aria-label="Previous page"
            >
              <ChevronLeft size={17} />
              <span>Previous</span>
            </button>

            <div className={styles.pageNumbers}>
              {pageNumbers.map((page, index) =>
                page === "..." ? (
                  <span
                    key={`ellipsis-${index}`}
                    className={styles.pageEllipsis}
                  >
                    ...
                  </span>
                ) : (
                  <button
                    type="button"
                    key={page}
                    className={`${styles.pageNumber} ${
                      currentPage === page ? styles.activePage : ""
                    }`}
                    onClick={() => handlePageChange(page)}
                    disabled={loading}
                    aria-current={currentPage === page ? "page" : undefined}
                  >
                    {page}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              className={styles.pageButton}
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= pagination.totalPages || loading}
              aria-label="Next page"
            >
              <span>Next</span>
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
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
                <h2>{editingId ? "Edit Category" : "Add New Category"}</h2>

                <p>
                  {editingId
                    ? "Update category information."
                    : "Create a new tool category."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className={styles.closeButton}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {error && <div className={styles.errorMessage}>{error}</div>}

              <label>
                Category Name *
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Electrical Test Equipment"
                  maxLength={100}
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe this tool category..."
                  rows={4}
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
                    ? "Update Category"
                    : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div
          className={styles.modalOverlay}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeDeleteModal();
            }
          }}
        >
          <div className={styles.deleteModal}>
            <div className={styles.deleteIcon}>
              <Trash2 size={26} />
            </div>

            <h2>Delete Category?</h2>

            <p>
              Are you sure you want to delete{" "}
              <strong>{categoryToDelete?.name}</strong>?
            </p>

            <p className={styles.deleteWarning}>
              This action cannot be undone.
            </p>

            <div className={styles.deleteModalActions}>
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
                {deleting ? "Deleting..." : "Delete Category"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
