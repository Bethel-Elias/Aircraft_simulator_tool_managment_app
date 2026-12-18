import api from "../utils/api";

const authService = {
  // Retrieve logged-in user's profile
  getProfile: async () => {
    const response = await api.get("/auth/me");
    return response.data;
  },

  updateProfile: async (profileData) => {
    const response = await api.put("/auth/me", {
      full_name: profileData.full_name,
      email: profileData.email,
    });

    return response.data;
  },

  // Change logged-in user's password
  changePassword: async (passwordData) => {
    const response = await api.post("/auth/change-password", {
      current_password: passwordData.current_password,
      new_password: passwordData.new_password,
    });

    return response.data;
  },
};

export default authService;
