// import React, { useCallback, useEffect, useState } from "react";
// import { useNavigate, useParams } from "react-router-dom";
// import {
//   ArrowLeft,
//   Monitor,
//   MapPin,
//   Wrench,
//   RefreshCw,
//   History,
//   CheckCircle2,
//   Clock,
// } from "lucide-react";

// import simulatorService from "../../services/simulatorService";
// import styles from "./SimulatorDetails.module.css";

// // Handle API responses with either { data: [...] } or { data: { data: [...] } }
// const getRows = (response) => {
//   const value = response?.data?.data ?? response?.data;
//   return Array.isArray(value) ? value : [];
// };

// const getRecord = (response) => {
//   return response?.data?.data ?? response?.data ?? null;
// };

// const formatDate = (value) => {
//   if (!value) return "Not recorded";

//   return new Date(value).toLocaleString();
// };

// const formatStatus = (value) => {
//   return String(value || "UNKNOWN")
//     .replaceAll("_", " ")
//     .toLowerCase()
//     .replace(/\b\w/g, (letter) => letter.toUpperCase());
// };

// const SimulatorDetails = () => {
//   const { id } = useParams();
//   const navigate = useNavigate();

//   const [simulator, setSimulator] = useState(null);
//   const [workOrders, setWorkOrders] = useState([]);
//   const [statusHistory, setStatusHistory] = useState([]);

//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const [error, setError] = useState("");

//   // ========================================
//   // FETCH SIMULATOR DETAILS
//   // ========================================

//   const fetchDetails = useCallback(
//     async (showLoader = true) => {
//       try {
//         if (showLoader) {
//           setLoading(true);
//         } else {
//           setRefreshing(true);
//         }

//         setError("");

//         const [simulatorResponse, workOrderResponse, historyResponse] =
//           await Promise.all([
//             simulatorService.getById(id),
//             simulatorService.getWorkOrders(id),
//             simulatorService.getStatusHistory(id),
//           ]);

//         setSimulator(getRecord(simulatorResponse));
//         setWorkOrders(getRows(workOrderResponse));
//         setStatusHistory(getRows(historyResponse));
//       } catch (err) {
//         setError(
//           err.response?.data?.message || "Unable to load simulator details."
//         );
//       } finally {
//         setLoading(false);
//         setRefreshing(false);
//       }
//     },
//     [id]
//   );

//   useEffect(() => {
//     fetchDetails();
//   }, [fetchDetails]);

//   // ========================================
//   // LOADING
//   // ========================================

//   if (loading) {
//     return (
//       <div className={styles.loading}>
//         <RefreshCw size={25} />
//         Loading simulator details...
//       </div>
//     );
//   }

//   // ========================================
//   // ERROR
//   // ========================================

//   if (error || !simulator) {
//     return (
//       <div className={styles.error}>
//         <h3>Simulator unavailable</h3>
//         <p>{error || "Simulator not found."}</p>

//         <button onClick={() => navigate("/simulators")}>
//           Back to Simulators
//         </button>

//         <button onClick={() => fetchDetails()}>Try Again</button>
//       </div>
//     );
//   }

//   // ========================================
//   // RENDER
//   // ========================================

//   return (
//     <div className={styles.page}>
//       {/* PAGE HEADER */}

//       <div className={styles.headerActions}>
//         <button
//           className={styles.backButton}
//           onClick={() => navigate("/simulators")}
//         >
//           <ArrowLeft size={18} />
//           Back to Simulators
//         </button>

//         <button
//           className={styles.refreshButton}
//           onClick={() => fetchDetails(false)}
//           disabled={refreshing}
//         >
//           <RefreshCw size={16} className={refreshing ? styles.spinning : ""} />
//           {refreshing ? "Refreshing..." : "Refresh"}
//         </button>
//       </div>

//       {/* SIMULATOR HEADER */}

//       <div className={styles.header}>
//         <div>
//           <span>SIMULATOR DETAILS</span>

//           <h1>{simulator.name || simulator.simulator_type}</h1>

//           <p>{simulator.simulator_code}</p>
//         </div>

