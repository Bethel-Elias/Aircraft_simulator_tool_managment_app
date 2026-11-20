import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  FolderOpen,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import categoryService from "../../services/categoryService";

import styles from "./Categories.module.css";

const initialForm = {
  name: "",
  description: "",
};

const allowedRoles = ["ADMIN", "MANAGER", "SUPERVISOR"];

export default function Categories() {
  const { user } = useAuth();

  const canManageCategories = allowedRoles.includes(user?.role);

  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  //popup for delete confirmation
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await categoryService.getCategories();

      setCategories(response.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const filteredCategories = categories.filter((category) => {
    const value = search.toLowerCase();

    return (
      category.name?.toLowerCase().includes(value) ||
      category.description?.toLowerCase().includes(value)
    );
  });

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
      } else {
        await categoryService.createCategory({
          name: form.name.trim(),
          description: form.description.trim(),
        });

        setSuccess("Category created successfully.");
      }

      setShowModal(false);
      setEditingId(null);
      setForm(initialForm);

      await loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save category.");
    } finally {
      setSaving(false);
    }
  };


  // Open delete confirmation popup
  const handleDelete = (category) => {
    setCategoryToDelete(category);
    setShowDeleteModal(true);
  };

  // Confirm and delete category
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

      await loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete category.");
    } finally {
      setDeleting(false);
    }
  };

  // Close delete confirmation
  const closeDeleteModal = () => {
    if (deleting) return;

    setShowDeleteModal(false);
    setCategoryToDelete(null);
  };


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
          <button className={styles.addButton} onClick={openAddModal}>
            <Plus size={19} />
            Add Category
          </button>
        )}
      </div>

      {/* Notifications */}
      {success && (
        <div className={styles.successMessage}>
          {success}
          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && !showModal && (
        <div className={styles.errorMessage}>
          {error}
          <button onClick={loadCategories}>Retry</button>
        </div>
      )}

      {/* Summary */}
      <div className={styles.summaryCard}>
        <div className={styles.summaryIcon}>
          <FolderOpen size={25} />
        </div>

        <div>
          <span>Total Categories</span>
          <h2>{categories.length}</h2>
        </div>
      </div>

      {/* Search */}
      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <Search size={19} />

          <input
            type="text"
            placeholder="Search category name or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button
          className={styles.refreshButton}
          onClick={loadCategories}
          title="Refresh categories"
        >
          <RefreshCw size={18} />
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
            ) : filteredCategories.length === 0 ? (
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
              filteredCategories.map((category, index) => (
                <tr key={category.id}>
                  <td>{index + 1}</td>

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
                          className={styles.editButton}
                          onClick={() => openEditModal(category)}
                          title="Edit category"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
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
