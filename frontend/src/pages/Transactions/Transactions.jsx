import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Plus,
  ArrowLeftRight,
  PackageCheck,
  PackageX,
  Wrench,
  X,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from "lucide-react";

import api from "../../utils/api";
import transactionService from "../../services/transactionService";
import { useAuth } from "../../context/AuthContext";

import styles from "./Transactions.module.css";

const PAGE_SIZE = 10;

const ACTIONS = [
  { value: "ISSUE", label: "Issue Tool", icon: PackageCheck },
  { value: "RETURN", label: "Return Tool", icon: CheckCircle2 },
  { value: "TRANSFER", label: "Transfer Tool", icon: ArrowLeftRight },
  { value: "MISSING", label: "Report Missing", icon: PackageX },
  { value: "DAMAGED", label: "Report Damaged", icon: Wrench },
];

const CONDITIONS = ["SERVICEABLE", "DAMAGED", "UNSERVICEABLE"];

const getArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.rows)) return response.rows;
  return [];
};

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.response?.data?.error ||
  error.message ||
  "Something went wrong.";

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleString();
};

const getStatusClass = (type) => {
  switch (type) {
    case "ISSUE":
      return styles.issued;
    case "RETURN":
      return styles.returned;
    case "TRANSFER":
      return styles.transferred;
    case "MISSING":
      return styles.missing;
    case "DAMAGED":
      return styles.damaged;
    default:
      return "";
  }
};

