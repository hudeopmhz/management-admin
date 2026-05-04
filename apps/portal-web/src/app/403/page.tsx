export default function ForbiddenPage() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ textAlign: "center", maxWidth: 520 }}>
        <h1 style={{ marginTop: 0 }}>403 - Forbidden</h1>
        <p>You do not have permission to access this section.</p>
      </div>
    </main>
  );
}
