import { useState, useEffect } from "react";
import { useAuth } from "../../hooks/useAuth";
import { toggleWatchlist, getWatchlist } from "../../services/videoService";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { toast } from "react-hot-toast";

function FavoriteButton({ movieId, title, posterPath, type }) {
  const { isAuthenticated } = useAuth();
  const [favorite, setFavorite] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    
    async function checkFavorites() {
      try {
        const list = await getWatchlist();
        const exists = list.some((item) => item.movieId === String(movieId));
        setFavorite(exists);
      } catch (err) {
        console.warn("Failed to check watchlist:", err);
      }
    }
    checkFavorites();
  }, [movieId, isAuthenticated]);

  const handleToggle = async () => {
    if (!isAuthenticated) {
      toast.error("Please log in to add items to your watchlist!");
      return;
    }

    setLoading(true);
    try {
      const data = await toggleWatchlist(movieId, title, posterPath, type);
      setFavorite(data.added);
      if (data.added) {
        toast.success("Added to My List!");
      } else {
        toast.success("Removed from My List.");
      }
    } catch (_err) {
      toast.error("Failed to update watchlist");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      style={{
        marginTop: "20px",
        padding: "12px 25px",
        borderRadius: "10px",
        border: "1px solid rgba(255, 255, 255, 0.15)",
        cursor: "pointer",
        background: favorite ? "rgba(229, 9, 20, 0.9)" : "rgba(255, 255, 255, 0.1)",
        color: "white",
        fontWeight: "bold",
        fontSize: "15px",
        display: "flex",
        alignItems: "center",
        gap: "10px",
        transition: "all 0.2s ease"
      }}
    >
      {favorite ? <FaHeart color="white" /> : <FaRegHeart />}
      {favorite ? "In My List" : "Add to My List"}
    </button>
  );
}

export default FavoriteButton;