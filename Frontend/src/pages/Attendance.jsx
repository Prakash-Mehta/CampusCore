import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import RequiredLabel from "../components/RequiredLabel";

const Attendance = () => {
  const navigate = useNavigate();

  // Shared data - fetched once and reused by both tabs below, instead of
  // each tab independently re-requesting /attendance/all.
  const [availableClasses, setAvailableClasses] = useState([]);
  const [allAttendance, setAllAttendance] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [activeTab, setActiveTab] = useState("mark"); // 'mark' | 'records'

  // --- Mark / Edit tab state ---
  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [selectedClass, setSelectedClass] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [attendance, setAttendance] = useState({}); // studentId -> pending status
  const [existingIds, setExistingIds] = useState({}); // studentId -> attendanceId already saved for selectedDate
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [showSmsAlert, setShowSmsAlert] = useState(false);
  const [lastAbsentNames, setLastAbsentNames] = useState([]);
  const [notificationWarningNames, setNotificationWarningNames] = useState([]);

  // --- Records tab state ---
  const [recordFilters, setRecordFilters] = useState({
    className: "",
    status: "",
    dateFrom: "",
    dateTo: "",
    search: "",
  });

  const handleBack = () => {
    navigate(-1);
  };

  const loadInitialData = async () => {
    setInitialLoading(true);
    setLoadError("");
    await Promise.all([fetchClasses(), fetchAllAttendance()]);
    setInitialLoading(false);
  };

  useEffect(() => {
    loadInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setSearchQuery("");
    fetchStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClass]);

  // Rebuild the pending-edit map from the real, server-backed attendance
  // list whenever the date, roster, or underlying records change. This
  // replaces the old client-only "submitted" flag with the actual saved
  // state, so existing entries can be corrected instead of locked.
  useEffect(() => {
    const statusMap = {};
    const idMap = {};
    students.forEach((s) => {
      const existing = allAttendance.find(
        (a) => a.studentId === s.studentId && a.date === selectedDate,
      );
      if (existing) {
        statusMap[s.studentId] = existing.status;
        idMap[s.studentId] = existing.attendanceId;
      }
    });
    setAttendance(statusMap);
    setExistingIds(idMap);
  }, [students, selectedDate, allAttendance]);

  const fetchClasses = async () => {
    try {
      const response = await api.get("/user/classes");
      setAvailableClasses(response.data.data);
    } catch (error) {
      console.error("Error fetching classes:", error);
      setLoadError("Some attendance data failed to load. Please refresh the page.");
    }
  };

  const fetchAllAttendance = async () => {
    try {
      const response = await api.get("/attendance/all");
      setAllAttendance(response.data.data);
    } catch (error) {
      console.error("Error fetching attendance records:", error);
      setLoadError("Some attendance data failed to load. Please refresh the page.");
    }
  };

  const fetchStudents = async () => {
    setStudentsLoading(true);
    setStudentsError("");
    try {
      const response = selectedClass
        ? await api.get(`/user/students/class/${selectedClass}`)
        : await api.get("/user/students");
      setStudents(response.data.data);
    } catch (error) {
      console.error("Error fetching students:", error);
      setStudentsError("Couldn't load students for this selection.");
      setStudents([]);
    } finally {
      setStudentsLoading(false);
    }
  };

  const handleStatusChange = (studentId, status) => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const markAllPresent = () => {
    const allPresent = {};
    students.forEach((student) => {
      allPresent[student.studentId] = "Present";
    });
    setAttendance(allPresent);
  };

  const markAllAbsent = () => {
    const allAbsent = {};
    students.forEach((student) => {
      allAbsent[student.studentId] = "Absent";
    });
    setAttendance(allAbsent);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setMessage({ type: "", text: "" });
    setShowSmsAlert(false);
    setNotificationWarningNames([]);

    // Save every student's attendance concurrently instead of one request at
    // a time - same /attendance/mark (POST) and /attendance/{id} (PUT)
    // endpoints as before, just issued in parallel for a faster save.
    const results = await Promise.allSettled(
      students.map((student) => {
        const status = attendance[student.studentId] || "Present";
        const existingId = existingIds[student.studentId];
        const name =
          student.username ||
          (student.user && student.user.username) ||
          `Student ${student.studentId}`;
        const payload = { studentId: student.studentId, date: selectedDate, status };

        const request = existingId
          ? api.put(`/attendance/${existingId}`, payload)
          : api.post("/attendance/mark", payload);

        return request
          .then((res) => ({ name, status, warning: res.data?.data?.warning }))
          .catch((err) => {
            const serverMsg =
              err.response?.data?.message || err.response?.data || err.message;
            console.error("Failed saving attendance for", name, serverMsg);
            return Promise.reject({ name, serverMsg });
          });
      }),
    );

    const succeeded = results
      .filter((r) => r.status === "fulfilled")
      .map((r) => r.value);
    const failed = results
      .filter((r) => r.status === "rejected")
      .map((r) => r.reason);
    const absentStudents = succeeded
      .filter((s) => s.status === "Absent" && !s.warning)
      .map((s) => s.name);
    const notificationWarnings = succeeded
      .filter((s) => s.status === "Absent" && s.warning)
      .map((s) => s.name);

    // Refresh from the server so attendanceIds are accurate for further edits.
    await fetchAllAttendance();

    if (failed.length === 0) {
      setMessage({
        type: "success",
        text: `Attendance saved for ${succeeded.length} student(s).`,
      });
      if (absentStudents.length > 0) {
        setLastAbsentNames(absentStudents);
        setShowSmsAlert(true);
        setTimeout(() => setShowSmsAlert(false), 10000);
      }
      if (notificationWarnings.length > 0) {
        setNotificationWarningNames(notificationWarnings);
        setTimeout(() => setNotificationWarningNames([]), 10000);
      }
    } else if (succeeded.length > 0) {
      setMessage({
        type: "warning",
        text: `Saved for ${succeeded.length} student(s). Failed for ${failed.length}: ${failed
          .map((f) => f.name)
          .join(", ")}`,
      });
    } else {
      setMessage({
        type: "danger",
        text: "Failed to save attendance for all students. Please try again.",
      });
    }

    setSaving(false);
  };

  const markedCount = students.filter((s) => existingIds[s.studentId]).length;
  const hasExistingForView = markedCount > 0;
  const showClassColumn = !selectedClass;
  const markColCount = showClassColumn ? 4 : 3;

  const visibleStudents = students.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.username || "").toLowerCase().includes(q) ||
      (s.rollNo || "").toLowerCase().includes(q)
    );
  });

  // --- Records tab: derived, filtered view of the same attendance data ---
  const filteredRecords = allAttendance
    .filter(
      (r) => !recordFilters.className || r.className === recordFilters.className,
    )
    .filter((r) => !recordFilters.status || r.status === recordFilters.status)
    .filter((r) => !recordFilters.dateFrom || r.date >= recordFilters.dateFrom)
    .filter((r) => !recordFilters.dateTo || r.date <= recordFilters.dateTo)
    .filter((r) => {
      const q = recordFilters.search.trim().toLowerCase();
      if (!q) return true;
      return (
        (r.studentName || "").toLowerCase().includes(q) ||
        (r.rollNo || "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const dateCompare = (b.date || "").localeCompare(a.date || "");
      if (dateCompare !== 0) return dateCompare;
      return (a.studentName || "").localeCompare(b.studentName || "");
    });

  const hasActiveRecordFilters =
    recordFilters.className ||
    recordFilters.status ||
    recordFilters.dateFrom ||
    recordFilters.dateTo ||
    recordFilters.search;

  const clearRecordFilters = () =>
    setRecordFilters({ className: "", status: "", dateFrom: "", dateTo: "", search: "" });

  const goEditRecord = (record) => {
    setSelectedClass(record.className || "");
    setSelectedDate(record.date);
    setActiveTab("mark");
  };

  if (initialLoading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border" role="status"></div>
      </div>
    );
  }

  return (
    <div className="container py-5 attendance-page">
      <button className="btn btn-outline-secondary mb-3" onClick={handleBack}>
        <i className="bi bi-arrow-left"></i> Back
      </button>
      <h1 className="mb-4">
        <i className="bi bi-calendar-check text-primary me-2"></i>
        Attendance Management
      </h1>

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === "mark" ? "active" : ""}`}
            onClick={() => setActiveTab("mark")}
          >
            <i className="bi bi-pencil-square me-2"></i>Mark / Edit Attendance
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === "records" ? "active" : ""}`}
            onClick={() => setActiveTab("records")}
          >
            <i className="bi bi-table me-2"></i>View Records
          </button>
        </li>
      </ul>

      {activeTab === "mark" && (
        <>
          {loadError && (
            <div className="alert alert-warning alert-dismissible fade show" role="alert">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {loadError}
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary ms-3"
                onClick={loadInitialData}
              >
                Retry
              </button>
              <button
                type="button"
                className="btn-close"
                onClick={() => setLoadError("")}
              ></button>
            </div>
          )}

          {hasExistingForView && (
            <div className="alert alert-info" role="alert">
              <i className="bi bi-info-circle-fill me-2"></i>
              Attendance is already recorded for {markedCount} of {students.length}{" "}
              student(s) on {selectedDate}. Adjust below and save to update those
              records.
            </div>
          )}

          {showSmsAlert && (
            <div
              className="alert alert-info alert-dismissible fade show"
              role="alert"
            >
              <i className="bi bi-envelope-fill me-2"></i>
              <strong>Absence notification sent:</strong> Email alerts sent for{" "}
              {lastAbsentNames.join(", ")}.
              <button
                type="button"
                className="btn-close"
                onClick={() => setShowSmsAlert(false)}
              ></button>
            </div>
          )}

          {notificationWarningNames.length > 0 && (
            <div
              className="alert alert-warning alert-dismissible fade show"
              role="alert"
            >
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              Attendance was saved, but the absence notification email failed
              to send for {notificationWarningNames.join(", ")}.
              <button
                type="button"
                className="btn-close"
                onClick={() => setNotificationWarningNames([])}
              ></button>
            </div>
          )}

          {message.text && (
            <div
              className={`alert alert-${message.type} alert-dismissible fade show`}
              role="alert"
            >
              {message.text}
              <button
                type="button"
                className="btn-close"
                onClick={() => setMessage({ type: "", text: "" })}
              ></button>
            </div>
          )}

          <div className="card shadow-sm">
            <div className="card-header bg-primary text-white">
              <div className="row align-items-center">
                <div className="col-md-6">
                  <h5 className="mb-0">
                    <i className="bi bi-calendar3 me-2"></i>
                    Mark Attendance
                  </h5>
                </div>
                <div className="col-md-6">
                  <div className="d-flex flex-wrap gap-2 justify-content-md-end">
                    <button
                      className="btn btn-light btn-sm"
                      onClick={markAllPresent}
                      disabled={saving || students.length === 0}
                      type="button"
                    >
                      <i className="bi bi-check-all me-1"></i>Mark All Present
                    </button>
                    <button
                      className="btn btn-light btn-sm"
                      onClick={markAllAbsent}
                      disabled={saving || students.length === 0}
                      type="button"
                    >
                      <i className="bi bi-x-lg me-1"></i>Mark All Absent
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="card-body">
              <div className="row mb-3">
                <div className="col-md-8">
                  <label className="form-label small text-muted mb-1" htmlFor="student-search">
                    Find a student
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-white">
                      <i className="bi bi-search"></i>
                    </span>
                    <input
                      id="student-search"
                      type="text"
                      className="form-control"
                      placeholder="Search by name or roll number"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      aria-label="Search students by name or roll number"
                    />
                    {searchQuery && (
                      <button
                        className="btn btn-outline-secondary"
                        type="button"
                        onClick={() => setSearchQuery("")}
                        title="Clear search"
                      >
                        <i className="bi bi-x-lg"></i>
                      </button>
                    )}
                  </div>
                  {searchQuery && (
                    <div className="form-text">
                      Showing {visibleStudents.length} of {students.length} students
                    </div>
                  )}
                </div>
              </div>

              {studentsError && (
                <div className="alert alert-warning alert-dismissible fade show" role="alert">
                  <i className="bi bi-exclamation-triangle-fill me-2"></i>
                  {studentsError}
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary ms-3"
                    onClick={fetchStudents}
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setStudentsError("")}
                  ></button>
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="row mb-4">
                  <div className="col-md-6">
                    <label htmlFor="class" className="form-label">
                      <i className="bi bi-building me-2"></i>Select Class
                    </label>
                    <select
                      className="form-select"
                      id="class"
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      disabled={saving}
                    >
                      <option value="">All Classes</option>
                      {availableClasses.map((className) => (
                        <option key={className} value={className}>
                          {className}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <RequiredLabel htmlFor="date" required>
                      <i className="bi bi-calendar-date me-2"></i>Date
                    </RequiredLabel>
                    <input
                      type="date"
                      className="form-control"
                      id="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      disabled={saving}
                      max={new Date().toISOString().split("T")[0]}
                      required
                    />
                  </div>
                </div>

                {studentsLoading ? (
                  <div className="text-center py-4">
                    <div className="spinner-border spinner-border-sm" role="status"></div>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover align-middle">
                      <thead>
                        <tr>
                          <th>Roll No</th>
                          <th>Student Name</th>
                          {showClassColumn && <th>Class</th>}
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleStudents.map((student) => (
                          <tr key={student.studentId}>
                            <td>{student.rollNo}</td>
                            <td>{student.username}</td>
                            {showClassColumn && <td>{student.className}</td>}
                            <td>
                              <div className="d-flex align-items-center gap-2 flex-wrap">
                                <button
                                  type="button"
                                  className={`btn attendance-status-btn ${
                                    attendance[student.studentId] === "Present" ||
                                    !attendance[student.studentId]
                                      ? "btn-success"
                                      : "btn-outline-success"
                                  }`}
                                  onClick={() =>
                                    handleStatusChange(student.studentId, "Present")
                                  }
                                  disabled={saving}
                                  aria-pressed={
                                    attendance[student.studentId] === "Present" ||
                                    !attendance[student.studentId]
                                  }
                                >
                                  <i className="bi bi-check-circle me-1"></i>Present
                                </button>
                                <button
                                  type="button"
                                  className={`btn attendance-status-btn ${
                                    attendance[student.studentId] === "Absent"
                                      ? "btn-danger"
                                      : "btn-outline-danger"
                                  }`}
                                  onClick={() =>
                                    handleStatusChange(student.studentId, "Absent")
                                  }
                                  disabled={saving}
                                  aria-pressed={attendance[student.studentId] === "Absent"}
                                >
                                  <i className="bi bi-x-circle me-1"></i>Absent
                                </button>
                                {existingIds[student.studentId] && (
                                  <span className="badge bg-secondary">Recorded</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {students.length === 0 && (
                          <tr>
                            <td colSpan={markColCount} className="text-center text-muted py-4">
                              No students found for this selection.
                            </td>
                          </tr>
                        )}
                        {students.length > 0 && visibleStudents.length === 0 && (
                          <tr>
                            <td colSpan={markColCount} className="text-center text-muted py-4">
                              No students match "{searchQuery}".
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="mt-4 text-end">
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg"
                    disabled={saving || students.length === 0}
                  >
                    {saving ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Saving...
                      </>
                    ) : hasExistingForView ? (
                      <>
                        <i className="bi bi-arrow-repeat me-2"></i>Update Attendance
                      </>
                    ) : (
                      <>
                        <i className="bi bi-save me-2"></i>Save Attendance
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="mt-4">
            <div className="alert alert-info">
              <i className="bi bi-info-circle-fill me-2"></i>
              <strong>Note:</strong> Marking a student Absent automatically emails
              their registered address. If email delivery fails, attendance is
              still saved and a warning is shown. Saving again for a date that
              already has records updates those entries instead of creating
              duplicates.
            </div>
          </div>
        </>
      )}

      {activeTab === "records" && (
        <div className="card shadow-sm">
          <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
            <h5 className="mb-0">
              <i className="bi bi-table me-2"></i>Attendance Records
            </h5>
            <span className="badge bg-light text-primary">
              {filteredRecords.length} Records
            </span>
          </div>
          <div className="card-body">
            <div className="row g-2 mb-1">
              <div className="col-md-4">
                <RequiredLabel htmlFor="attendance-records-search" className="form-label small text-muted mb-1">
                  Search
                </RequiredLabel>
                <input
                  id="attendance-records-search"
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Name or roll number"
                  value={recordFilters.search}
                  onChange={(e) =>
                    setRecordFilters({ ...recordFilters, search: e.target.value })
                  }
                  aria-label="Search records by name or roll number"
                />
              </div>
              <div className="col-md-2">
                <RequiredLabel htmlFor="attendance-records-class" className="form-label small text-muted mb-1">
                  Class
                </RequiredLabel>
                <select
                  id="attendance-records-class"
                  className="form-select form-select-sm"
                  value={recordFilters.className}
                  onChange={(e) =>
                    setRecordFilters({ ...recordFilters, className: e.target.value })
                  }
                >
                  <option value="">All Classes</option>
                  {availableClasses.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <RequiredLabel htmlFor="attendance-records-status" className="form-label small text-muted mb-1">
                  Status
                </RequiredLabel>
                <select
                  id="attendance-records-status"
                  className="form-select form-select-sm"
                  value={recordFilters.status}
                  onChange={(e) =>
                    setRecordFilters({ ...recordFilters, status: e.target.value })
                  }
                >
                  <option value="">All Statuses</option>
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                </select>
              </div>
              <div className="col-md-2">
                <RequiredLabel htmlFor="attendance-records-date-from" className="form-label small text-muted mb-1">
                  From
                </RequiredLabel>
                <input
                  id="attendance-records-date-from"
                  type="date"
                  className="form-control form-control-sm"
                  value={recordFilters.dateFrom}
                  onChange={(e) =>
                    setRecordFilters({ ...recordFilters, dateFrom: e.target.value })
                  }
                />
              </div>
              <div className="col-md-2">
                <RequiredLabel htmlFor="attendance-records-date-to" className="form-label small text-muted mb-1">
                  To
                </RequiredLabel>
                <input
                  id="attendance-records-date-to"
                  type="date"
                  className="form-control form-control-sm"
                  value={recordFilters.dateTo}
                  onChange={(e) =>
                    setRecordFilters({ ...recordFilters, dateTo: e.target.value })
                  }
                />
              </div>
            </div>

            {hasActiveRecordFilters && (
              <div className="text-end mb-2">
                <button
                  type="button"
                  className="btn btn-sm btn-link text-decoration-none"
                  onClick={clearRecordFilters}
                >
                  <i className="bi bi-x-circle me-1"></i>Clear filters
                </button>
              </div>
            )}

            <div
              className="table-responsive"
              style={{ maxHeight: "600px", overflowY: "auto" }}
            >
              <table className="table table-hover table-sm">
                <thead className="sticky-top bg-light">
                  <tr>
                    <th>Date</th>
                    <th>Roll No</th>
                    <th>Student</th>
                    <th>Class</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.length > 0 ? (
                    filteredRecords.map((r) => (
                      <tr key={r.attendanceId}>
                        <td>
                          <i className="bi bi-calendar3 me-2 text-muted"></i>
                          {r.date}
                        </td>
                        <td>{r.rollNo}</td>
                        <td>{r.studentName}</td>
                        <td>{r.className}</td>
                        <td>
                          <span
                            className={`badge ${
                              r.status === "Present" ? "bg-success" : "bg-danger"
                            }`}
                          >
                            <i
                              className={`bi ${
                                r.status === "Present"
                                  ? "bi-check-circle-fill"
                                  : "bi-x-circle-fill"
                              } me-1`}
                            ></i>
                            {r.status}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => goEditRecord(r)}
                            title="Edit this record"
                            type="button"
                          >
                            <i className="bi bi-pencil-fill"></i>
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="text-center py-5">
                        <i
                          className="bi bi-inbox text-muted"
                          style={{ fontSize: "48px" }}
                        ></i>
                        <p className="text-muted mt-2 mb-0">
                          No attendance records found.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;
