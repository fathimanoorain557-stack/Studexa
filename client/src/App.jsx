
import React from "react";
import { useEffect, useMemo, useState } from "react";
import {
  GraduationCap, LayoutDashboard, Users, UserPlus, LogOut, Search,
  ChevronDown, Pencil, Trash2, X, CheckCircle2, BookOpen,
  Activity, CalendarDays, BarChart3, LockKeyhole, Mail, Eye, EyeOff,
  ArrowRight, Clock, UserCheck
} from "lucide-react";

import {
  loginUser, registerUser, getAllStudents, createStudent,
  deleteStudent, updateStudent
} from "./api/studentService";

const emptyForm = {
  name: "",
  rollNumber: "",
  email: "",
  subject: "",
  score: "",
  enrolledAt: "",
  isActive: true
};

export default function App() {
  const [token, setToken] = useState(
    localStorage.getItem("studexa_token") || ""
  );

  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("studexa_user") || "null")
  );

  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [showPassword, setShowPassword] = useState(false);

  const [activePage, setActivePage] = useState("dashboard");
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");

  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const activeCount = useMemo(
    () => students.filter(s => s.isActive).length,
    [students]
  );

  async function loadStudents(
    currentPage = page,
    currentSearch = search,
    currentSort = sort
  ) {
    if (!token) return;

    try {
      const result = await getAllStudents(token, {
        page: currentPage,
        limit: 8,
        search: currentSearch,
        sort: currentSort
      });

      setStudents(result.data || []);
      setTotal(result.total || 0);
      setTotalPages(result.totalPages || 1);
    } catch (err) {
      setError(err.message);

      if (err.message.toLowerCase().includes("token")) {
        logout();
      }
    }
  }

  useEffect(() => {
    if (token) {
      loadStudents(1, search, sort);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;

    const timer = setTimeout(() => {
      setPage(1);
      loadStudents(1, search, sort);
    }, 300);

    return () => clearTimeout(timer);
  }, [search, sort]);

  function logout() {
    localStorage.removeItem("studexa_token");
    localStorage.removeItem("studexa_user");

    setToken("");
    setUser(null);
    setStudents([]);
    setActivePage("dashboard");
    setShowForm(false);
  }

  async function handleAuth(e) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const result = authMode === "login"
        ? await loginUser({
            email: authForm.email,
            password: authForm.password
          })
        : await registerUser(authForm);

      localStorage.setItem("studexa_token", result.accessToken);
      localStorage.setItem("studexa_user", JSON.stringify(result.user));

      setToken(result.accessToken);
      setUser(result.user);
      setNotice(result.message || "Welcome to Studexa!");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function openAddForm() {
    setForm({ ...emptyForm });
    setEditingId("");
    setActivePage("add");
    setShowForm(true);
    setError("");
    setNotice("");
  }

  function beginEdit(student) {
    const firstMark = student.marks?.[0] || {};

    setForm({
      name: student.name || "",
      rollNumber: student.rollNumber || "",
      email: student.email || "",
      subject: firstMark.subject || "",
      score: firstMark.score ?? "",
      enrolledAt: student.enrolledAt
        ? new Date(student.enrolledAt).toISOString().slice(0, 10)
        : "",
      isActive: student.isActive
    });

    setEditingId(student._id);
    setActivePage("students");
    setShowForm(true);
    setError("");
    setNotice("");
  }

  function closeForm() {
    setShowForm(false);
    setEditingId("");
    setForm({ ...emptyForm });

    if (activePage === "add") {
      setActivePage("students");
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    const payload = {
      name: form.name,
      rollNumber: form.rollNumber,
      email: form.email,
      marks: form.subject && form.score !== ""
        ? [{ subject: form.subject, score: Number(form.score) }]
        : [],
      ...(form.enrolledAt
        ? { enrolledAt: form.enrolledAt }
        : {}),
      isActive: form.isActive
    };

    try {
      if (editingId) {
        await updateStudent(editingId, payload, token);
        setNotice("Student updated successfully.");
      } else {
        await createStudent(payload, token);
        setNotice("Student added successfully.");
      }

      setShowForm(false);
      setEditingId("");
      setForm({ ...emptyForm });
      setActivePage("students");
      setPage(1);

      await loadStudents(1, search, sort);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this student?")) {
      return;
    }

    try {
      await deleteStudent(id, token);
      setNotice("Student record deleted successfully.");

      const nextPage = students.length === 1 && page > 1
        ? page - 1
        : page;

      setPage(nextPage);
      await loadStudents(nextPage, search, sort);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!token) {
    return (
      <div className="auth-shell">
        <section className="auth-brand">
          <div className="brand-mark">
            <GraduationCap size={34} />
          </div>

          <h1>Studexa</h1>
          <p>Your student management platform</p>

          <div className="auth-decoration">
            <BookOpen size={76} />
            <span>Learn. Organise. Grow.</span>
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-card">
            <span className="eyebrow">WELCOME TO STUDEXA</span>

            <h2>
              {authMode === "login"
                ? "Login to your account"
                : "Create your account"}
            </h2>

            <p className="muted">
              {authMode === "login"
                ? "Enter your details to continue."
                : "Register to manage student records."}
            </p>

            <form onSubmit={handleAuth}>
              {authMode === "register" && (
                <label>
                  Full name
                  <input
                    required
                    value={authForm.name}
                    onChange={e =>
                      setAuthForm({
                        ...authForm,
                        name: e.target.value
                      })
                    }
                    placeholder="Your name"
                  />
                </label>
              )}

              <label>
                Email address

                <div className="input-icon">
                  <Mail size={17} />
                  <input
                    required
                    type="email"
                    value={authForm.email}
                    onChange={e =>
                      setAuthForm({
                        ...authForm,
                        email: e.target.value
                      })
                    }
                    placeholder="you@example.com"
                  />
                </div>
              </label>

              <label>
                Password

                <div className="input-icon">
                  <LockKeyhole size={17} />

                  <input
                    required
                    minLength="8"
                    type={showPassword ? "text" : "password"}
                    value={authForm.password}
                    onChange={e =>
                      setAuthForm({
                        ...authForm,
                        password: e.target.value
                      })
                    }
                    placeholder="At least 8 characters"
                  />

                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword
                      ? <EyeOff size={16} />
                      : <Eye size={16} />}
                  </button>
                </div>
              </label>

              {error && (
                <div className="alert error">{error}</div>
              )}

              <button className="primary full" disabled={busy}>
                {busy
                  ? "Please wait..."
                  : authMode === "login"
                    ? "Login"
                    : "Create account"}
              </button>
            </form>

            <p className="switch-auth">
              {authMode === "login"
                ? "Don't have an account?"
                : "Already have an account?"}

              <button
                onClick={() => {
                  setAuthMode(
                    authMode === "login" ? "register" : "login"
                  );
                  setError("");
                }}
              >
                {authMode === "login"
                  ? " Register here"
                  : " Login"}
              </button>
            </p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <GraduationCap size={30} />
          <span>Studexa</span>
        </div>

        <div className="sidebar-label">MAIN MENU</div>

        <nav>
          <a
            href="#dashboard"
            className={activePage === "dashboard" ? "active" : ""}
            onClick={e => {
              e.preventDefault();
              setActivePage("dashboard");
              setError("");
            }}
          >
            <LayoutDashboard size={18} />
            Dashboard
          </a>

          <a
            href="#students"
            className={activePage === "students" ? "active" : ""}
            onClick={e => {
              e.preventDefault();
              setActivePage("students");
              setError("");
              setPage(1);
              loadStudents(1, search, sort);
            }}
          >
            <Users size={18} />
            Students
          </a>

          <a
            href="#add-student"
            className={activePage === "add" ? "active" : ""}
            onClick={e => {
              e.preventDefault();
              openAddForm();
            }}
          >
            <UserPlus size={18} />
            Add Student
          </a>
        </nav>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="top-search">
            <Search size={18} />

            <input
              placeholder="Search students..."
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setActivePage("students");
              }}
            />
          </div>

          <div className="user-menu">
            <span className="avatar">
              {(user?.name || "U").charAt(0).toUpperCase()}
            </span>

            <span>{user?.name || "User"}</span>

            <ChevronDown size={16} />

            <button className="logout" onClick={logout}>
              <LogOut size={17} />
              Logout
            </button>
          </div>
        </header>

        <div className="content">
          {notice && (
            <div className="alert success">
              <CheckCircle2 size={17} />
              {notice}
              <button onClick={() => setNotice("")}>
                <X size={15} />
              </button>
            </div>
          )}

          {error && (
            <div className="alert error">
              {error}
              <button onClick={() => setError("")}>
                <X size={15} />
              </button>
            </div>
          )}

          {/* DASHBOARD PAGE */}
          {activePage === "dashboard" && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">OVERVIEW</span>

                  <h1>
                    Welcome back,{" "}
                    {user?.name?.split(" ")[0] || "there"}!
                    <span> ✦</span>
                  </h1>

                  <p className="muted">
                    Here's an overview of your student records.
                  </p>
                </div>
              </div>

              <section className="stats-grid">
                <Stat
                  icon={<Users />}
                  value={total}
                  label="Total Students"
                  tone="blue"
                />

                <Stat
                  icon={<UserCheck />}
                  value={activeCount}
                  label="Active on this page"
                  tone="green"
                />

                <Stat
                  icon={<CalendarDays />}
                  value={students.filter(s =>
                    s.createdAt &&
                    new Date(s.createdAt).getMonth() === new Date().getMonth() &&
                    new Date(s.createdAt).getFullYear() === new Date().getFullYear()
                  ).length}
                  label="New this month (page)"
                  tone="purple"
                />

                <Stat
                  icon={<Activity />}
                  value={
                    total
                      ? `${Math.round(
                          (activeCount / Math.max(students.length, 1)) * 100
                        )}%`
                      : "—"
                  }
                  label="Active rate (page)"
                  tone="teal"
                />
              </section>

              <section className="panel dashboard-welcome">
                <div className="panel-heading">
                  <div>
                    <h2>
                      <BarChart3 size={20} />
                      Dashboard Overview
                    </h2>

                    <p className="muted">
                      Your student management summary.
                    </p>
                  </div>
                </div>

                <div className="dashboard-info">
                  <div className="dashboard-info-card">
                    <span className="info-icon">
                      <Users size={22} />
                    </span>

                    <div>
                      <h3>{total} Students</h3>
                      <p className="muted">
                        Total student records in your system.
                      </p>
                    </div>
                  </div>

                  <div className="dashboard-info-card">
                    <span className="info-icon">
                      <CheckCircle2 size={22} />
                    </span>

                    <div>
                      <h3>{activeCount} Active</h3>
                      <p className="muted">
                        Active students on the current page.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="dashboard-action">
                  <button
                    className="secondary"
                    onClick={() => {
                      setActivePage("students");
                      setPage(1);
                      loadStudents(1, search, sort);
                    }}
                  >
                    View All Students
                    <ArrowRight size={17} />
                  </button>
                </div>
              </section>
            </>
          )}

          {/* STUDENTS PAGE */}
          {activePage === "students" && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">MANAGEMENT</span>
                  <h1>Students</h1>
                  <p className="muted">
                    View, search and manage student records.
                  </p>
                </div>
              </div>

              <section className="stats-grid">
                <Stat
                  icon={<Users />}
                  value={total}
                  label="Total Students"
                  tone="blue"
                />

                <Stat
                  icon={<CheckCircle2 />}
                  value={activeCount}
                  label="Active on this page"
                  tone="green"
                />

                <Stat
                  icon={<Clock />}
                  value={students.length}
                  label="Records displayed"
                  tone="purple"
                />
              </section>

              <section className="panel" id="students">
                <div className="panel-heading">
                  <div>
                    <h2>
                      <Users size={20} />
                      All Students
                    </h2>

                    <p className="muted">
                      Manage, search and update your student records.
                    </p>
                  </div>

                  <div className="filters">
                    <select
                      value={sort}
                      onChange={e => setSort(e.target.value)}
                    >
                      <option value="name">Sort by name</option>
                      <option value="marks">Sort by marks</option>
                    </select>
                  </div>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Student</th>
                        <th>Roll Number</th>
                        <th>Email</th>
                        <th>Marks</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {students.map((student, index) => (
                        <tr key={student._id}>
                          <td>{(page - 1) * 8 + index + 1}</td>

                          <td>
                            <div className="student-name">
                              <span className="mini-avatar">
                                {student.name?.charAt(0)}
                              </span>
                              {student.name}
                            </div>
                          </td>

                          <td>{student.rollNumber}</td>
                          <td>{student.email}</td>

                          <td>
                            {student.averageMarks ??
                              (student.marks?.length
                                ? Math.round(
                                    student.marks.reduce(
                                      (a, m) => a + m.score,
                                      0
                                    ) / student.marks.length
                                  )
                                : "—")}
                            %
                          </td>

                          <td>
                            <span
                              className={`status ${
                                student.isActive
                                  ? "active-status"
                                  : "inactive-status"
                              }`}
                            >
                              {student.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td>
                            <div className="actions">
                              <button
                                title="Edit"
                                onClick={() => beginEdit(student)}
                              >
                                <Pencil size={15} />
                              </button>

                              <button
                                title="Delete"
                                className="delete"
                                onClick={() => handleDelete(student._id)}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                      {!students.length && (
                        <tr>
                          <td colSpan="7" className="empty">
                            No students found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="table-footer">
                  <span>
                    Showing{" "}
                    {students.length ? (page - 1) * 8 + 1 : 0}–
                    {(page - 1) * 8 + students.length} of {total} students
                  </span>

                  <div className="pagination">
                    <button
                      disabled={page <= 1}
                      onClick={() => {
                        const p = page - 1;
                        setPage(p);
                        loadStudents(p);
                      }}
                    >
                      ‹
                    </button>

                    <span>
                      {page} / {totalPages}
                    </span>

                    <button
                      disabled={page >= totalPages}
                      onClick={() => {
                        const p = page + 1;
                        setPage(p);
                        loadStudents(p);
                      }}
                    >
                      ›
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}

          <div className="bottom-note">
            <span>
              <Activity size={16} />
              Live student records from MongoDB
            </span>

            <span>Studexa · Secure REST API</span>
          </div>
        </div>
      </main>

      {/* ADD / EDIT STUDENT MODAL */}
      {showForm && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) {
              closeForm();
            }
          }}
        >
          <section className="student-modal">
            <div className="modal-heading">
              <div>
                <span className="eyebrow">
                  {editingId ? "UPDATE RECORD" : "NEW RECORD"}
                </span>

                <h2>
                  {editingId ? "Edit student" : "Add student"}
                </h2>
              </div>

              <button
                type="button"
                className="icon-button"
                onClick={closeForm}
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleSave} className="student-form">
              <label>
                Full name *
                <input
                  required
                  value={form.name}
                  onChange={e =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Enter full name"
                />
              </label>

              <label>
                Roll number *
                <input
                  required
                  value={form.rollNumber}
                  onChange={e =>
                    setForm({
                      ...form,
                      rollNumber: e.target.value
                    })
                  }
                  placeholder="e.g. R001"
                />
              </label>

              <label>
                Email address *
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={e =>
                    setForm({ ...form, email: e.target.value })
                  }
                  placeholder="student@example.com"
                />
              </label>

              <label>
                Subject
                <input
                  value={form.subject}
                  onChange={e =>
                    setForm({ ...form, subject: e.target.value })
                  }
                  placeholder="e.g. Computer Science"
                />
              </label>

              <label>
                Marks (0–100)
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={form.score}
                  onChange={e =>
                    setForm({ ...form, score: e.target.value })
                  }
                  placeholder="Enter marks"
                />
              </label>

              <label>
                Enrollment date
                <input
                  type="date"
                  value={form.enrolledAt}
                  onChange={e =>
                    setForm({
                      ...form,
                      enrolledAt: e.target.value
                    })
                  }
                />
              </label>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={Boolean(form.isActive)}
                  onChange={e =>
                    setForm({
                      ...form,
                      isActive: e.target.checked
                    })
                  }
                />
                Active student
              </label>

              <div className="form-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button className="primary" disabled={busy}>
                  {busy
                    ? "Saving..."
                    : editingId
                      ? "Update Student"
                      : "Add Student"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function Stat({ icon, value, label, tone }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>
        {icon}
      </div>

      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
