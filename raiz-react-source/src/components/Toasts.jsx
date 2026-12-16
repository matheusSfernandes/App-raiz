export default function Toasts({ toasts }) {
  // Mantém uma única entrada por mensagem enquanto os avisos se sobrepõem.
  const announcements = new Map();
  for (const toast of toasts) {
    const key = typeof toast.msg === 'string' ? toast.msg : toast.id;
    if (!announcements.get(key)?.urgent) announcements.set(key, toast);
  }
  const messages = urgent => Array.from(announcements, ([key, toast]) =>
    Boolean(toast.urgent) === urgent ? <div key={key}>{toast.msg}</div> : null
  );

  return (
    <>
      <div className="sr-only" role="status" aria-atomic="false" aria-relevant="additions">{messages(false)}</div>
      <div className="sr-only" role="alert" aria-atomic="false" aria-relevant="additions">{messages(true)}</div>
      <div className="toast-container" aria-hidden="true">
        {toasts.map(t => (
          <div key={t.id} className="toast">{t.msg}</div>
        ))}
      </div>
    </>
  );
}
