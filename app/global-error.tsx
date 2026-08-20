"use client";

/** Root-layout error boundary — must render its own <html>/<body>. */
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          background: "#1a120b",
          color: "#f3eada",
          fontFamily: "monospace",
          textAlign: "center",
          padding: "1rem",
        }}
      >
        <div>
          <p style={{ letterSpacing: "0.25em", fontSize: 12, opacity: 0.7 }}>
            ERROR SLIP
          </p>
          <p style={{ fontSize: 32, fontWeight: 700, margin: "12px 0" }}>
            Kuch toot gaya.
          </p>
          <p style={{ opacity: 0.8 }}>Something broke on our side.</p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 20,
              padding: "10px 24px",
              borderRadius: 9999,
              border: "none",
              background: "#ffad33",
              color: "#1a120b",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Try again / Phir se
          </button>
        </div>
      </body>
    </html>
  );
}
