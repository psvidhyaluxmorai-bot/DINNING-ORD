
import React, { useEffect, useState } from "react";
import {
  normalizeUsername,
  validateAccountFields,
} from "../../utils/validation.js";
import "./Users.css";

// ========================================
// API CONFIGURATION
// ========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
)
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const USERS_API = `${API_BASE_URL}/api/users/`;

// ========================================
// GET JWT TOKEN
// ========================================

function getToken() {
  return (
    sessionStorage.getItem("token") ||
    sessionStorage.getItem("access") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("access") ||
    ""
  );
}

// ========================================
// API ERROR HANDLER
// ========================================

function getErrorMessage(data, status) {
  if (typeof data === "string") return data;

  if (data?.detail) return data.detail;

  if (data && typeof data === "object") {
    return Object.entries(data)
      .map(([key, value]) => {
        const message = Array.isArray(value)
          ? value.join(", ")
          : typeof value === "object" && value !== null
            ? JSON.stringify(value)
            : String(value);

        return `${key}: ${message}`;
      })
      .join("\n");
  }

  return `Request failed (${status})`;
}

// ========================================
// API REQUEST
// ========================================

async function requestUsers(method = "GET", body = null) {
  const token = getToken();

  if (!token) {
    throw new Error("Login session expired. Please login again.");
  }

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const options = {
    method,
    headers,
  };

  if (body !== null) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;

  try {
    response = await fetch(USERS_API, options);
  } catch {
    throw new Error(
      "Cannot connect to Django server. Please check your backend."
    );
  }

  const responseText = await response.text();

  let data = {};

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { detail: responseText };
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(
        "401 Unauthorized. Your login session is invalid or expired. Please login again."
      );
    }

    if (response.status === 403) {
      throw new Error(
        data.detail || "You do not have permission to manage users."
      );
    }

    throw new Error(getErrorMessage(data, response.status));
  }

  return data;
}

// ========================================
// FORMAT USER
// ========================================

function formatUser(user) {
  return {
    id: user.id,
    name: user.first_name || user.username || "Unknown",
    username: user.username || "",
    role: user.role
      ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
      : "Admin",
    status: user.is_active === false ? "Inactive" : "Active",
  };
}

// ========================================
// INITIAL FORM
// ========================================

const INITIAL_FORM = {
  name: "",
  username: "",
  email: "",
  phone: "",
  password: "",
  confirm_password: "",
  role: "waiter",
};

// ========================================
// VALIDATION FIELD MAPPING
// ========================================

const FIELD_MAP = {
  first_name: "name",
  name: "name",
  username: "username",
  email: "email",
  phone: "phone",
  password: "password",
  confirm_password: "confirm_password",
};

// ========================================
// MANAGER USERS COMPONENT
// ========================================

