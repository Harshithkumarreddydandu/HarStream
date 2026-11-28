import { z } from "zod";

export const movieIdParamSchema = z.object({
  id: z.string().uuid("Invalid movie ID format."),
});

export const movieSearchQuerySchema = z.object({
  q: z.string().optional(),
  genre: z.string().optional(),
  year: z.string().optional(),
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
});

export const movieUploadSchema = z.object({
  title: z.string().trim().min(1, "Movie title is required."),
  overview: z.string().trim().min(1, "Movie overview is required."),
  releaseYear: z.string().optional(),
  genres: z.string().optional(),
  cast: z.string().optional(),
});

export default {
  movieIdParamSchema,
  movieSearchQuerySchema,
  movieUploadSchema,
};
