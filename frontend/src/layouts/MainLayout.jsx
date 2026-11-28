import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "./editorial.css";

function MainLayout({ children }) {
  return (
    <div className="screen-shell">
      <Navbar />
      {children}
      <Footer />
    </div>
  );
}

export default MainLayout;
