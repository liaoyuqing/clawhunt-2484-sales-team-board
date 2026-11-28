import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SalesTeamBoard, SALES_TEAM_ROUTE } from "./pages/SalesTeamBoard";

/** 本单只交付 /sales/team 一页；其他路径回落到该页，便于直接打开根路径。 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path={SALES_TEAM_ROUTE} element={<SalesTeamBoard />} />
      <Route path="*" element={<Navigate to={SALES_TEAM_ROUTE} replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
