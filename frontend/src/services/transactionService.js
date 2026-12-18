import api from "../utils/api";

const transactionService = {
  getAll: async (params = {}) => {
    const response = await api.get("/transactions", {
      params,
    });

    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/transactions/${id}`);
    return response.data;
  },

  issue: async (data) => {
    const response = await api.post("/transactions/issue", data);
    return response.data;
  },

  returnTool: async (data) => {
    const response = await api.post("/transactions/return", data);
    return response.data;
  },

  transfer: async (data) => {
    const response = await api.post("/transactions/transfer", data);
    return response.data;
  },

  reportMissing: async (data) => {
    const response = await api.post("/transactions/missing", data);
    return response.data;
  },

  reportDamaged: async (data) => {
    const response = await api.post("/transactions/damaged", data);
    return response.data;
  },
};

export default transactionService;
