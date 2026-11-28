import { Link, useLocation } from "react-router-dom";
import { FaRegCommentDots } from "react-icons/fa";
import { useAuth } from "../hooks/useAuth.js";
import HarAIChat from "./HarAIChat.jsx";
import MainLayout from "../layouts/MainLayout.jsx";

function AIRecommendation() {
  const { isAuthenticated } = useAuth();
  const { pathname, search } = useLocation();
  return (
    <MainLayout>
      {isAuthenticated ? <HarAIChat /> : (
        <main className="screen-page screen-library screen-ai-intro">
          <FaRegCommentDots aria-hidden="true" />
          <h1>Ask HarAI</h1>
          <p>Compare films, find something for a particular mood, or narrow your picks by runtime and genre.</p>
          <div className="screen-actions">
            <Link className="screen-button screen-button--primary" to="/login" state={{ returnTo: pathname + search }}>Sign in to chat</Link>
            <Link className="screen-button screen-button--glass" to="/movies">Browse films</Link>
          </div>
        </main>
      )}
    </MainLayout>
  );
}

export default AIRecommendation;
