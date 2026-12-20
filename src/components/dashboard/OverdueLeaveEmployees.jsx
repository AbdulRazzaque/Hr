import React, { useState } from "react";
import IconButton from "@mui/material/IconButton";
import MenuIcon from "@mui/icons-material/Menu";
import Dashhead from "../Dashhead";
import BackIcon from "../header/BackIcon";
import OverdueLeaveSection from "./OverdueLeaveSection";
import "./dashboard.scss";

function OverdueLeaveEmployees() {
  const [display, setDisplay] = useState(false);

  return (
    <div className="row">
      <div className="col-xs-12 col-sm-12 col-md-2 col-lg-2 col-xl-2">
        <Dashhead id={1} display={display} />
      </div>

      <div
        className="col-xs-12 col-sm-12 col-md-10 col-lg-10 col-xl-10 dashboard-container"
        onClick={() => display && setDisplay(false)}
      >
        <span className="iconbutton display-mobile">
          <IconButton
            size="large"
            aria-label="Menu"
            onClick={() => setDisplay(true)}
          >
            <MenuIcon fontSize="inherit" />
          </IconButton>
        </span>

        <div className="container-fluid px-3 px-md-4">
          <div className="mt-3">
            <BackIcon />
          </div>
          <h1 className="title text-center">Overdue Leave Employees</h1>
          <OverdueLeaveSection />
        </div>
      </div>
    </div>
  );
}

export default OverdueLeaveEmployees;
