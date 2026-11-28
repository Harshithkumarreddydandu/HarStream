function UploadProgress({ progress, status }) {
  return (
    <div
      style={{
        width: "100%",
        marginTop: "20px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "10px",
          color: "white",
        }}
      >
        <span>{status}</span>
        <span>{progress}%</span>
      </div>

      <div
        style={{
          width: "100%",
          height: "12px",
          background: "#1f2937",
          borderRadius: "10px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${progress}%`,
            height: "100%",
            background: "#E50914",
            transition: "0.3s",
          }}
        />
      </div>
    </div>
  );
}

export default UploadProgress;