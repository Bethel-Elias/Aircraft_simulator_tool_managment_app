import api from "../utils/api";

const categoryService = {
  getCategories: async (page = 1, limit = 10, search = "") => {
    const response = await api.get("/categories", {
      params: { page, limit, search },
    });

    return response.data;
  },

  createCategory: async (data) => {
    const response = await api.post("/categories", data);
    return response.data;
  },

  updateCategory: async (id, data) => {
    const response = await api.put(`/categories/${id}`, data);
    return response.data;
  },

  deleteCategory: async (id) => {
    const response = await api.delete(`/categories/${id}`);
    return response.data;
  },
};

export default categoryService;