const Transactions = () => {
  const { user } = useAuth();

  const [transactions, setTransactions] = useState([]);
  const [tools, setTools] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [simulators, setSimulators] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const [activeAction, setActiveAction] = useState(null);

  const [form, setForm] = useState({
    transaction_id: "",
    tool_id: "",
    technician_id: "",
    simulator_id: "",
    expected_return: "",
    condition_after: "SERVICEABLE",
    to_location: "",
    comments: "",
  });

  const loadTransactions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await transactionService.getAll();
      setTransactions(getArray(response));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFormData = useCallback(async () => {
    try {
      const [toolsResponse, usersResponse, simulatorsResponse] =
        await Promise.all([
          api.get("/tools"),
          api.get("/users"),
          api.get("/simulators"),
        ]);

      setTools(getArray(toolsResponse.data));

      const users = getArray(usersResponse.data);

      setTechnicians(
        users.filter(
          (item) => item.role === "TECHNICIAN" && item.status === "ACTIVE"
        )
      );

      setSimulators(getArray(simulatorsResponse.data));
    } catch (err) {
      // The history can still be viewed if a dropdown endpoint is unavailable.
      console.error("Failed to load transaction form data:", err);
    }
  }, []);

  useEffect(() => {
    loadTransactions();
    loadFormData();
  }, [loadTransactions, loadFormData]);

  const resetForm = () => {
    setForm({
      transaction_id: "",
      tool_id: "",
      technician_id: "",
      simulator_id: "",
      expected_return: "",
      condition_after: "SERVICEABLE",
      to_location: "",
      comments: "",
    });
  };

  const openAction = (action) => {
    setError("");
    setSuccess("");
    resetForm();
    setActiveAction(action);
  };

  const closeModal = () => {
    if (submitting) return;
    setActiveAction(null);
    resetForm();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const availableTools = useMemo(
    () =>
      tools.filter(
        (tool) =>
          tool.status === "AVAILABLE" && tool.condition_status === "SERVICEABLE"
      ),
    [tools]
  );

  const openIssueTransactions = useMemo(
    () =>
      transactions.filter(
        (transaction) =>
          transaction.transaction_type === "ISSUE" && !transaction.return_date
      ),
    [transactions]
  );

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!activeAction) return;

    setError("");
    setSuccess("");

    try {
      setSubmitting(true);

      let payload = {};

      switch (activeAction) {
        case "ISSUE":
          if (!form.tool_id || !form.technician_id || !form.expected_return) {
            throw new Error(
              "Select a tool, technician, and expected return date."
            );
          }

          payload = {
            tool_id: Number(form.tool_id),
            technician_id: Number(form.technician_id),
            simulator_id: form.simulator_id ? Number(form.simulator_id) : null,
            expected_return: form.expected_return,
            comments: form.comments.trim(),
          };

          await transactionService.issue(payload);
          break;

        case "RETURN":
          if (!form.transaction_id) {
            throw new Error("Select an issued transaction.");
          }

          payload = {
            transaction_id: Number(form.transaction_id),
            condition_after: form.condition_after,
            comments: form.comments.trim(),
          };

          await transactionService.returnTool(payload);
          break;

        case "TRANSFER":
          if (!form.tool_id || !form.to_location.trim()) {
            throw new Error("Select a tool and enter the destination.");
          }

          payload = {
            tool_id: Number(form.tool_id),
            to_location: form.to_location.trim(),
            comments: form.comments.trim(),
          };

          await transactionService.transfer(payload);
          break;

        case "MISSING":
          if (!form.tool_id) {
            throw new Error("Select the missing tool.");
          }

          payload = {
            tool_id: Number(form.tool_id),
            comments: form.comments.trim(),
          };

          await transactionService.reportMissing(payload);
          break;

        case "DAMAGED":
          if (!form.tool_id) {
            throw new Error("Select the damaged tool.");
          }

          payload = {
            tool_id: Number(form.tool_id),
            condition_after: "DAMAGED",
            comments: form.comments.trim(),
          };

          await transactionService.reportDamaged(payload);
          break;

        default:
          throw new Error("Invalid transaction action.");
      }

      setSuccess("Transaction completed successfully.");
      setActiveAction(null);
      resetForm();

      await Promise.all([loadTransactions(), loadFormData()]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTransactions = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      const matchesType =
        typeFilter === "ALL" || transaction.transaction_type === typeFilter;

      const searchableText = [
        transaction.tool_code,
        transaction.tool_name,
        transaction.technician_name,
        transaction.reporter_name,
        transaction.simulator_code,
        transaction.transaction_type,
        transaction.from_location,
        transaction.to_location,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesType && searchableText.includes(searchValue);
    });
  }, [transactions, search, typeFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / PAGE_SIZE)
  );

  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;

    return filteredTransactions.slice(start, start + PAGE_SIZE);
  }, [filteredTransactions, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter]);

  const stats = useMemo(() => {
    return {
      total: transactions.length,
      issued: transactions.filter(
        (item) => item.transaction_type === "ISSUE" && !item.return_date
      ).length,
      missing: transactions.filter(
        (item) => item.transaction_type === "MISSING"
      ).length,
      damaged: transactions.filter(
        (item) => item.transaction_type === "DAMAGED"
      ).length,
    };
  }, [transactions]);

  const selectedAction = ACTIONS.find((item) => item.value === activeAction);

  const toolOptions = activeAction === "ISSUE" ? availableTools : tools;

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Tool Transactions</h1>
          <p>Manage tool issues, returns, transfers, and reports.</p>
        </div>

        <button
          type="button"
          className={styles.primaryButton}
          onClick={() => openAction("ISSUE")}
        >
          <Plus size={18} />
          New Transaction
        </button>
      </div>

      {error && !activeAction && (
        <div className={styles.alertError}>
          <AlertTriangle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className={styles.alertSuccess}>
          <CheckCircle2 size={18} />
          {success}
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <ClipboardList size={21} />
          </div>
          <div>
            <span>Total Transactions</span>
            <strong>{stats.total}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.blueIcon}`}>
            <Clock size={21} />
          </div>
          <div>
            <span>Currently Issued</span>
            <strong>{stats.issued}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.redIcon}`}>
            <PackageX size={21} />
          </div>
          <div>
            <span>Missing Reports</span>
            <strong>{stats.missing}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.orangeIcon}`}>
            <Wrench size={21} />
          </div>
          <div>
            <span>Damaged Reports</span>
            <strong>{stats.damaged}</strong>
          </div>
        </div>
      </div>

      <section className={styles.historyCard}>
        <div className={styles.historyHeader}>
          <div>
            <h2>Transaction History</h2>
            <p>View and search all tool transaction records.</p>
          </div>

          <button
            type="button"
            className={styles.refreshButton}
            onClick={loadTransactions}
            disabled={loading}
            title="Refresh transactions"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.searchBox}>
            <Search size={18} />
            <input
              type="text"
              placeholder="Search tool, technician, simulator..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            className={styles.filterSelect}
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="ALL">All Transactions</option>
            <option value="ISSUE">Issue</option>
            <option value="TRANSFER">Transfer</option>
            <option value="MISSING">Missing</option>
            <option value="DAMAGED">Damaged</option>
          </select>
        </div>

        <div className={styles.actionButtons}>
          {ACTIONS.map((action) => {
            const Icon = action.icon;

            return (
              <button
                type="button"
                key={action.value}
                className={styles.secondaryButton}
                onClick={() => openAction(action.value)}
              >
                <Icon size={16} />
                {action.label}
              </button>
            );
          })}
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Tool</th>
                <th>Technician</th>
                <th>Simulator</th>
                <th>Type</th>
                <th>Issue Date</th>
                <th>Expected Return</th>
                <th>Return Date</th>
                <th>Location</th>
                <th>Reported By</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10" className={styles.emptyState}>
                    Loading transactions...
                  </td>
                </tr>
              ) : paginatedTransactions.length === 0 ? (
                <tr>
                  <td colSpan="10" className={styles.emptyState}>
                    No transactions found.
                  </td>
                </tr>
              ) : (
                paginatedTransactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>#{transaction.id}</td>

                    <td>
                      <div className={styles.toolCell}>
                        <strong>{transaction.tool_code || "—"}</strong>
                        <span>{transaction.tool_name || "—"}</span>
                      </div>
                    </td>

                    <td>{transaction.technician_name || "—"}</td>

                    <td>{transaction.simulator_code || "—"}</td>

                    <td>
                      <span
                        className={`${styles.typeBadge} ${getStatusClass(
                          transaction.transaction_type
                        )}`}
                      >
                        {transaction.transaction_type}
                      </span>
                    </td>

                    <td>
                      {formatDate(
                        transaction.issue_date || transaction.created_at
                      )}
                    </td>

                    <td>{formatDate(transaction.expected_return)}</td>

                    <td>{formatDate(transaction.return_date)}</td>

                    <td>
                      {transaction.to_location ||
                        transaction.from_location ||
                        "—"}
                    </td>

                    <td>{transaction.reporter_name || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.pagination}>
          <span>
            Showing{" "}
            {filteredTransactions.length === 0
              ? 0
              : (currentPage - 1) * PAGE_SIZE + 1}
            {"–"}
            {Math.min(
              currentPage * PAGE_SIZE,
              filteredTransactions.length
            )} of {filteredTransactions.length}
          </span>

          <div className={styles.paginationControls}>
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((page) => page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>

            <span>
              {currentPage} / {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((page) => page + 1)}
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {activeAction && (
        <div className={styles.modalOverlay} onMouseDown={closeModal}>
          <div
            className={styles.modal}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h2>{selectedAction?.label}</h2>
                <p>Enter the transaction details below.</p>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={closeModal}
                disabled={submitting}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
              {error && (
                <div className={styles.alertError}>
                  <AlertTriangle size={17} />
                  {error}
                </div>
              )}

              {activeAction === "ISSUE" && (
                <>
                  <div className={styles.formGroup}>
                    <label htmlFor="issue-tool">Available Tool *</label>
                    <select
                      id="issue-tool"
                      name="tool_id"
                      value={form.tool_id}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select tool</option>
                      {toolOptions.map((tool) => (
                        <option key={tool.id} value={tool.id}>
                          {tool.tool_id} - {tool.tool_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="technician">Assign Technician *</label>
                    <select
                      id="technician"
                      name="technician_id"
                      value={form.technician_id}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select technician</option>
                      {technicians.map((technician) => (
                        <option key={technician.id} value={technician.id}>
                          {technician.full_name} ({technician.employee_id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="simulator">Simulator</label>
                    <select
                      id="simulator"
                      name="simulator_id"
                      value={form.simulator_id}
                      onChange={handleChange}
                    >
                      <option value="">No simulator selected</option>
                      {simulators.map((simulator) => (
                        <option key={simulator.id} value={simulator.id}>
                          {simulator.simulator_code} -{" "}
                          {simulator.simulator_type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="expected-return">
                      Expected Return Date *
                    </label>
                    <input
                      id="expected-return"
                      type="datetime-local"
                      name="expected_return"
                      value={form.expected_return}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </>
              )}

              {activeAction === "RETURN" && (
                <>
                  <div className={styles.formGroup}>
                    <label htmlFor="issue-transaction">
                      Issued Tool Transaction *
                    </label>
                    <select
                      id="issue-transaction"
                      name="transaction_id"
                      value={form.transaction_id}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select issued transaction</option>
                      {openIssueTransactions.map((transaction) => (
                        <option key={transaction.id} value={transaction.id}>
                          #{transaction.id} - {transaction.tool_code} -{" "}
                          {transaction.tool_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="condition-after">
                      Condition After Return *
                    </label>
                    <select
                      id="condition-after"
                      name="condition_after"
                      value={form.condition_after}
                      onChange={handleChange}
                      required
                    >
                      {CONDITIONS.map((condition) => (
                        <option key={condition} value={condition}>
                          {condition}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {activeAction === "TRANSFER" && (
                <>
                  <div className={styles.formGroup}>
                    <label htmlFor="transfer-tool">Tool *</label>
                    <select
                      id="transfer-tool"
                      name="tool_id"
                      value={form.tool_id}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select tool</option>
                      {tools
                        .filter((tool) => tool.status === "AVAILABLE")
                        .map((tool) => (
                          <option key={tool.id} value={tool.id}>
                            {tool.tool_id} - {tool.tool_name}
                            {tool.location ? ` (${tool.location})` : ""}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="destination">Destination *</label>
                    <input
                      id="destination"
                      type="text"
                      name="to_location"
                      value={form.to_location}
                      onChange={handleChange}
                      placeholder="Enter destination location"
                      required
                    />
                  </div>
                </>
              )}

              {activeAction === "MISSING" && (
                <div className={styles.formGroup}>
                  <label htmlFor="missing-tool">Missing Tool *</label>
                  <select
                    id="missing-tool"
                    name="tool_id"
                    value={form.tool_id}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select tool</option>
                    {tools
                      .filter(
                        (tool) =>
                          tool.status !== "MISSING" &&
                          tool.status !== "SCRAPPED"
                      )
                      .map((tool) => (
                        <option key={tool.id} value={tool.id}>
                          {tool.tool_id} - {tool.tool_name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {activeAction === "DAMAGED" && (
                <div className={styles.formGroup}>
                  <label htmlFor="damaged-tool">Damaged Tool *</label>
                  <select
                    id="damaged-tool"
                    name="tool_id"
                    value={form.tool_id}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select tool</option>
                    {tools
                      .filter(
                        (tool) =>
                          tool.status !== "MISSING" &&
                          tool.status !== "SCRAPPED"
                      )
                      .map((tool) => (
                        <option key={tool.id} value={tool.id}>
                          {tool.tool_id} - {tool.tool_name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className={styles.formGroup}>
                <label htmlFor="comments">Comments</label>
                <textarea
                  id="comments"
                  name="comments"
                  value={form.comments}
                  onChange={handleChange}
                  placeholder="Add transaction notes..."
                  rows={3}
                />
              </div>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={closeModal}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={submitting}
                >
                  {submitting ? "Processing..." : "Submit Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transactions;
