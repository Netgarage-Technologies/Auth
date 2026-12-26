"use client";
export function NetGarageSignIn({
  onSignIn,
  disabled = false,
}: {
  onSignIn: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSignIn}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        padding: "12px 18px",
        border: "1px solid #a1a1aa",
        borderRadius: 10,
        background: "white",
        color: "#18181b",
        fontWeight: 600,
        cursor: disabled ? "wait" : "pointer",
      }}
    >
      <span aria-hidden style={{ color: "#6d28d9" }}>
        NG
      </span>
      Sign in with NetGarage
    </button>
  );
}
