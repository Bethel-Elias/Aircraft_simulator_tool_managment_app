import api from "../utils/api";

const workOrderService = {
  // Get paginated work orders.
  getAll: async (
    page = 1,
    limit = 10,
    search = "",
    simulatorId = "ALL",
    status = "ALL"
  ) => {
    const response = await api.get("/work-orders", {
      params: {
        page,
        limit,
        search,
        simulatorId,
        status,
      },
    });

    return response.data;
  },

  // Get all simulators.
  getSimulators: async () => {
    const response = await api.get("/simulators");
    return response.data;
  },

  // Get users.
  getUsers: async () => {
    const response = await api.get("/users");
    return response.data;
  },

  // Create work order.
  create: async (payload) => {
    const response = await api.post("/work-orders", payload);
    return response.data;
  },

  // Update work order.
  update: async (id, payload) => {
    const response = await api.put(`/work-orders/${id}`, payload);
    return response.data;
  },

  // Update work order status.
  updateStatus: async (id, status) => {
    const response = await api.patch(`/work-orders/${id}/status`, {
      status,
    });

    return response.data;
  },

  // Assign technicians.
  assignTechnicians: async (id, technician_ids) => {
    const response = await api.post(`/work-orders/${id}/assign`, {
      technician_ids,
    });

    return response.data;
  },

  // Delete work order.
  delete: async (id) => {
    const response = await api.delete(`/work-orders/${id}`);
    return response.data;
  },
};

export default workOrderService;