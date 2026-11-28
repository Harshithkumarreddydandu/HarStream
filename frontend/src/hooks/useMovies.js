import { useEffect } from "react";
import { useDispatch } from "react-redux";

import {
setTrending,
setTopRated,
setActionMovies,
setComedyMovies,
setRomanceMovies,
setSciFiMovies
} from "../store/features/movie/movieSlice";

import {

getTrendingMovies,
getTopRatedMovies,
getActionMovies,
getComedyMovies,
getRomanceMovies,
getSciFiMovies

} from "../services/tmdbService";

export default function useMovies() {
  const dispatch = useDispatch();

  useEffect(() => {
    const loadMovies = async () => {
      dispatch(setTrending(await getTrendingMovies()));
      dispatch(setTopRated(await getTopRatedMovies()));
      dispatch(setActionMovies(await getActionMovies()));
      dispatch(setComedyMovies(await getComedyMovies()));
      dispatch(setRomanceMovies(await getRomanceMovies()));
      dispatch(setSciFiMovies(await getSciFiMovies()));
    };

    loadMovies();
  }, [dispatch]);
}