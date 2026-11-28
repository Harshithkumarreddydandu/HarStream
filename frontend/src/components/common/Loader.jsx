import { ClipLoader } from "react-spinners";

function Loader() {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        padding: "60px",
      }}
    >
      <ClipLoader size={60} color="#2563EB" />
    </div>
  );
}

export default Loader;