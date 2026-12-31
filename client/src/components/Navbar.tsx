import { Link, useLocation, useNavigate } from "react-router-dom";
import { PawPrint, Calendar, LayoutDashboard, Stethoscope, ShieldCheck, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const ownerLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/pets", label: "My Pets", icon: PawPrint },
    { href: "/appointments", label: "Appointments", icon: Calendar },
  ];

  const clinicLinks = [
    { href: "/clinic", label: "Clinic Queue", icon: Stethoscope },
    { href: "/pets", label: "Patients", icon: PawPrint },
  ];

  const adminLinks = [{ href: "/admin", label: "Admin Panel", icon: ShieldCheck }];

  const navLinks = user
    ? user.role === "OWNER"
      ? ownerLinks
      : user.role === "ADMIN"
        ? adminLinks
        : clinicLinks
    : [];

  const homeHref = user
    ? user.role === "OWNER"
      ? "/dashboard"
      : user.role === "ADMIN"
        ? "/admin"
        : "/clinic"
    : "/";

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link to={homeHref} className="group flex items-center gap-2.5 font-semibold text-stone-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white shadow-sm">
              <PawPrint className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              Paw<span className="text-teal-700">Care</span>
            </span>
          </Link>

          {navLinks.length > 0 && (
            <nav className="hidden items-center gap-1 rounded-xl bg-stone-100/80 p-1 sm:flex">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const active =
                  location.pathname === item.href || location.pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                      active ? "bg-white text-teal-800 shadow-xs" : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-stone-900 leading-tight">{user.name}</p>
                <span className="inline-block rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-700">
                  {user.role === "OWNER" ? "Pet Owner" : user.role === "ADMIN" ? "Admin" : "Veterinarian"}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                <LogOut className="h-4 w-4 text-stone-500" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-gradient-to-r from-teal-700 to-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm"
              >
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