export default function ManagerUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});

  // ======================================
  // FETCH USERS
  // ======================================

  async function fetchUsers() {
    try {
      setLoading(true);
      setError("");

      const data = await requestUsers("GET");

      const userList = Array.isArray(data)
        ? data
        : Array.isArray(data.results)
          ? data.results
          : [];

      setUsers(userList.map(formatUser));
    } catch (err) {
      setError(err.message || "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  // ======================================
  // SEARCH USERS
  // ======================================

  const highlight = (value = "") => {
    const text = String(value);
    const term = search.trim();

    if (!term) return text;

    const at = text.toLowerCase().indexOf(term.toLowerCase());

    if (at < 0) return text;

    return (
      <>
        {text.slice(0, at)}
        <mark>{text.slice(at, at + term.length)}</mark>
        {text.slice(at + term.length)}
      </>
    );
  };

  const filteredUsers = users.filter((user) =>
    `${user.name} ${user.username} ${user.role}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // ======================================
  // OPEN FORM
  // ======================================

  function openForm() {
    setForm({ ...INITIAL_FORM });
    setFieldErrors({});
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  // ======================================
  // CLOSE FORM
  // ======================================

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setError("");
    setFieldErrors({});
  }

  // ======================================
  // HANDLE INPUT
  // ======================================

  function handleChange(event) {
    const name = event.target.dataset.field || event.target.name;
    const { value } = event.target;

    const cleaned =
      name === "username"
        ? normalizeUsername(value)
        : name === "phone"
          ? value.replace(/\D/g, "").slice(0, 10)
          : value;

    setForm((previous) => ({
      ...previous,
      [name]: cleaned,
    }));

    // Clear only the changed field's error
    setFieldErrors((previous) => ({
      ...previous,
      [name]: "",
      ...(name === "password" ? { confirm_password: "" } : {}),
    }));

    setError("");
  }

  // ======================================
  // VALIDATE FORM
  // ======================================

  function validateForm() {
    const result = validateAccountFields({
      ...form,
      first_name: form.name,
    });

    const errors = {};

    Object.entries(result.errors).forEach(([key, message]) => {
      const fieldName = FIELD_MAP[key];

      if (fieldName) {
        errors[fieldName] = message;
      }
    });

    if (!["waiter", "kitchen", "cashier"].includes(form.role)) {
      errors.role = "Please select a valid role.";
    }

    setFieldErrors(errors);

    return {
      errors,
      normalized: result.normalized,
      isValid: Object.keys(errors).length === 0,
    };
  }

  // ======================================
  // SERVER FIELD ERRORS
  // ======================================

  function handleServerErrors(err) {
    const message = err.message || "User creation failed.";

    const nextErrors = {};
    let generalError = "";

    // Extract Django field errors from "field: message" format
    message.split("\n").forEach((line) => {
      const separator = line.indexOf(":");

      if (separator === -1) {
        generalError += `${line} `;
        return;
      }

      const key = line.slice(0, separator).trim().toLowerCase();
      const value = line.slice(separator + 1).trim();
      const fieldName = FIELD_MAP[key];

      if (fieldName) {
        nextErrors[fieldName] = value;
      } else {
        generalError += `${line} `;
      }
    });

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors((previous) => ({
        ...previous,
        ...nextErrors,
      }));
    }

    if (generalError.trim()) {
      setError(generalError.trim());
    } else if (Object.keys(nextErrors).length === 0) {
      setError(message);
    }
  }

  // ======================================
  // CREATE USER
  // ======================================

  async function handleCreateUser(event) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    const validation = validateForm();

    if (!validation.isValid) {
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...validation.normalized,
        role: form.role,
      };

      const data = await requestUsers("POST", payload);

      if (!data || !data.id) {
        throw new Error(
          "User creation response is invalid. Check Django serializer."
        );
      }

      const createdUser = formatUser(data);

      setUsers((previous) => {
        if (previous.some((user) => user.id === createdUser.id)) {
          return previous;
        }

        return [...previous, createdUser];
      });

      setSuccess("User created successfully.");

      setForm({ ...INITIAL_FORM });
      setFieldErrors({});
      setShowForm(false);
    } catch (err) {
      handleServerErrors(err);
    } finally {
      setSaving(false);
    }
  }

  // ======================================
  // USER COUNTS
  // ======================================

  const activeCount = users.filter(
    (user) => user.status === "Active"
  ).length;

  const inactiveCount = users.filter(
    (user) => user.status === "Inactive"
  ).length;

  // ======================================
  // FIELD ERROR COMPONENT
  // ======================================

  function renderFieldError(field) {
    if (!fieldErrors[field]) return null;

    return (
      <small className="manager-users-field-error" role="alert">
        {fieldErrors[field]}
      </small>
    );
  }

  // ======================================
  // UI
  // ======================================

  return (
    <div className="manager-users-page">
      <header className="manager-users-header">
        <div>
          <h1>Users</h1>
          <p>Manage your staff and user accounts.</p>
        </div>

        <button
          type="button"
          className="manager-users-add-btn"
          onClick={openForm}
        >
          + Add User
        </button>
      </header>

      {success && (
        <p className="manager-users-success">{success}</p>
      )}

      {error && !showForm && (
        <p className="manager-users-error">{error}</p>
      )}

      {/* USER STATISTICS */}

      <section className="manager-users-stats">
        <div className="manager-users-stat">
          <p>Total Users</p>
          <h2>{users.length}</h2>
        </div>

        <div className="manager-users-stat">
          <p>Active Users</p>
          <h2>{activeCount}</h2>
        </div>

        <div className="manager-users-stat">
          <p>Inactive Users</p>
          <h2>{inactiveCount}</h2>
        </div>
      </section>

      {/* USERS TABLE */}

      <section className="manager-users-panel">
        <div className="manager-users-panel-header">
          <h2>All Users</h2>

          <input
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="manager-users-table-wrap">
          <table className="manager-users-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="manager-users-empty">
                    Loading users...
                  </td>
                </tr>
              ) : filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>{highlight(user.name)}</td>
                    <td>{highlight(user.username)}</td>
                    <td>{user.role}</td>

                    <td>
                      <span
                        className={`manager-users-status ${user.status.toLowerCase()}`}
                      >
                        {user.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="manager-users-action-label"
                        onClick={async () => {
                          try {
                            const response = await fetch(
                              `${API_BASE_URL}/api/users/${user.id}/`,
                              {
                                method: "PATCH",
                                headers: {
                                  Authorization: `Bearer ${getToken()}`,
                                  "Content-Type": "application/json",
                                },
                                body: JSON.stringify({
                                  is_active: user.status !== "Active",
                                }),
                              }
                            );

                            const result = await response
                              .json()
                              .catch(() => ({}));

                            if (!response.ok) {
                              window.alert(
                                result.detail || "Could not update access"
                              );
                            } else {
                              fetchUsers();
                            }
                          } catch {
                            window.alert("Unable to connect to server.");
                          }
                        }}
                      >
                        {user.status === "Active"
                          ? "Remove access"
                          : "Restore access"}
                      </button>

                      <button
                        type="button"
                        className="manager-users-action-label"
                        onClick={async () => {
                          const password = window.prompt(
                            `Enter a new password for ${user.username} (8-64 characters)`
                          );

                          if (!password) return;

                          try {
                            const response = await fetch(
                              `${API_BASE_URL}/api/users/${user.id}/password/`,
                              {
                                method: "POST",
                                headers: {
                                  Authorization: `Bearer ${getToken()}`,
                                  "Content-Type": "application/json",
                                },
                                body: JSON.stringify({ password }),
                              }
                            );

                            const result = await response
                              .json()
                              .catch(() => ({}));

                            if (!response.ok) {
                              window.alert(
                                result.password?.[0] ||
                                  result.detail ||
                                  "Password reset failed"
                              );
                            } else {
                              window.alert("Password reset successfully");
                            }
                          } catch {
                            window.alert("Unable to connect to server.");
                          }
                        }}
                      >
                        Reset password
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="manager-users-empty">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ADD USER MODAL */}

      {showForm && (
        <div className="manager-users-modal-overlay">
          <div className="manager-users-modal">
            <div className="manager-users-modal-header">
              <div>
                <h2>Add New User</h2>
                <p>Create a new staff account.</p>
              </div>

              <button
                type="button"
                className="manager-users-close"
                onClick={closeForm}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleCreateUser}
              autoComplete="off"
              noValidate
            >
              {/* NAME */}

              <div className="manager-users-form-group">
                <label htmlFor="create-user-name">Full Name</label>

                <input
                  id="create-user-name"
                  type="text"
                  name="create-user-name"
                  data-field="name"
                  placeholder="Enter full name"
                  value={form.name}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={50}
                  required
                  aria-invalid={Boolean(fieldErrors.name)}
                  className={fieldErrors.name ? "input-error" : ""}
                />

                {renderFieldError("name")}
              </div>

              {/* USERNAME */}

              <div className="manager-users-form-group">
                <label htmlFor="create-user-username">Username</label>

                <input
                  id="create-user-username"
                  type="text"
                  name="create-user-username"
                  data-field="username"
                  placeholder="Example: bala_123"
                  value={form.username}
                  onChange={handleChange}
                  minLength={3}
                  maxLength={30}
                  pattern="[A-Za-z0-9._-]{3,30}"
                  title="Use 3-30 characters: letters, numbers, dots, underscores and hyphens only."
                  autoComplete="off"
                  required
                  aria-invalid={Boolean(fieldErrors.username)}
                  className={fieldErrors.username ? "input-error" : ""}
                />

                <small>
                  3-30 characters: letters, numbers, . _ - only.
                </small>

                {renderFieldError("username")}
              </div>

              {/* EMAIL */}

              <div className="manager-users-form-group">
                <label htmlFor="create-user-email">Email</label>

                <input
                  id="create-user-email"
                  type="email"
                  name="create-user-email"
                  data-field="email"
                  placeholder="ravi.kumar@gmail.com"
                  value={form.email}
                  onChange={handleChange}
                  maxLength={120}
                  autoComplete="off"
                  required
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={fieldErrors.email ? "input-error" : ""}
                />

                {renderFieldError("email")}
              </div>

              {/* PHONE */}

              <div className="manager-users-form-group">
                <label htmlFor="create-user-phone">Phone Number</label>

                <input
                  id="create-user-phone"
                  type="tel"
                  name="create-user-phone"
                  data-field="phone"
                  inputMode="numeric"
                  placeholder="Enter 10-digit mobile number"
                  value={form.phone}
                  onChange={handleChange}
                  maxLength={10}
                  autoComplete="off"
                  required
                  aria-invalid={Boolean(fieldErrors.phone)}
                  className={fieldErrors.phone ? "input-error" : ""}
                />

                {renderFieldError("phone")}
              </div>

              {/* PASSWORD */}

              <div className="manager-users-form-group">
                <label htmlFor="create-user-password">Password</label>

                <input
                  id="create-user-password"
                  type="password"
                  name="create-user-password"
                  data-field="password"
                  placeholder="Example: Staff@123"
                  value={form.password}
                  onChange={handleChange}
                  minLength={8}
                  maxLength={64}
                  autoComplete="new-password"
                  required
                  aria-invalid={Boolean(fieldErrors.password)}
                  className={fieldErrors.password ? "input-error" : ""}
                />

                <small>
                  Use uppercase, lowercase, number and symbol.
                </small>

                {renderFieldError("password")}
              </div>

              {/* CONFIRM PASSWORD */}

              <div className="manager-users-form-group">
                <label htmlFor="create-user-confirm-password">
                  Confirm Password
                </label>

                <input
                  id="create-user-confirm-password"
                  type="password"
                  name="create-user-confirm-password"
                  data-field="confirm_password"
                  placeholder="Confirm password"
                  value={form.confirm_password}
                  onChange={handleChange}
                  maxLength={64}
                  autoComplete="new-password"
                  required
                  aria-invalid={Boolean(fieldErrors.confirm_password)}
                  className={
                    fieldErrors.confirm_password ? "input-error" : ""
                  }
                />

                {renderFieldError("confirm_password")}
              </div>

              {/* ROLE */}

              <div className="manager-users-form-group">
                <label htmlFor="create-user-role">Role</label>

                <select
                  id="create-user-role"
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.role)}
                  className={fieldErrors.role ? "input-error" : ""}
                >
                  <option value="waiter">Waiter</option>
                  <option value="kitchen">Kitchen</option>
                  <option value="cashier">Cashier</option>
                </select>

                {renderFieldError("role")}
              </div>

              {/* GENERAL ERROR */}

              {error && (
                <p className="manager-users-error" role="alert">
                  {error}
                </p>
              )}

              {/* FORM BUTTONS */}

              <div className="manager-users-form-actions">
                <button
                  type="button"
                  className="manager-users-cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="manager-users-create-btn"
                  disabled={saving}
                >
                  {saving ? "Creating..." : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
