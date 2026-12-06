"use client";

import { useState } from "react";

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
  tabIndex?: number;
};

export default function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  required,
  disabled,
  hint,
  tabIndex,
}: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="pw-wrap">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          tabIndex={tabIndex}
          spellCheck={false}
          autoCapitalize="off"
        />
        <button
          type="button"
          className="pw-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          aria-controls={id}
          title={visible ? "Hide password" : "Show password"}
          disabled={disabled}
          tabIndex={tabIndex}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path
              className={visible ? "pw-slash" : "pw-slash on"}
              d="M4 4l16 16"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <span className="pw-toggle-text">{visible ? "Hide" : "Show"}</span>
        </button>
      </div>
      {hint && <p className="auth-hint">{hint}</p>}
    </div>
  );
}
