import { NavLink, useLocation } from "react-router-dom";
import { Activity, Clock, Home, Mic } from "lucide-react";
import { motion } from "framer-motion";

const navItems = [
  { to: "/", icon: Home, label: "Dashboard" },
  { to: "/consult", icon: Mic, label: "Consult" },
  { to: "/history", icon: Clock, label: "History" },
];

const AppSidebar = () => {
  const location = useLocation();

  return (
    <aside className="fixed left-0 top-0 h-full w-16 md:w-20 flex flex-col items-center py-8 bg-secondary/80 backdrop-blur-xl border-r border-border/50 z-50">
      <div className="mb-12">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
          <Activity className="w-4 h-4 text-primary-foreground" />
        </div>
      </div>

      <nav className="flex flex-col items-center gap-2 flex-1">
        {navItems.map(({ to, icon: Icon, label }) => {
          const isActive = location.pathname === to;
          return (
            <NavLink
              key={to}
              to={to}
              className="relative w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-xl transition-colors group"
            >
              {isActive && (
                <motion.div
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-xl bg-primary/10 border border-primary/20"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <Icon className={`w-5 h-5 relative z-10 transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
              }`} />
              <span className="absolute left-full ml-3 px-2 py-1 text-xs font-medium bg-card border border-border rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap text-foreground">
                {label}
              </span>
            </NavLink>
          );
        })}
      </nav>

      <div className="flex flex-col items-center gap-3">
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-accent" />
          <span className="text-[9px] text-muted-foreground tracking-wider hidden md:block">OK</span>
        </div>
      </div>
    </aside>
  );
};

export default AppSidebar;
