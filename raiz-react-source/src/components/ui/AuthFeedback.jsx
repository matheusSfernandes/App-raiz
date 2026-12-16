export default function AuthFeedback({ feedback }) {
  return (
    <div className="auth-error">
      <div id="auth-error" role="alert">{feedback?.message}</div>
      <div role="status" style={{ color: 'var(--accent)' }}>{feedback?.success}</div>
    </div>
  );
}
