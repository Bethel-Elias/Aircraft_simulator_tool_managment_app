import api from "../utils/api";

const calibrationService = {
  getAll: async (filter = "ALL", search = "", page = 1, limit = 10) => {
    const response = await api.get("/calibration", {
      params: {
        filter,
        search,
        page,
        limit,
      },
    });

    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/calibration/${id}`);
    return response.data;
  },

  getTools: async () => {
    const response = await api.get("/calibration/tools");
    return response.data;
  },

  create: async (data) => {
    const response = await api.post("/calibration", data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/calibration/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/calibration/${id}`);
    return response.data;
  },

  getSummary: async () => {
    const response = await api.get("/calibration/summary");
    return response.data;
  },
};

export default calibrationService;
