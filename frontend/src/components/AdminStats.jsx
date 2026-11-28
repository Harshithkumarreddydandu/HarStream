import { useEffect, useState } from "react";
import axios from "axios";

function AdminStats() {
  const [stats, setStats] = useState({
    movies: 0,
    users: 0,
    views: 0,
  });

  useEffect(() => {
    let isMounted = true;
    const loadStats = async () => {
      try {
        const movies = await axios.get("http://localhost:5001/api/movies");
        if (isMounted) {
          setStats({
            movies: movies.data.length,
            users: 0,
            views: 0,
          });
        }
      } catch (err) {
        console.log(err);
      }
    };
    loadStats();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div
      style={{
        display: "flex",
        gap: "20px",
        flexWrap: "wrap",
        marginBottom: "40px",
      }}
    >
      <StatCard title="Movies" value={stats.movies} />
      <StatCard title="Users" value={stats.users} />
      <StatCard title="Views" value={stats.views} />
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div
      style={{
        background: "#111827",
        padding: "30px",
        borderRadius: "20px",
        minWidth: "220px",
      }}
    >
      <h2>{value}</h2>
      <p>{title}</p>
    </div>
  );
}

export default AdminStats;