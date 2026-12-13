import React, { useState } from "react";
import {
  Tickets,
  Mail,
  LockKeyhole,
  UserRound,
  Eye,
  EyeOff,
  ArrowRight,
  X,
  CheckCircle2,
} from "lucide-react";
type Props = {
  register: boolean;
  busy: boolean;
  error: string;
  onClose: () => void;
  onSwitch: () => void;
  submit: React.FormEventHandler<HTMLFormElement>;
};

function PasswordField({
  confirm = false,
  register,
  value,
  change,
  invalid,
}: {
  confirm?: boolean;
  register: boolean;
  value: string;
  change: (s: string) => void;
  invalid: boolean;
}) {
  const [visible, toggle] = useState(false);
  const id = confirm ? "confirmPassword" : "password";
  const label = confirm ? "Confirm password" : "Password";
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className="inputIcon">
        <LockKeyhole />
        <input
          id={id}
          name={id}
          autoComplete={register ? "new-password" : "current-password"}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => change(e.target.value)}
          required
          minLength={8}
          aria-invalid={invalid}
          aria-describedby={register ? id + "Hint" : undefined}
          placeholder={
            confirm
              ? "Re-enter your password"
              : register
                ? "Choose a password"
                : "Enter your password"
          }
        />
        <button
          type="button"
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          onClick={() => toggle(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </div>
  );
}

export function AuthForm({
  register,
  busy,
  error,
  onClose,
  onSwitch,
  submit,
}: Props) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && confirm !== password;
  const tooLong = new TextEncoder().encode(password).length > 72;
  const short = password.length > 0 && password.length < 8;
  return (
    <form className="authForm" onSubmit={submit}>
      <div className="authBanner">
        <span className="brand">
          <Tickets />
          Gatherly
        </span>
        <button
          type="button"
          aria-label="Close"
          disabled={busy}
          onClick={onClose}
        >
          <X />
        </button>
        <h2>{register ? "Create your account" : "Welcome back"}</h2>
      </div>
      {register && (
        <div>
          <label htmlFor="fullName">Full name</label>
          <div className="inputIcon">
            <UserRound />
            <input
              name="fullName"
              id="fullName"
              required
              pattern=".*\S.*"
              maxLength={100}
              autoComplete="name"
              placeholder="Your full name"
            />
          </div>
        </div>
      )}
      <div>
        <label htmlFor="email">Email</label>
        <div className="inputIcon">
          <Mail />
          <input
            type="email"
            required
            id="email"
            name="email"
            autoComplete="username"
            maxLength={254}
            placeholder="you@example.com"
          />
        </div>
      </div>
      <PasswordField
        register={register}
        value={password}
        change={setPassword}
        invalid={tooLong || short}
      />
      {register && (
        <>
          <p
            id="passwordHint"
            className={"hint " + (short || tooLong ? "bad" : "")}
          >
            {tooLong ? "Use 72 bytes or fewer." : "Use at least 8 characters."}
          </p>
          <PasswordField
            confirm
            register
            value={confirm}
            change={setConfirm}
            invalid={mismatch}
          />
          <div id="confirmPasswordHint" className="hint" aria-live="polite">
            {mismatch ? (
              <span className="bad">Passwords do not match</span>
            ) : confirm ? (
              <span className="flex items-center gap-1 text-emerald-700">
                <CheckCircle2 />
                Passwords match
              </span>
            ) : null}
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button
        className="primary"
        disabled={busy || (register && (mismatch || short || tooLong))}
      >
        {busy ? "Please wait…" : register ? "Create account" : "Log in"}
        <ArrowRight />
      </button>
      <p className="switch">
        {register ? "Already have an account?" : "New to Gatherly?"}{" "}
        <button disabled={busy} type="button" onClick={onSwitch}>
          {register ? "Log in" : "Sign up"}
        </button>
      </p>
    </form>
  );
}
