
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

import { api, fieldErrors } from '../../services/api.js';
import {
  accountErrorMessage,
  validateAccountFields,
} from '../../utils/validation.js';

import loginBg from '../assets/login2.png';

import './LoginPage.css';

const INITIAL_FORM = {
  first_name: '',
  username: '',
  email: '',
  phone: '',
  password: '',
  confirm_password: '',
};

export default function ManagerRegister() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Independent visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [passwordPreview, setPasswordPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  const passwordVisibilityTimer = useRef(null);

  useEffect(() => {
    return () => {
      window.clearTimeout(passwordVisibilityTimer.current);
    };
  }, []);

  // Input change handler
  const handleChange = (event) => {
    const { name } = event.target;

    const value =
      name === 'phone'
        ? event.target.value.replace(/\D/g, '').slice(0, 10)
        : event.target.value;

    // Show the last typed character briefly
    if (name === 'password' || name === 'confirm_password') {
      const character = event.nativeEvent.data?.slice(-1) || '';

      setPasswordPreview(
        character ? { field: name, character } : null
      );

      window.clearTimeout(passwordVisibilityTimer.current);

      passwordVisibilityTimer.current = character
        ? window.setTimeout(() => {
            setPasswordPreview(null);
            passwordVisibilityTimer.current = null;
          }, 800)
        : null;
    }

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: '',
    }));

    setError('');
  };

  // Toggle main password only
  const togglePassword = () => {
    window.clearTimeout(passwordVisibilityTimer.current);
    passwordVisibilityTimer.current = null;
    setPasswordPreview(null);

    setShowPassword((previous) => !previous);
  };

  // Toggle confirm password only
  const toggleConfirmPassword = () => {
    window.clearTimeout(passwordVisibilityTimer.current);
    passwordVisibilityTimer.current = null;
    setPasswordPreview(null);

    setShowConfirmPassword((previous) => !previous);
  };

  // Submit registration
  const handleSubmit = async (event) => {
    event.preventDefault();

    const result = validateAccountFields(formData);

    if (Object.keys(result.errors).length) {
      setErrors(result.errors);
      setError(Object.values(result.errors)[0]);
      return;
    }

    setLoading(true);
    setError('');
    setErrors({});
    setSuccess('');

    try {
      const response = await api('auth/register-owner/', {
        method: 'POST',
        token: null,
        body: result.normalized,
      });

      if (!response.ok) {
        setErrors(fieldErrors(response.data));

        setError(
          accountErrorMessage(
            response.data,
            'Registration failed.'
          )
        );

        return;
      }

      setSuccess('Owner account created. You can log in now.');

      window.setTimeout(() => {
        navigate('/login');
      }, 2200);
    } catch (err) {
      setError(
        err?.message || 'Unable to connect to the server.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="lux-login-page lux-register-page"
      style={{
        '--login-background': `url("${loginBg}")`,
      }}
    >
      <div className="lux-background-overlay" />

      <main className="lux-register-shell">
        <section
          className="lux-login-card lux-register-card"
          aria-labelledby="owner-register-title"
        >

          {/* Brand Icon */}
          <div className="lux-login-icon" aria-hidden="true">
            <span>♛</span>
          </div>

          {/* Header */}
          <header className="lux-register-header">
            <h1 id="owner-register-title">
              Create Owner Account
            </h1>

            <p>
              Register to access your owner dashboard
            </p>
          </header>

          <form onSubmit={handleSubmit} noValidate>

            {/* Full Name */}
            <div className="lux-field">
              <label htmlFor="register_first_name">
                Full Name
              </label>

              <div className="lux-input-wrapper">
                <span className="lux-input-icon" aria-hidden="true">
                  ♙
                </span>

                <input
                  id="register_first_name"
                  type="text"
                  name="first_name"
                  placeholder="Enter your name"
                  value={formData.first_name}
                  onChange={handleChange}
                  autoComplete="name"
                  aria-invalid={Boolean(errors.first_name)}
                />
              </div>

              {errors.first_name && (
                <span className="lux-field-error">
                  {errors.first_name}
                </span>
              )}
            </div>

            {/* Username */}
            <div className="lux-field">
              <label htmlFor="register_username">
                Username
              </label>

              <div className="lux-input-wrapper">
                <span className="lux-input-icon" aria-hidden="true">
                  ♙
                </span>

                <input
                  id="register_username"
                  type="text"
                  name="username"
                  placeholder="Choose a username"
                  value={formData.username}
                  onChange={handleChange}
                  autoComplete="username"
                  aria-invalid={Boolean(errors.username)}
                />
              </div>

              {errors.username && (
                <span className="lux-field-error">
                  {errors.username}
                </span>
              )}
            </div>

            {/* Email */}
            <div className="lux-field">
              <label htmlFor="register_email">
                Email
              </label>

              <div className="lux-input-wrapper">
                <span className="lux-input-icon" aria-hidden="true">
                  ✉
                </span>

                <input
                  id="register_email"
                  type="email"
                  name="email"
                  placeholder="Enter email"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                />
              </div>

              {errors.email && (
                <span className="lux-field-error">
                  {errors.email}
                </span>
              )}
            </div>

            {/* Phone Number */}
            <div className="lux-field">
              <label htmlFor="register_phone">
                Phone Number
              </label>

              <div className="lux-input-wrapper">
                <span className="lux-input-icon" aria-hidden="true">
                  ☎
                </span>

                <input
                  id="register_phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  name="phone"
                  placeholder="Enter 10-digit mobile number"
                  value={formData.phone}
                  onChange={handleChange}
                  autoComplete="tel-national"
                  aria-invalid={Boolean(errors.phone)}
                />
              </div>

              {errors.phone && (
                <span className="lux-field-error">
                  {errors.phone}
                </span>
              )}
            </div>

            {/* Password */}
            <div className="lux-field">
              <label htmlFor="register_password">
                Password
              </label>

              <div className="lux-input-wrapper lux-register-password-wrapper">

                <button
                  type="button"
                  className="lux-password-toggle"
                  onClick={togglePassword}
                  aria-label={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                  title={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                >
                  {showPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>

                <input
                  id="register_password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Create password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.password)}
                />

                {!showPassword &&
                  passwordPreview?.field === 'password' && (
                    <span
                      className="lux-password-preview"
                      aria-hidden="true"
                    >
                      {passwordPreview.character}
                    </span>
                  )}
              </div>

              {errors.password && (
                <span className="lux-field-error">
                  {errors.password}
                </span>
              )}
            </div>

            {/* Confirm Password */}
            <div className="lux-field lux-register-confirm-field">
              <label htmlFor="register_confirm_password">
                Confirm Password
              </label>

              <div className="lux-input-wrapper lux-register-password-wrapper">

                <button
                  type="button"
                  className="lux-password-toggle"
                  onClick={toggleConfirmPassword}
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  title={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>

                <input
                  id="register_confirm_password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirm_password"
                  placeholder="Confirm password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.confirm_password)}
                />

                {!showConfirmPassword &&
                  passwordPreview?.field === 'confirm_password' && (
                    <span
                      className="lux-password-preview"
                      aria-hidden="true"
                    >
                      {passwordPreview.character}
                    </span>
                  )}
              </div>

              {errors.confirm_password && (
                <span className="lux-field-error">
                  {errors.confirm_password}
                </span>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="lux-alert" role="alert">
                {error}
              </div>
            )}

            {/* Success */}
            {success && (
              <div className="lux-register-success" role="status">
                {success}
              </div>
            )}

            {/* Create Account Button */}
            <button
              type="submit"
              className="lux-login-button"
              disabled={loading}
            >
              {loading
                ? 'Creating Owner Account...'
                : 'Create Owner Account'}

              {!loading && (
                <span
                  className="lux-login-button-icon"
                  aria-hidden="true"
                >
                  ➜
                </span>
              )}
            </button>
          </form>

          {/* Login Link */}
          <div className="lux-register-login-link">
            <span>Already have an account?</span>
            <Link to="/login">Login</Link>
          </div>

          {/* Copyright */}
          <p className="lux-copyright">
            © 2026 Lux Cafe
          </p>

        </section>
      </main>
    </div>
  );
}
