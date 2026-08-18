'use client';

import { useState } from 'react';

/**
 * A password input with a show/hide eye toggle. Reusable anywhere a password is
 * entered (login, signup, confirm password, new password, reset). Keeps the
 * app's field styling (.fi2) and adds an accessible toggle button.
 */
export default function PasswordField({
  value,
  onChange,
  placeholder,
  autoComplete = 'current-password',
  disabled,
  onEnter,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  onEnter?: () => void;
  id?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <input
        id={id}
        className="fi2"
        style={{ paddingRight: 44, width: '100%' }}
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onEnter?.()}
        disabled={disabled}
      />
      <button
        type="button"
        aria-label={show ? 'Hide password' : 'Show password'}
        title={show ? 'Hide password' : 'Show password'}
        onClick={() => setShow((s) => !s)}
        style={{
          position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
          background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink3)',
          padding: 8, lineHeight: 0, fontSize: 18,
        }}
      >
        <i className={`ti ${show ? 'ti-eye-off' : 'ti-eye'}`} />
      </button>
    </div>
  );
}
