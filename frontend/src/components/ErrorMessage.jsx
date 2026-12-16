// Error alert with optional retry; role=alert for screen readers.
export default function ErrorMessage({ message, onRetry, children }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
      <p>{message}</p>
      {onRetry && <button onClick={onRetry} className="mt-2 font-medium underline underline-offset-4">Thử lại</button>}
      {children}
    </div>
  );
}