//         <div
//           className={`${styles.status} ${styles[`status${simulator.status}`]}`}
//         >
//           {formatStatus(simulator.status)}
//         </div>
//       </div>

//       {/* SIMULATOR IMAGE AREA */}

//       <div className={styles.imageArea}>
//         <Monitor size={70} />
//         <h2>Flight Simulator</h2>
//       </div>

//       {/* SIMULATOR INFORMATION */}

//       <section className={styles.detailsCard}>
//         <h2>Simulator Information</h2>

//         <div className={styles.detailsGrid}>
//           <div>
//             <span>Simulator Code</span>
//             <strong>{simulator.simulator_code}</strong>
//           </div>

//           <div>
//             <span>Simulator Type</span>
//             <strong>
//               {simulator.aircraft_type || simulator.name || "Not recorded"}
//             </strong>
//           </div>

//           <div>
//             <span>Manufacturer</span>
//             <strong>{simulator.manufacturer || "Not recorded"}</strong>
//           </div>

//           <div>
//             <span>Location</span>
//             <strong>
//               <MapPin size={15} />
//               {simulator.location || "Not assigned"}
//             </strong>
//           </div>

//           <div>
//             <span>Last Maintenance</span>
//             <strong>
//               {simulator.last_maintenance_at
//                 ? new Date(simulator.last_maintenance_at).toLocaleDateString()
//                 : "Not recorded"}
//             </strong>
//           </div>

//           <div>
//             <span>Created</span>
//             <strong>
//               {simulator.created_at
//                 ? new Date(simulator.created_at).toLocaleDateString()
//                 : "Not recorded"}
//             </strong>
//           </div>
//         </div>

//         <div className={styles.description}>
//           <span>Description</span>
//           <p>{simulator.description || "No description available."}</p>
//         </div>
//       </section>

//       {/* WORK ORDERS */}

//       <section className={styles.workOrders}>
//         <div className={styles.sectionHeader}>
//           <div>
//             <Wrench size={20} />
//             <h2>Simulator Work Orders</h2>
//           </div>

//           <span>{workOrders.length} Work Orders</span>
//         </div>

//         {workOrders.length === 0 ? (
//           <div className={styles.noOrders}>
//             No work orders associated with this simulator.
//           </div>
//         ) : (
//           <div className={styles.tableWrapper}>
//             <table>
//               <thead>
//                 <tr>
//                   <th>Work Order</th>
//                   <th>System</th>
//                   <th>Priority</th>
//                   <th>Status</th>
//                   <th>Completed</th>
//                 </tr>
//               </thead>

//               <tbody>
//                 {workOrders.map((order) => (
//                   <tr key={order.id}>
//                     <td>{order.work_order_number}</td>
//                     <td>{order.system_name || "—"}</td>
//                     <td>{formatStatus(order.priority)}</td>
//                     <td>{formatStatus(order.status)}</td>
//                     <td>
//                       {order.completed_at
//                         ? new Date(order.completed_at).toLocaleDateString()
//                         : "—"}
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </section>

//       {/* SIMULATOR STATUS HISTORY */}

//       <section className={styles.historySection}>
//         <div className={styles.sectionHeader}>
//           <div>
//             <History size={20} />
//             <h2>Simulator Status History</h2>
//           </div>

//           <span>{statusHistory.length} Records</span>
//         </div>

//         {statusHistory.length === 0 ? (
//           <div className={styles.noOrders}>
//             <Clock size={20} />
//             No simulator status changes recorded yet.
//           </div>
//         ) : (
//           <div className={styles.historyList}>
//             {statusHistory.map((record) => (
//               <div className={styles.historyItem} key={record.id}>
//                 <div className={styles.historyIcon}>
//                   <CheckCircle2 size={19} />
//                 </div>

//                 <div className={styles.historyContent}>
//                   <div className={styles.historyStatus}>
//                     <span>{formatStatus(record.previous_status)}</span>

//                     <span className={styles.historyArrow}>→</span>

//                     <strong>{formatStatus(record.new_status)}</strong>
//                   </div>

//                   <p>
//                     Changed by:{" "}
//                     <strong>{record.changed_by_name || "Unknown user"}</strong>
//                     {record.employee_id && <> ({record.employee_id})</>}
//                   </p>

