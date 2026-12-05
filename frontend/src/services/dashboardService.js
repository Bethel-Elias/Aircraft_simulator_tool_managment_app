import api from "../utils/api";


const dashboardService = {
   getOverview: async () => {
  const response = await api.get("/dashboard");
  return response.data;
},

};

export default dashboardService;
