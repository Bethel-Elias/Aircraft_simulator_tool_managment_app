import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";

import toolService from "../../services/toolService";
import categoryService from "../../services/categoryService";

import styles from "./AddTool.module.css";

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

export default function AddTool() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const response = await categoryService.getCategories();
        setCategories(response.data || []);
      } catch {
        setError("Unable to load tool categories.");
      }
    };

    loadCategories();
  }, []);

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

    if (!form.tool_id.trim() || !form.tool_name.trim()) {
      setError("Tool ID and tool name are required.");
      return;
    }

    try {
      setLoading(true);

      await toolService.createTool({
        ...form,
        category_id: form.category_id || null,
        purchase_date: form.purchase_date || null,
      });

      navigate("/tools");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create tool.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.backButton}
          onClick={() => navigate("/tools")}
        >
          <ArrowLeft size={18} /> Back to Inventory
        </button>

        <h1>Add New Tool</h1>
        <p>Register a new tool in the workshop inventory.</p>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.grid}>
          <label>
            Tool ID *
            <input
              name="tool_id"
              value={form.tool_id}
              onChange={handleChange}
              placeholder="Tool ID"
              required
            />
          </label>

          <label>
            Tool Name *
            <input
              name="tool_name"
              value={form.tool_name}
              onChange={handleChange}
              placeholder="eg. Digital Multimeter"
              required
            />
          </label>

          <label>
            Part Number
            <input
              name="part_number"
              value={form.part_number}
              onChange={handleChange}
              placeholder="Part number"
            />
          </label>

          <label>
            Serial Number
            <input
              name="serial_number"
              value={form.serial_number}
              onChange={handleChange}
              placeholder="Serial number"
            />
          </label>

          <label>
            Category
            <select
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
          </label>

          <label>
            Manufacturer
            <input
              name="manufacturer"
              value={form.manufacturer}
              onChange={handleChange}
              placeholder="eg. Fluke"
            />
          </label>

          <label>
            Location
            <input
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="eg. Simulator Workshop A"
            />
          </label>

          <label>
            Condition
            <select
              name="condition_status"
              value={form.condition_status}
              onChange={handleChange}
            >
              <option value="SERVICEABLE">Serviceable</option>
              <option value="DAMAGED">Damaged</option>
              <option value="UNSERVICEABLE">Unserviceable</option>
            </select>
          </label>

          <label>
            Purchase Date
            <input
              type="date"
              name="purchase_date"
              value={form.purchase_date}
              onChange={handleChange}
            />
          </label>
        </div>

        <label className={styles.notes}>
          Notes
          <textarea
            name="notes"
            value={form.notes}
            onChange={handleChange}
            placeholder="Additional tool information..."
            rows="4"
          />
        </label>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={() => navigate("/tools")}
          >
            Cancel
          </button>

          <button
            type="submit"
            className={styles.saveButton}
            disabled={loading}
          >
            <Save size={17} />
            {loading ? "Saving..." : "Save Tool"}
          </button>
        </div>
      </form>
    </div>
  );
}
