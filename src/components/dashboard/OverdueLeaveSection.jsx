import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import moment from "moment";
import { useHistory } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SearchIcon from "@mui/icons-material/Search";
import VisibilityIcon from "@mui/icons-material/Visibility";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import RefreshIcon from "@mui/icons-material/Refresh";
import HistoryIcon from "@mui/icons-material/History";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import config from "../auth/Config";
import { employeeData } from "../redux/socket/socketActions";
import placeholderEmployee from "../../images/placeholderEmployee.jpg";

const LEAVE_TYPE_FILTERS = ["All", "Annual", "Casual", "Emergency", "Business"];

const LEAVE_BADGE_CLASS = {
  annual: "leave-badge-annual",
  casual: "leave-badge-casual",
  emergency: "leave-badge-emergency",
  business: "leave-badge-business",
};

const formatDate = (isoString) =>
  isoString ? moment.parseZone(isoString).local().format("DD/MM/YYYY") : "N/A";

const formatOverdueDays = (days) => {
  if (days <= 0) return "Due Today";
  return days === 1 ? "1 Day" : `${days} Days`;
};

function OverdueLeaveSection() {
  const [activeTab, setActiveTab] = useState("active"); // "active" | "history"
  const [overdueList, setOverdueList] = useState([]);
  const [historyList, setHistoryList] = useState([]);
  const [employeeSummary, setEmployeeSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedLeaveType, setSelectedLeaveType] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);

  const history = useHistory();
  const dispatch = useDispatch();

  const fetchAllOverdueData = async () => {
    setLoading(true);
    setError("");
    try {
      const headers = { Authorization: `Bearer ${config.accessToken}` };
      const [activeRes, historyRes] = await Promise.all([
        axios.get(`${config.baseUrl}/api/getOverdueLeaveEmployees`, { headers }),
        axios.get(`${config.baseUrl}/api/getOverdueLeaveHistory`, { headers }),
      ]);
      setOverdueList(activeRes.data?.overdueEmployees || []);
      setHistoryList(historyRes.data?.history || []);
      setEmployeeSummary(historyRes.data?.employeeSummary || []);
    } catch (err) {
      console.error("Failed to fetch overdue leave data:", err);
      setError("Unable to load overdue leave records right now.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllOverdueData();
  }, []);

  const lateCountByEmployeeId = useMemo(() => {
    const map = new Map();
    employeeSummary.forEach((entry) => {
      map.set(String(entry.employeeId), entry.lateCount || 0);
    });
    return map;
  }, [employeeSummary]);

  const filteredActiveList = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return overdueList.filter((item) => {
      const matchesType =
        selectedLeaveType === "All" ||
        (item.leaveType || "").toLowerCase() === selectedLeaveType.toLowerCase();

      if (!matchesType) return false;
      if (!query) return true;

      const name = (item.employeeDetails?.name || "").toLowerCase();
      const empNo = (item.employeeDetails?.employeeNumber || "").toLowerCase();
      const leaveType = (item.leaveType || "").toLowerCase();
      return (
        name.includes(query) ||
        empNo.includes(query) ||
        leaveType.includes(query)
      );
    });
  }, [overdueList, selectedLeaveType, searchQuery]);

  const filteredHistoryList = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return historyList.filter((item) => {
      const matchesType =
        selectedLeaveType === "All" ||
        (item.leaveType || "").toLowerCase() === selectedLeaveType.toLowerCase();

      if (!matchesType) return false;
      if (!query) return true;

      const emp = item.employeeId || {};
      const name = (emp.name || "").toLowerCase();
      const empNo = (emp.employeeNumber || "").toLowerCase();
      const leaveType = (item.leaveType || "").toLowerCase();
      return (
        name.includes(query) ||
        empNo.includes(query) ||
        leaveType.includes(query)
      );
    });
  }, [historyList, selectedLeaveType, searchQuery]);

  const handleFollowUp = (item) => {
    history.push("/Resumeofwork", {
      employee: item.employeeDetails,
      overdueLeave: item,
    });
  };

  const handleViewEmployeeReport = (empId, empDetails) => {
    history.push("/EmployeeLeaveReport", {
      data: {
        employeeId: empId,
        employeeDetails: empDetails,
      },
    });
  };

  const handleViewEmployeeProfile = (empDetails) => {
    dispatch(employeeData(empDetails));
    history.push("/Updateemployee");
  };

  const handleViewEmployeeResumeInfo = (empDetails) => {
    dispatch(employeeData(empDetails));
    history.push("/Resumeofworkinfo");
  };

  return (
    <section className="overdue-leave-section w-100 mt-4 mb-5">
      <div className="overdue-card w-100">
        {/* Section Header */}
        <div className="overdue-header">
          <div className="overdue-title-group">
            <div className="overdue-title-row">
              <h3 className="overdue-title">
                <span role="img" aria-label="Warning" className="mr-2">
                  ⚠️
                </span>
                Overdue Leave Employees (Not Resumed)
              </h3>
              <span className="overdue-total-badge">
                Total Overdue: {overdueList.length}
              </span>
              <span className="overdue-history-count-badge">
                Saved Late Records: {historyList.length}
              </span>
            </div>
            <p className="overdue-subtitle">
              Track employees who missed their Resume Date and review saved late
              resume history with per-employee late counts.
            </p>
          </div>

          <button
            type="button"
            className="overdue-refresh-btn"
            onClick={fetchAllOverdueData}
            disabled={loading}
            title="Refresh list"
          >
            <RefreshIcon fontSize="small" />
            <span>Refresh</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="overdue-tabs">
          <button
            type="button"
            className={`overdue-tab-btn ${activeTab === "active" ? "active" : ""}`}
            onClick={() => setActiveTab("active")}
          >
            <WarningAmberIcon sx={{ fontSize: 17 }} />
            <span>Not Resumed ({overdueList.length})</span>
          </button>
          <button
            type="button"
            className={`overdue-tab-btn ${activeTab === "history" ? "active" : ""}`}
            onClick={() => setActiveTab("history")}
          >
            <HistoryIcon sx={{ fontSize: 17 }} />
            <span>Late Resume History ({historyList.length})</span>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="overdue-toolbar">
          <div
            className="overdue-filter-pills"
            role="group"
            aria-label="Filter by Leave Type"
          >
            {LEAVE_TYPE_FILTERS.map((type) => {
              const isActive = selectedLeaveType === type;
              return (
                <button
                  key={type}
                  type="button"
                  className={`overdue-filter-pill ${isActive ? "active" : ""}`}
                  onClick={() => setSelectedLeaveType(type)}
                >
                  {type}
                </button>
              );
            })}
          </div>

          <div className="overdue-search-box">
            <SearchIcon className="overdue-search-icon" fontSize="small" />
            <input
              type="text"
              className="overdue-search-input"
              placeholder="Search by employee name or number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="overdue-search-clear"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="overdue-state-box">
            <CircularProgress size={32} sx={{ color: "#0f766e" }} />
            <p className="mt-2 mb-0 text-muted">
              Checking overdue leave records...
            </p>
          </div>
        ) : error ? (
          <div className="overdue-state-box overdue-error-box">
            <p className="mb-2">{error}</p>
            <Button variant="outlined" size="small" onClick={fetchAllOverdueData}>
              Retry
            </Button>
          </div>
        ) : activeTab === "active" ? (
          overdueList.length === 0 ? (
            <div className="overdue-empty-state">
              All employees have resumed duty on time. ✅
            </div>
          ) : filteredActiveList.length === 0 ? (
            <div className="overdue-empty-state overdue-filter-empty">
              <p className="mb-2">
                No overdue employees match the current filter or search.
              </p>
              <Button
                size="small"
                variant="outlined"
                onClick={() => {
                  setSelectedLeaveType("All");
                  setSearchQuery("");
                }}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="table-responsive overdue-table-wrapper">
              <table className="table table-hover align-middle mb-0 overdue-table w-100">
                <thead>
                  <tr>
                    <th>Employee Name</th>
                    <th>Employee Number</th>
                    <th>Leave Type</th>
                    <th>Leave Start Date</th>
                    <th>Leave End Date</th>
                    <th>Resume Date</th>
                    <th>Overdue By</th>
                    <th>Status</th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredActiveList.map((item) => {
                    const badgeClass =
                      LEAVE_BADGE_CLASS[(item.leaveType || "").toLowerCase()] ||
                      "leave-badge-default";
                    const prevLateCount =
                      item.previousLateCount ??
                      lateCountByEmployeeId.get(String(item.employeeId)) ??
                      0;

                    return (
                      <tr key={item._id}>
                        <td>
                          <div className="overdue-employee-cell">
                            <img
                              src={
                                item.employeeDetails?.employeeImage ||
                                placeholderEmployee
                              }
                              alt={item.employeeDetails?.name || "Employee"}
                              className="overdue-employee-avatar"
                            />
                            <div>
                              <div className="overdue-employee-name">
                                {item.employeeDetails?.name || "N/A"}
                              </div>
                              {item.employeeDetails?.department && (
                                <div className="overdue-employee-dept">
                                  {item.employeeDetails.department}
                                </div>
                              )}
                              {prevLateCount > 0 && (
                                <span className="overdue-prev-late-tag">
                                  Prev. Late: {prevLateCount}{" "}
                                  {prevLateCount === 1 ? "Time" : "Times"}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="overdue-emp-number">
                          {item.employeeDetails?.employeeNumber || "N/A"}
                        </td>
                        <td>
                          <span className={`leave-type-badge ${badgeClass}`}>
                            {item.leaveType || "N/A"}
                          </span>
                        </td>
                        <td>{formatDate(item.leaveStartDate)}</td>
                        <td>
                          <span className="overdue-end-date">
                            {formatDate(item.leaveEndDate)}
                          </span>
                        </td>
                        <td className="overdue-resume-date">
                          {formatDate(item.expectedResumeDate)}
                        </td>
                        <td>
                          <span className="overdue-days-pill">
                            {formatOverdueDays(item.overdueDays)}
                          </span>
                        </td>
                        <td>
                          <span className="status-not-resumed-badge">
                            ● Not Resumed
                          </span>
                        </td>
                        <td>
                          <div className="overdue-action-group">
                            <button
                              type="button"
                              className="overdue-btn overdue-btn-followup"
                              onClick={() => handleFollowUp(item)}
                              title="Log Resume of Work"
                            >
                              <AssignmentTurnedInIcon sx={{ fontSize: 15 }} />
                              <span>Follow Up</span>
                            </button>
                            <button
                              type="button"
                              className="overdue-btn overdue-btn-view"
                              onClick={() =>
                                setSelectedRecord({
                                  mode: "active",
                                  ...item,
                                  lateCount: prevLateCount,
                                })
                              }
                              title="View Leave Details"
                            >
                              <VisibilityIcon sx={{ fontSize: 15 }} />
                              <span>View</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : historyList.length === 0 ? (
          <div className="overdue-empty-state">
            No late resume history recorded yet. ✅
          </div>
        ) : filteredHistoryList.length === 0 ? (
          <div className="overdue-empty-state overdue-filter-empty">
            <p className="mb-2">
              No saved late resume records match the current filter or search.
            </p>
            <Button
              size="small"
              variant="outlined"
              onClick={() => {
                setSelectedLeaveType("All");
                setSearchQuery("");
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <>
            {/* Per-Employee Late Count Summary */}
            {employeeSummary.length > 0 && (
              <div className="overdue-summary-strip">
                {employeeSummary.map((empSum) => (
                  <button
                    key={empSum.employeeId}
                    type="button"
                    className="overdue-summary-chip"
                    onClick={() =>
                      setSearchQuery(empSum.employeeDetails?.name || "")
                    }
                    title="Filter table by this employee"
                  >
                    <span className="chip-name">
                      {empSum.employeeDetails?.name || "Unknown"}
                    </span>
                    <span className="chip-count">
                      Late {empSum.lateCount}{" "}
                      {empSum.lateCount === 1 ? "Time" : "Times"} (
                      {empSum.totalLateDays}{" "}
                      {empSum.totalLateDays === 1 ? "Day" : "Days"})
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="table-responsive overdue-table-wrapper">
              <table className="table table-hover align-middle mb-0 overdue-table w-100">
                <thead>
                  <tr>
                    <th>Employee Name</th>
                    <th>Employee Number</th>
                    <th>Leave Type</th>
                    <th>Leave End Date</th>
                    <th>Expected Resume</th>
                    <th>Actual Resumed</th>
                    <th>Late By</th>
                    <th>Times Late</th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistoryList.map((item) => {
                    const emp = item.employeeId || {};
                    const badgeClass =
                      LEAVE_BADGE_CLASS[(item.leaveType || "").toLowerCase()] ||
                      "leave-badge-default";
                    const totalLateCount =
                      lateCountByEmployeeId.get(String(emp._id)) || 1;

                    return (
                      <tr key={item._id}>
                        <td>
                          <div className="overdue-employee-cell">
                            <img
                              src={emp.employeeImage || placeholderEmployee}
                              alt={emp.name || "Employee"}
                              className="overdue-employee-avatar"
                            />
                            <div>
                              <div className="overdue-employee-name">
                                {emp.name || "N/A"}
                              </div>
                              {emp.department && (
                                <div className="overdue-employee-dept">
                                  {emp.department}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="overdue-emp-number">
                          {emp.employeeNumber || "N/A"}
                        </td>
                        <td>
                          <span className={`leave-type-badge ${badgeClass}`}>
                            {item.leaveType || "N/A"}
                          </span>
                        </td>
                        <td>
                          <span className="overdue-end-date">
                            {formatDate(item.leaveEndDate)}
                          </span>
                        </td>
                        <td>{formatDate(item.expectedResumeDate)}</td>
                        <td className="overdue-resume-date">
                          {formatDate(item.actualResumeDate)}
                        </td>
                        <td>
                          <span className="overdue-days-pill">
                            {formatOverdueDays(item.overdueDays)}
                          </span>
                        </td>
                        <td>
                          <span className="overdue-late-count-badge">
                            {totalLateCount}{" "}
                            {totalLateCount === 1 ? "Time" : "Times"}
                          </span>
                        </td>
                        <td>
                          <div className="overdue-action-group">
                            <button
                              type="button"
                              className="overdue-btn overdue-btn-view"
                              onClick={() =>
                                setSelectedRecord({
                                  mode: "history",
                                  ...item,
                                  employeeDetails: emp,
                                  employeeId: emp._id,
                                  lateCount: totalLateCount,
                                })
                              }
                            >
                              <VisibilityIcon sx={{ fontSize: 15 }} />
                              <span>View</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* View Details Dialog */}
      <Dialog
        open={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        maxWidth="sm"
        fullWidth
      >
        {selectedRecord && (
          <>
            <DialogTitle
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                backgroundColor: "#011526",
                color: "#ffffff",
                py: 1.5,
              }}
            >
              <span>
                {selectedRecord.mode === "history"
                  ? "Saved Late Resume Details"
                  : "Overdue Leave Details"}
              </span>
              <IconButton
                onClick={() => setSelectedRecord(null)}
                sx={{ color: "#ffffff" }}
                size="small"
              >
                <CloseIcon />
              </IconButton>
            </DialogTitle>
            <DialogContent dividers sx={{ pt: 2.5 }}>
              <div className="overdue-modal-profile">
                <img
                  src={
                    selectedRecord.employeeDetails?.employeeImage ||
                    placeholderEmployee
                  }
                  alt={selectedRecord.employeeDetails?.name || "Employee"}
                  className="overdue-modal-avatar"
                />
                <div>
                  <h5 className="mb-1">
                    {selectedRecord.employeeDetails?.name || "N/A"}
                  </h5>
                  <div className="text-muted small">
                    Emp No:{" "}
                    <strong>
                      {selectedRecord.employeeDetails?.employeeNumber || "N/A"}
                    </strong>
                    {selectedRecord.employeeDetails?.department
                      ? ` • ${selectedRecord.employeeDetails.department}`
                      : ""}
                  </div>
                  <div className="mt-1">
                    <span className="overdue-late-count-badge">
                      Total Late Resumes: {selectedRecord.lateCount || 0}{" "}
                      {(selectedRecord.lateCount || 0) === 1 ? "Time" : "Times"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="overdue-modal-grid">
                <div className="overdue-modal-item">
                  <span className="label">Leave Type</span>
                  <span className="value">
                    {selectedRecord.leaveType || "N/A"}
                  </span>
                </div>
                <div className="overdue-modal-item">
                  <span className="label">
                    {selectedRecord.mode === "history"
                      ? "Actual Resume Date"
                      : "Status"}
                  </span>
                  {selectedRecord.mode === "history" ? (
                    <span className="value overdue-resume-date">
                      {formatDate(selectedRecord.actualResumeDate)}
                    </span>
                  ) : (
                    <span className="status-not-resumed-badge">
                      ● Not Resumed
                    </span>
                  )}
                </div>
                <div className="overdue-modal-item">
                  <span className="label">Leave Start Date</span>
                  <span className="value">
                    {formatDate(selectedRecord.leaveStartDate)}
                  </span>
                </div>
                <div className="overdue-modal-item">
                  <span className="label">Leave End Date</span>
                  <span className="value overdue-end-date">
                    {formatDate(selectedRecord.leaveEndDate)}
                  </span>
                </div>
                <div className="overdue-modal-item">
                  <span className="label">Expected Resume Date</span>
                  <span className="value">
                    {formatDate(selectedRecord.expectedResumeDate)}
                  </span>
                </div>
                <div className="overdue-modal-item">
                  <span className="label">
                    {selectedRecord.mode === "history" ? "Late By" : "Overdue By"}
                  </span>
                  <span className="overdue-days-pill">
                    {formatOverdueDays(selectedRecord.overdueDays)}
                  </span>
                </div>
              </div>

              {selectedRecord.comment && (
                <div className="overdue-modal-comment mt-3">
                  <span className="label">Comment:</span>
                  <p className="mb-0 mt-1">{selectedRecord.comment}</p>
                </div>
              )}
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2, gap: 1, flexWrap: "wrap" }}>
              <Button
                variant="outlined"
                size="small"
                onClick={() =>
                  handleViewEmployeeReport(
                    selectedRecord.employeeId,
                    selectedRecord.employeeDetails
                  )
                }
              >
                Leave History
              </Button>
              <Button
                variant="outlined"
                size="small"
                onClick={() =>
                  handleViewEmployeeResumeInfo(selectedRecord.employeeDetails)
                }
              >
                Resume History
              </Button>
              <Button
                variant="outlined"
                size="small"
                onClick={() =>
                  handleViewEmployeeProfile(selectedRecord.employeeDetails)
                }
              >
                Employee Info
              </Button>
              {selectedRecord.mode !== "history" && (
                <Button
                  variant="contained"
                  size="small"
                  sx={{
                    backgroundColor: "#0f766e",
                    "&:hover": { backgroundColor: "#0d5e58" },
                  }}
                  onClick={() => handleFollowUp(selectedRecord)}
                >
                  Follow Up (Resume Form)
                </Button>
              )}
            </DialogActions>
          </>
        )}
      </Dialog>
    </section>
  );
}

export default OverdueLeaveSection;
