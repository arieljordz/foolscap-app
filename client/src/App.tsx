import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { Loading } from "./components/PageStatus";
import { DocumentsPage } from "./pages/DocumentsPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { useSession } from "./session";

// The editor is most of the code, so it loads only when a document is opened.
const DocumentPage = lazy(() =>
  import("./pages/DocumentPage").then((module) => ({ default: module.DocumentPage })),
);

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireSession />}>
        <Route path="/" element={<DocumentsPage />} />
        <Route
          path="/d/:id"
          element={
            <Suspense fallback={<Loading />}>
              <DocumentPage />
            </Suspense>
          }
        />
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
