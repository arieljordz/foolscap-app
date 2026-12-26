import { Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { DocumentsPage } from "./pages/DocumentsPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { useSession } from "./session";

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireSession />}>
        <Route path="/" element={<DocumentsPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

function RequireSession() {
  const { session } = useSession();
  const { pathname } = useLocation();
  return session ? <Outlet /> : <Navigate to="/login" replace state={{ from: pathname }} />;
}
