import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";

import toolService from "../../services/toolService";
import categoryService from "../../services/categoryService";

import styles from "./EditTool.module.css";

const initialForm = {
  tool_id: "",
  tool_name: "",
  part_number: "",
  serial_number: "",
  category_id: "",
  manufacturer: "",
  location: "",
  condition_status: "SERVICEABLE",
  purchase_date: "",
  notes: "",
};

function EditTool() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const [toolResponse, categoryResponse] = await Promise.all([
          toolService.getTool(id),
          categoryService.getCategories(),
        ]);

        if (!toolResponse?.data) {
          throw new Error("Tool information could not be found.");
        }

        const tool = toolResponse.data;

        setForm({
          tool_id: tool.tool_id || "",
          tool_name: tool.tool_name || "",
          part_number: tool.part_number || "",
          serial_number: tool.serial_number || "",
          category_id: tool.category_id ? String(tool.category_id) : "",
          manufacturer: tool.manufacturer || "",
          location: tool.location || "",
          condition_status: tool.condition_status || "SERVICEABLE",
          purchase_date: tool.purchase_date
            ? String(tool.purchase_date).slice(0, 10)
            : "",
          notes: tool.notes || "",
        });

        setCategories(categoryResponse?.data || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load tool information."
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.tool_id.trim() || !form.tool_name.trim()) {
      setError("Tool ID and tool name are required.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await toolService.updateTool(id, {
        ...form,
        tool_id: form.tool_id.trim(),
        tool_name: form.tool_name.trim(),
        category_id: form.category_id || null,
        purchase_date: form.purchase_date || null,
      });

      setSuccess("Tool updated successfully.");

      setTimeout(() => {
        navigate("/tools");
      }, 1000);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update tool. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className={styles.page}>Loading tool information...</div>;
  }

  if (error && !form.tool_id) {
    return (
      <div className={styles.page}>
        <p className={styles.error}>{error}</p>
        <button type="button" onClick={() => navigate("/tools")}>
          Back to Tools
        </button>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <button
          type="button"
          className={styles.backButton}
          onClick={() => navigate("/tools")}
        >
          <ArrowLeft size={18} />
          Back to Tools
        </button>

        <h2>Edit Tool</h2>
        <p>Update the tool information below.</p>
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {success && <p className={styles.success}>{success}</p>}

      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.formGrid}>
          <div className={styles.formGroup}>
            <label htmlFor="tool_id">Tool ID *</label>
            <input
              id="tool_id"
              name="tool_id"
              value={form.tool_id}
              onChange={handleChange}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="tool_name">Tool Name *</label>
            <input
              id="tool_name"
              name="tool_name"
              value={form.tool_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="part_number">Part Number</label>
            <input
              id="part_number"
              name="part_number"
              value={form.part_number}
              onChange={handleChange}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="serial_number">Serial Number</label>
            <input
              id="serial_number"
              name="serial_number"
              value={form.serial_number}
              onChange={handleChange}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="category_id">Category</label>
            <select
              id="category_id"
              name="category_id"
              value={form.category_id}
              onChange={handleChange}
            >
              <option value="">Select Category</option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="manufacturer">Manufacturer</label>
            <input
              id="manufacturer"
              name="manufacturer"
              value={form.manufacturer}
              onChange={handleChange}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="location">Location</label>
            <input
              id="location"
              name="location"
              value={form.location}
              onChange={handleChange}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="condition_status">Condition</label>
            <select
              id="condition_status"
              name="condition_status"
              value={form.condition_status}
              onChange={handleChange}
            >
              <option value="SERVICEABLE">Serviceable</option>
              <option value="DAMAGED">Damaged</option>
              <option value="UNSERVICEABLE">Unserviceable</option>
            </select>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="purchase_date">Purchase Date</label>
            <input
              id="purchase_date"
              type="date"
              name="purchase_date"
              value={form.purchase_date}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="notes">Notes</label>
          <textarea
            id="notes"
            name="notes"
            rows="4"
            value={form.notes}
            onChange={handleChange}
            placeholder="Enter additional tool information..."
          />
        </div>

        <div className={styles.formActions}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={() => navigate("/tools")}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className={styles.submitButton}
            disabled={saving}
          >
            <Save size={18} />
            {saving ? "Saving..." : "Update Tool"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EditTool;
