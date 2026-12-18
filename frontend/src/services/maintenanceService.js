import api from "../utils/api";

const maintenanceService = {
  // Get paginated maintenance records
  getAll: async (params = {}) => {
    const response = await api.get("/maintenance", {
      params,
    });

    return response;
  },

  // Get maintenance records by ID
  getById: async (id) => {
    const response = await api.get(`/maintenance/${id}`);
    return response;
  },

  // Create maintenance record
  create: async (data) => {
    const response = await api.post("/maintenance", data);
    return response;
  },

  // Update maintenance record
  update: async (id, data) => {
    const response = await api.put(`/maintenance/${id}`, data);
    return response;
  },

  // Update maintenance status
  updateStatus: async (id, status) => {
    const response = await api.patch(`/maintenance/${id}/status`, {
      status,
    });
    return response;
  },

  // Assign technician
  assignTechnician: async (id, technician_id) => {
    const response = await api.patch(`/maintenance/${id}/assign`, {
      technician_id,
    });
    return response;
  },

  // Complete maintenance
  complete: async (id, resolution_notes) => {
    const response = await api.post(`/maintenance/${id}/complete`, {
      resolution_notes,
    });
    return response;
  },

  // Delete maintenance record
  deleteRecord: async (id) => {
    const response = await api.delete(`/maintenance/${id}`);
    return response;
  },
};

export default maintenanceService;
