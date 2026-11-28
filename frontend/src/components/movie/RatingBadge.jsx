function RatingBadge({ rating }) {
  return (
    <div
      style={{
        display: "inline-block",
        background: "#FFD700",
        color: "#000",
        padding: "8px 16px",
        borderRadius: "20px",
        fontWeight: "bold",
        marginBottom: "15px",
      }}
    >
      ⭐ {rating.toFixed(1)}
    </div>
  );
}

export default RatingBadge;