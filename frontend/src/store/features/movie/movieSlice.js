import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  trending: [],
  topRated: [],
  action: [],
  comedy: [],
  romance: [],
  scifi: [],
  loading: false,
  error: null,
};

const movieSlice = createSlice({
  name: "movies",
  initialState,
  reducers: {
    setTrending: (state, action) => {
      state.trending = action.payload;
    },

    setTopRated: (state, action) => {
      state.topRated = action.payload;
    },

    setActionMovies: (state, action) => {
      state.action = action.payload;
    },

    setComedyMovies: (state, action) => {
      state.comedy = action.payload;
    },

    setRomanceMovies: (state, action) => {
      state.romance = action.payload;
    },

    setSciFiMovies: (state, action) => {
      state.scifi = action.payload;
    },

    setLoading: (state, action) => {
      state.loading = action.payload;
    },

    setError: (state, action) => {
      state.error = action.payload;
    },
  },
});

export const {
  setTrending,
  setTopRated,
  setActionMovies,
  setComedyMovies,
  setRomanceMovies,
  setSciFiMovies,
  setLoading,
  setError,
} = movieSlice.actions;

export default movieSlice.reducer;