//                   <p>{record.reason || "No reason provided."}</p>

//                   <small>{formatDate(record.changed_at)}</small>
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}
//       </section>
//     </div>
//   );
// };

// export default SimulatorDetails;


import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Monitor,
  MapPin,
  Wrench,
  RefreshCw,
  History,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import simulatorService from "../../services/simulatorService";
import styles from "./SimulatorDetails.module.css";

const getRecord = (response) => response?.data?.data ?? response?.data ?? null;

const getRows = (response) => {
  const rows = response?.data ?? [];
  return Array.isArray(rows) ? rows : [];
};

const getPagination = (response) =>
  response?.pagination ?? {
    currentPage: 1,
    pageSize: 10,
    totalRecords: 0,
    totalPages: 1,
  };

const formatDate = (value) => {
  if (!value) return "Not recorded";
  return new Date(value).toLocaleString();
};

const formatStatus = (value) =>
  String(value || "UNKNOWN")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const Pagination = ({
  totalItems,
  currentPage,
  pageSize,
  totalPages,
  onPageChange,
  onPageSizeChange,
}) => {
  const startRecord = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;

  const endRecord = Math.min(currentPage * pageSize, totalItems);

  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const pages = [1];

    if (currentPage > 3) pages.push("start-ellipsis");

    for (
      let page = Math.max(2, currentPage - 1);
      page <= Math.min(totalPages - 1, currentPage + 1);
      page++
    ) {
      pages.push(page);
    }

    if (currentPage < totalPages - 2) pages.push("end-ellipsis");

    pages.push(totalPages);
    return pages;
  };

  return (
    <div className={styles.pagination}>
      <div className={styles.paginationInfo}>
        <span>
          Showing{" "}
          <strong>
            {startRecord}-{endRecord}
          </strong>{" "}
          of <strong>{totalItems}</strong> records
        </span>

        <label>
          Rows per page
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </label>
      </div>

      <div className={styles.paginationControls}>
        <button
          type="button"
          className={styles.pageButton}
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
        >
          <ChevronLeft size={16} />
          <span>Previous</span>
        </button>

        <div className={styles.pageNumbers}>
          {getPageNumbers().map((page) =>
            typeof page === "number" ? (
              <button
                type="button"
                key={page}
                className={`${styles.pageNumber} ${
                  currentPage === page ? styles.activePage : ""
                }`}
                onClick={() => onPageChange(page)}
                aria-current={currentPage === page ? "page" : undefined}
              >
                {page}
              </button>
            ) : (
              <span className={styles.pageEllipsis} key={page}>
                ...
              </span>
            )
          )}
        </div>

        <button
          type="button"
          className={styles.pageButton}
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
        >
          <span>Next</span>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

const SimulatorDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [simulator, setSimulator] = useState(null);
  const [workOrders, setWorkOrders] = useState([]);
  const [statusHistory, setStatusHistory] = useState([]);

  const [workOrderPage, setWorkOrderPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);

  const [workOrderPageSize, setWorkOrderPageSize] = useState(10);
  const [historyPageSize, setHistoryPageSize] = useState(10);

  const [workOrderPagination, setWorkOrderPagination] = useState({
    currentPage: 1,
    pageSize: 10,
    totalRecords: 0,
    totalPages: 1,
  });

  const [historyPagination, setHistoryPagination] = useState({
    currentPage: 1,
    pageSize: 10,
    totalRecords: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [workOrdersLoading, setWorkOrdersLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState("");

  // ========================================
  // FETCH SIMULATOR INFORMATION
  // ========================================

  const fetchSimulator = useCallback(async () => {
    const response = await simulatorService.getById(id);
    setSimulator(getRecord(response));
  }, [id]);

  // ========================================
  // FETCH WORK ORDERS PAGE
  // ========================================

  const fetchWorkOrders = useCallback(
    async (page = workOrderPage, limit = workOrderPageSize) => {
      try {
        setWorkOrdersLoading(true);

        const response = await simulatorService.getWorkOrders(id, page, limit);

        setWorkOrders(getRows(response));
        setWorkOrderPagination(getPagination(response));
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load simulator work orders."
        );
      } finally {
        setWorkOrdersLoading(false);
      }
    },
    [id, workOrderPage, workOrderPageSize]
  );

  // ========================================
  // FETCH STATUS HISTORY PAGE
  // ========================================

  const fetchStatusHistory = useCallback(
    async (page = historyPage, limit = historyPageSize) => {
      try {
        setHistoryLoading(true);

        const response = await simulatorService.getStatusHistory(
          id,
          page,
          limit
        );

        setStatusHistory(getRows(response));
        setHistoryPagination(getPagination(response));
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load simulator status history."
        );
      } finally {
        setHistoryLoading(false);
      }
    },
    [id, historyPage, historyPageSize]
  );

  // ========================================
  // INITIAL LOAD
  // ========================================

  const fetchInitialData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      await fetchSimulator();

      await Promise.all([
        fetchWorkOrders(1, workOrderPageSize),
        fetchStatusHistory(1, historyPageSize),
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load simulator details."
      );
    } finally {
      setLoading(false);
    }
  }, [
    fetchSimulator,
    fetchWorkOrders,
    fetchStatusHistory,
    workOrderPageSize,
    historyPageSize,
  ]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // ========================================
  // REFRESH
  // ========================================

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      setError("");

      await fetchSimulator();

      await Promise.all([
        fetchWorkOrders(workOrderPage, workOrderPageSize),
        fetchStatusHistory(historyPage, historyPageSize),
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to refresh simulator details."
      );
    } finally {
      setRefreshing(false);
    }
  };

  // ========================================
  // PAGE CHANGES
  // ========================================

  const handleWorkOrderPageChange = (page) => {
    setWorkOrderPage(page);
    fetchWorkOrders(page, workOrderPageSize);
  };

  const handleHistoryPageChange = (page) => {
    setHistoryPage(page);
    fetchStatusHistory(page, historyPageSize);
  };

  const handleWorkOrderPageSizeChange = (size) => {
    setWorkOrderPageSize(size);
    setWorkOrderPage(1);
    fetchWorkOrders(1, size);
  };

  const handleHistoryPageSizeChange = (size) => {
    setHistoryPageSize(size);
    setHistoryPage(1);
    fetchStatusHistory(1, size);
  };

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <div className={styles.loading}>
        <RefreshCw size={25} />
        Loading simulator details...
      </div>
    );
  }

  // ========================================
  // ERROR
  // ========================================

  if (error || !simulator) {
    return (
      <div className={styles.error}>
        <h3>Simulator unavailable</h3>
        <p>{error || "Simulator not found."}</p>

        <button onClick={() => navigate("/simulators")}>
          Back to Simulators
        </button>

        <button onClick={fetchInitialData}>Try Again</button>
      </div>
    );
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className={styles.page}>
      <div className={styles.headerActions}>
        <button
          className={styles.backButton}
          onClick={() => navigate("/simulators")}
        >
          <ArrowLeft size={18} />
          Back to Simulators
        </button>

        <button
          className={styles.refreshButton}
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw size={16} className={refreshing ? styles.spinning : ""} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className={styles.header}>
        <div>
          <span>SIMULATOR DETAILS</span>
          <h1>{simulator.name || simulator.simulator_type}</h1>
          <p>{simulator.simulator_code}</p>
        </div>

        <div
          className={`${styles.status} ${styles[`status${simulator.status}`]}`}
        >
          {formatStatus(simulator.status)}
        </div>
      </div>

      <div className={styles.imageArea}>
        <Monitor size={70} />
        <h2>Flight Simulator</h2>
      </div>

      <section className={styles.detailsCard}>
        <h2>Simulator Information</h2>

        <div className={styles.detailsGrid}>
          <div>
            <span>Simulator Code</span>
            <strong>{simulator.simulator_code}</strong>
          </div>

          <div>
            <span>Simulator Type</span>
            <strong>
              {simulator.aircraft_type || simulator.name || "Not recorded"}
            </strong>
          </div>

          <div>
            <span>Manufacturer</span>
            <strong>{simulator.manufacturer || "Not recorded"}</strong>
          </div>

          <div>
            <span>Location</span>
            <strong>
              <MapPin size={15} />
              {simulator.location || "Not assigned"}
            </strong>
          </div>

          <div>
            <span>Last Maintenance</span>
            <strong>
              {simulator.last_maintenance_at
                ? new Date(simulator.last_maintenance_at).toLocaleDateString()
                : "Not recorded"}
            </strong>
          </div>

          <div>
            <span>Created</span>
            <strong>
              {simulator.created_at
                ? new Date(simulator.created_at).toLocaleDateString()
                : "Not recorded"}
            </strong>
          </div>
        </div>

        <div className={styles.description}>
          <span>Description</span>
          <p>{simulator.description || "No description available."}</p>
        </div>
      </section>

      {/* WORK ORDERS */}

      <section className={styles.workOrders}>
        <div className={styles.sectionHeader}>
          <div>
            <Wrench size={20} />
            <h2>Simulator Work Orders</h2>
          </div>

          <span>{workOrderPagination.totalRecords} Work Orders</span>
        </div>

        {workOrdersLoading ? (
          <div className={styles.noOrders}>
            <RefreshCw size={18} className={styles.spinning} />
            Loading work orders...
          </div>
        ) : workOrders.length === 0 ? (
          <div className={styles.noOrders}>
            No work orders associated with this simulator.
          </div>
        ) : (
          <>
            <div className={styles.tableWrapper}>
              <table>
                <thead>
                  <tr>
                    <th>Work Order</th>
                    <th>System</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Completed</th>
                  </tr>
                </thead>

                <tbody>
                  {workOrders.map((order) => (
                    <tr key={order.id}>
                      <td>{order.work_order_number}</td>
                      <td>{order.system_name || "—"}</td>
                      <td>{formatStatus(order.priority)}</td>
                      <td>{formatStatus(order.status)}</td>
                      <td>
                        {order.completed_at
                          ? new Date(order.completed_at).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              totalItems={workOrderPagination.totalRecords}
              currentPage={workOrderPage}
              pageSize={workOrderPageSize}
              totalPages={workOrderPagination.totalPages}
              onPageChange={handleWorkOrderPageChange}
              onPageSizeChange={handleWorkOrderPageSizeChange}
            />
          </>
        )}
      </section>

      {/* STATUS HISTORY */}

      <section className={styles.historySection}>
        <div className={styles.sectionHeader}>
          <div>
            <History size={20} />
            <h2>Simulator Status History</h2>
          </div>

          <span>{historyPagination.totalRecords} Records</span>
        </div>

        {historyLoading ? (
          <div className={styles.noOrders}>
            <RefreshCw size={18} className={styles.spinning} />
            Loading status history...
          </div>
        ) : statusHistory.length === 0 ? (
          <div className={styles.noOrders}>
            <Clock size={20} />
            No simulator status changes recorded yet.
          </div>
        ) : (
          <>
            <div className={styles.historyList}>
              {statusHistory.map((record) => (
                <div className={styles.historyItem} key={record.id}>
                  <div className={styles.historyIcon}>
                    <CheckCircle2 size={19} />
                  </div>

                  <div className={styles.historyContent}>
                    <div className={styles.historyStatus}>
                      <span>{formatStatus(record.previous_status)}</span>
                      <span className={styles.historyArrow}>→</span>
                      <strong>{formatStatus(record.new_status)}</strong>
                    </div>

                    <p>
                      Changed by:{" "}
                      <strong>
                        {record.changed_by_name || "Unknown user"}
                      </strong>
                      {record.employee_id && <> ({record.employee_id})</>}
                    </p>

                    <p>{record.reason || "No reason provided."}</p>

                    <small>{formatDate(record.changed_at)}</small>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              totalItems={historyPagination.totalRecords}
              currentPage={historyPage}
              pageSize={historyPageSize}
              totalPages={historyPagination.totalPages}
              onPageChange={handleHistoryPageChange}
              onPageSizeChange={handleHistoryPageSizeChange}
            />
          </>
        )}
      </section>
    </div>
  );
};

export default SimulatorDetails;
