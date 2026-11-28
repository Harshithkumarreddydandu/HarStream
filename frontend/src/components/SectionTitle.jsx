function SectionTitle({ title, subtitle }) {
  return (
    <div style={{ margin: "40px 30px 20px" }}>
      <h2
        style={{
          color: "white",
          fontSize: "32px",
          fontWeight: "700",
        }}
      >
        {title}
      </h2>

      <p
        style={{
          color: "#9CA3AF",
          marginTop: "8px",
          fontSize: "16px",
        }}
      >
        {subtitle}
      </p>
    </div>
  );
}

export default SectionTitle;