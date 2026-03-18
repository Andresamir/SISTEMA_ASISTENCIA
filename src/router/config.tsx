import type { RouteObject } from "react-router-dom";
import NotFound from "../pages/NotFound";
import Dashboard from "../pages/dashboard/page";
import Students from "../pages/students/page";
import Attendance from "../pages/attendance/page";
import Reports from "../pages/reports/page";
import Settings from "../pages/settings/page";
import StudentReport from "../pages/student-report/page";
import Login from "../pages/login/page";

const routes: RouteObject[] = [
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/",
    element: <Dashboard />,
  },
  {
    path: "/students",
    element: <Students />,
  },
  {
    path: "/attendance",
    element: <Attendance />,
  },
  {
    path: "/reports",
    element: <Reports />,
  },
  {
    path: "/student-report",
    element: <StudentReport />,
  },
  {
    path: "/settings",
    element: <Settings />,
  },
  {
    path: "*",
    element: <NotFound />,
  },
];

export default routes;