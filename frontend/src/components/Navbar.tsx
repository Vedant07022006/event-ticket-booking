import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth-context";

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-mark">Stub &amp; Seat</span>
          <span className="brand-tag">Box Office</span>
        </NavLink>

        <nav className="nav-links" aria-label="Primary">
          {isAuthenticated ? (
            <>
              <NavLink to="/events" className="nav-link">
                Events
              </NavLink>
              <NavLink to="/bookings" className="nav-link">
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className="nav-link">
                  Admin
                </NavLink>
              )}
              <div className="nav-user">
                <span className="mono-pill">
                  {user?.name}
                  {isAdmin ? " · admin" : ""}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleLogout}
                >
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">
                Sign in
              </NavLink>
              <NavLink to="/register" className="btn btn-primary">
                Create account
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
