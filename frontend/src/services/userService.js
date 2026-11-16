import api from "../utils/api";

// GET /users?page=1&limit=20
export const getUsers = async (page = 1, limit = 20) => {
  const response = await api.get("/users", {
    params: { page, limit },
  });

  return response.data;
};

// GET /users/:id
export const getUserById = async (id) => {
  const response = await api.get(`/users/${id}`);

  return response.data;
};

// POST /users
export const createUser = async (userData) => {
  const response = await api.post("/users", userData);

  return response.data;
};

// PUT /users/:id
export const updateUser = async (id, userData) => {
  const response = await api.put(`/users/${id}`, userData);

  return response.data;
};

// DELETE /users/:id
export const deactivateUser = async (id) => {
  const response = await api.delete(`/users/${id}`);

  return response.data;
};

// PATCH /users/:id/status
export const updateUserStatus = async (id, status) => {
  const response = await api.patch(`/users/${id}/status`, {
    status,
  });

  return response.data;
};
