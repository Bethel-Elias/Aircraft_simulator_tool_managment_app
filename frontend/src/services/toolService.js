import api from "../utils/api";

const toolService = {
  getTools: async (params = {}) => {
    const response = await api.get("/tools", { params });
    return response.data;
  },

  getTool: async (id) => {
    const response = await api.get(`/tools/${id}`);
    return response.data;
  },

  createTool: async (data) => {
    const response = await api.post("/tools", data);
    return response.data;
  },

  updateTool: async (id, data) => {
    const response = await api.put(`/tools/${id}`, data);
    return response.data;
  },

  deleteTool: async (id) => {
    const response = await api.delete(`/tools/${id}`);
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await api.patch(`/tools/${id}/status`, { status });

    return response.data;
  },

  getHistory: async (id) => {
    const response = await api.get(`/tools/${id}/history`);
    return response.data;
  },

  getCalibration: async (id) => {
    const response = await api.get(`/tools/${id}/calibration`);
    return response.data;
  },
};

export default toolService;
