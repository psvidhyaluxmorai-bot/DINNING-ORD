
const USERNAME_RE = /^[A-Za-z0-9_.-]{3,30}$/;

const PASSWORD_RE =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;

const EMAIL_RE =
  /^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?$/i;

function isValidEmailFormat(value) {
  const email = value.trim().toLowerCase();
  return email.length <= 120 && EMAIL_RE.test(email);
}

export function normalizeUsername(value = '') {
  return value.replace(/\s+/g, '');
}

export function normalizePhone(value = '') {
  const raw = value.trim();

  if (!/^\+?[0-9\s()-]+$/.test(raw)) return '';

  let digits = raw.replace(/\D/g, '');

  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }

  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : '';
}

export function validateProfileFields(values) {
  const errors = {};
  const normalized = { ...values };

  normalized.first_name = (values.first_name || '')
    .trim()
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ');

  normalized.username = normalizeUsername(values.username || '');
  normalized.email = (values.email || '').trim().toLowerCase();
  normalized.phone = (values.phone || '').trim();

  // Name validation
  if (normalized.first_name.length < 2) {
    errors.first_name = 'Name must contain at least 2 characters.';
  } else if (normalized.first_name.length > 50) {
    errors.first_name = 'Name cannot exceed 50 characters.';
  }

  // Username validation
  if (!USERNAME_RE.test(normalized.username)) {
    errors.username =
      'Use 3-30 letters, numbers, dots, underscores or hyphens.';
  }

  // Email validation
  if (!isValidEmailFormat(normalized.email)) {
    errors.email = 'Enter an email address in a valid format.';
  }

  // Phone validation
  const phone = normalizePhone(normalized.phone);

  if (!phone) {
    errors.phone =
      'Enter a valid 10-digit mobile number starting with 6-9.';
  } else {
    normalized.phone = phone;
  }


  return { errors, normalized };
}

export function validatePasswordFields(password = '', confirmPassword = '') {
  const errors = {};

  if (!PASSWORD_RE.test(password)) {
    errors.password = 'Use 8-64 characters with uppercase, lowercase, number and symbol.';
  }

  if (!confirmPassword) {

    errors.confirm_password = 'Confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirm_password = 'Passwords do not match.';
  }

  return errors;
}

export function validateAccountFields(values) {
  const { errors, normalized } = validateProfileFields(values);
  normalized.password = values.password || '';
  normalized.confirm_password = values.confirm_password || '';

  Object.assign(errors, validatePasswordFields(normalized.password, normalized.confirm_password));

  return { errors, normalized };
}

export function accountErrorMessage(
  data,
  fallback = 'Unable to save the account.'
) {
  if (!data || typeof data !== 'object') return fallback;

  if (data.detail) return data.detail;

  const messages = Object.values(data).flatMap((value) =>
    Array.isArray(value)
      ? value
      : value && typeof value === 'object'
        ? Object.values(value).flat()
        : [value]
  );

  return messages.filter(Boolean).join(' ') || fallback;
}
