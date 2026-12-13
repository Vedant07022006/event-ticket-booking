import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./context/auth-context";

function PlaceholderSection({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="surface-card">
      <h1 className="display-title">{title}</h1>
      <p className="muted-copy">{description}</p>
    </section>
  );
}

function HomeRedirect() {
  const { isAuthenticated } = useAuth();
  return <Navigate to={isAuthenticated ? "/events" : "/login"} replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="app-shell">
          <Navbar />
          <main className="page-container">
            <Routes>
              <Route path="/" element={<HomeRedirect />} />
              <Route
                path="/login"
                element={
                  <PlaceholderSection
                    title="Sign in"
                    description="Auth pages are scheduled for Module 2."
                  />
                }
              />
              <Route
                path="/register"
                element={
                  <PlaceholderSection
                    title="Create account"
                    description="Auth pages are scheduled for Module 2."
                  />
                }
              />
              <Route
                path="/events"
                element={
                  <ProtectedRoute>
                    <PlaceholderSection
                      title="Upcoming Events"
                      description="Events & booking flow are scheduled for Module 3."
                    />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings"
                element={
                  <ProtectedRoute>
                    <PlaceholderSection
                      title="My Bookings"
                      description="Bookings & cancellation are scheduled for Module 4."
                    />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <PlaceholderSection
                      title="Admin Console"
                      description="Event management is scheduled for Module 5."
                    />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
