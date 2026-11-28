function NotFound() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#08111F",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        color: "white",
        flexDirection: "column",
      }}
    >
      <h1
        style={{
          fontSize: "100px",
          color: "#E50914",
        }}
      >
        404
      </h1>

      <h2>Page Not Found</h2>
    </div>
  );
}

export default NotFound;