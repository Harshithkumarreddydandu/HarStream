import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="screen-footer">
      <div>
        <Link to="/" className="screen-brand">HarStream</Link>
        <span>Built by Harshith</span>
      </div>
      <nav aria-label="Footer navigation">
        <Link to="/movies">Browse</Link>
        <Link to="/watch-window">Watch Window</Link>
        <Link to="/demo">Interactive demo</Link>
      </nav>
    </footer>
  );
}

export default Footer;
