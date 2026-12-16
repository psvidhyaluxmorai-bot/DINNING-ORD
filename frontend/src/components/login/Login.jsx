
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

import { useAuth } from '../../context/AuthContext.jsx';

import loginBg from '../assets/login2.png';

import './LoginPage.css';

export default function Login() {
  const navigate = useNavigate();
  const { user, login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [peekTimer, setPeekTimer] = useState(null);

  if (user) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  // Password input handler
  const handlePasswordChange = (e) => {
    const value = e.target.value;

    setPassword(value);
    setShowPassword(true);

    if (peekTimer) {
      clearTimeout(peekTimer);
    }

    const timer = setTimeout(() => {
      setShowPassword(false);
      setPeekTimer(null);
    }, 500);

    setPeekTimer(timer);
  };

  // Show / Hide password
  const togglePassword = () => {
    if (peekTimer) {
      clearTimeout(peekTimer);
      setPeekTimer(null);
    }

    setShowPassword((prev) => !prev);
  };

  // Login submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');

    if (!username.trim()) {
      setError('Please enter your username');
      return;
    }

    if (!password) {
      setError('Please enter your password');
      return;
    }

    try {
      setLoading(true);

      const result = await login(username.trim(), password);

      if (!result?.ok) {
        const data = result?.data || {};

        setError(
          result?.status === 429
            ? 'Too many attempts. Please wait a minute and try again.'
            : data.detail ||
              data.username?.[0] ||
              data.password?.[0] ||
              'Invalid username or password'
        );
      }
    } catch (err) {
      setError(err?.message || 'Unable to connect to the server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="lux-login-page"
      style={{
        '--login-background': `url("${loginBg}")`,
      }}
    >
      <div className="lux-background-overlay" />

      <div className="lux-login-container">

        {/* Brand */}
        <div className="lux-brand">
          <div className="lux-brand-top">

            <div className="lux-brand-icon">
              <span>♛</span>
            </div>

            <div className="lux-brand-text">
              Lux Cafe
            </div>

          </div>

          <p className="lux-brand-tagline">
            Good Food. Good Mood.
          </p>
        </div>

        {/* Login Card */}
        <div className="lux-login-card">

          <div className="lux-login-icon">
            <span>♛</span>
          </div>

          <h1>Welcome</h1>

          <p className="lux-login-subtitle">
            Login to continue your Dashboard
          </p>

          <form onSubmit={handleSubmit}>

            {/* Username */}
            <div className="lux-field">

              <label htmlFor="username">
                Username
              </label>

              <div className="lux-input-wrapper">

                <span className="lux-input-icon">
                  ♙
                </span>

                <input
                  id="username"
                  type="text"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value)
                  }
                  autoComplete="username"
                />

              </div>
            </div>

            {/* Password */}
            <div className="lux-field">

              <label htmlFor="password">
                Password
              </label>

              <div className="lux-input-wrapper lux-password-wrapper">

                {/* Left Eye Icon */}
                <button
                  type="button"
                  className="lux-password-toggle"
                  onClick={togglePassword}
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                  title={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                >
                  {showPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter password"
                  value={password}
                  onChange={handlePasswordChange}
                  autoComplete="current-password"
                />

              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="lux-alert">
                {error}
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              className="lux-login-button"
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'Login'}

              <span className="lux-login-button-icon">
                ➜
              </span>
            </button>

          </form>

          {/* Create Account */}
          <div className="lux-create-account">

            <span>
              Don't have an account?
            </span>

            <button
              type="button"
              onClick={() => navigate('/owner-register')}
            >
              Create Account
            </button>

          </div>

          {/* Copyright */}
          <p className="lux-copyright">
            © 2026 Lux Cafe
          </p>

        </div>
      </div>
    </div>
  );
}
