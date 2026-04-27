import { Outlet } from "react-router-dom";
import AppSidebar from "./AppSidebar";

const AppLayout = () => {
  return (
    <div className="min-h-screen bg-background">
      <AppSidebar />
      <main className="pl-16 md:pl-20 min-h-screen">
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;
