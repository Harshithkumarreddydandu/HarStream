export const saveContinueWatching = (movie) => {
  let list = JSON.parse(localStorage.getItem("continueWatching")) || [];

  // Remove existing duplicate
  list = list.filter((m) => m.id !== movie.id);

  // Add to beginning
  list.unshift(movie);

  // Keep only latest 12
  list = list.slice(0, 12);

  localStorage.setItem(
    "continueWatching",
    JSON.stringify(list)
  );
};

export const getContinueWatching = () => {
  return (
    JSON.parse(localStorage.getItem("continueWatching")) || []
  );
};