import api from "../utils/api";

const workOrderService = {
  // Get all work orders
  getAll: async () => {
    const response = await api.get("/work-orders");
    return response.data;
  },

  // Get all simulators
  getSimulators: async () => {
    const response = await api.get("/simulators");
    return response.data;
  },

  // Get users (technicians are filtered in the component)
  getUsers: async () => {
    const response = await api.get("/users");
    return response.data;
  },

  // Create work order
  create: async (payload) => {
    const response = await api.post("/work-orders", payload);
    return response.data;
  },

  // Update work order
  update: async (id, payload) => {
    const response = await api.put(`/work-orders/${id}`, payload);
    return response.data;
  },

  // Update work order status
  updateStatus: async (id, status) => {
    const response = await api.patch(`/work-orders/${id}/status`, { status });

    return response.data;
  },

  // Assign technicians
  assignTechnicians: async (id, technician_ids) => {
    const response = await api.post(`/work-orders/${id}/assign`, {
      technician_ids,
    });

    return response.data;
  },

  // Delete work order
  delete: async (id) => {
    const response = await api.delete(`/work-orders/${id}`);
    return response.data;
  },

};


export default workOrderService;
