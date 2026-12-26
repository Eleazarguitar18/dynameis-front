import { api } from "../../../api/http";
import type { DashboardResumen } from "../interfaces/dashboard.interface";

export const dashboardService = {
  async resumen(): Promise<DashboardResumen> {
    const { data } = await api.get<DashboardResumen>("/dashboard/resumen");
    return data;
  },
};
