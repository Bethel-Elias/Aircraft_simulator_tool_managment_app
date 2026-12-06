import api from "../utils/api";

const simulatorService = {
  getAll: async () => {
    const response = await api.get("/simulators");
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/simulators/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post("/simulators", data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/simulators/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/simulators/${id}`);
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await api.patch(`/simulators/${id}/status`, { status });
    return response.data;
  },

  getWorkOrders: async (id) => {
    const response = await api.get(`/simulators/${id}/work-orders`);
    return response.data;
  },

  // getStatusHistory: (id) => api.get(`/simulators/${id}/status-history`),
  getStatusHistory: async (id) => {
    const response = await api.get(`/simulators/${id}/status-history`);
    return response.data;
  },
};

export default simulatorService;
