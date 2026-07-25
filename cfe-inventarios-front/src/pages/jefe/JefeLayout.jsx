import { Outlet } from "react-router-dom";
import SidebarJefe from "../../components/jefe/SidebarJefe";
import TopbarJefe from "../../components/jefe/TopbarJefe";
import "../../styles/jefe.css";

export default function JefeLayout() {
  return (
    <div className="jefe-layout">
      <SidebarJefe />

      <div className="jefe-main">
        <TopbarJefe />
        <div className="jefe-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
