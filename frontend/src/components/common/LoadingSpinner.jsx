function LoadingSpinner() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#08111F",
        color: "white",
        fontSize: "24px",
        fontWeight: "bold",
      }}
    >
      Loading...
    </div>
  );
}

export default LoadingSpinner;