/** Tipos compartidos con la API de NClone. */

export type TitleType = "movie" | "series";
export type SortOption = "recent" | "rating" | "az";

export interface Genre {
  id: string;
  name: string;
  slug: string;
}

export interface Episode {
  id: string;
  season_id: string;
  number: number;
  name: string;
  synopsis: string;
  runtime_minutes: number | null;
  still_url: string | null;
  video_url: string | null;
  release_date: string | null;
}

export interface Season {
  id: string;
  title_id: string;
  number: number;
  name: string;
  synopsis: string;
  poster_url: string | null;
  episodes: Episode[];
}

export interface TitleCard {
  id: string;
  slug: string;
  name: string;
  type: TitleType;
  release_year: number;
  maturity_rating: string;
  runtime_minutes: number | null;
  poster_url: string;
  backdrop_url: string | null;
  imdb_rating: number | null;
  is_featured: boolean;
  genres: Genre[];
}

export interface TitleDetail extends TitleCard {
  original_name: string | null;
  synopsis: string;
  trailer_url: string | null;
  video_url: string | null;
  director: string | null;
  cast: string[];
  country: string | null;
  seasons: Season[];
}

export interface HomeRow {
  key: string;
  title: string;
  items: TitleCard[];
}

export interface ContinueWatchingItem {
  title: TitleCard;
  episode: Episode | null;
  position_seconds: number;
  duration_seconds: number;
  percent: number;
  updated_at: string;
}

export interface HomeResponse {
  featured: TitleCard[];
  continue_watching: ContinueWatchingItem[];
  rows: HomeRow[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  is_superuser: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  name: string;
  avatar_color: string;
  is_kids: boolean;
  language: string;
  created_at: string;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface WatchProgress {
  id: string;
  title_id: string;
  episode_id: string | null;
  position_seconds: number;
  duration_seconds: number;
  completed: boolean;
  updated_at: string;
}

export interface WatchlistStatus {
  in_watchlist: boolean;
  detail: string;
}

export interface Message {
  detail: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name?: string | null;
}

export interface ProfilePayload {
  name: string;
  avatar_color: string;
  is_kids: boolean;
  language: string;
}

export interface TitlesQuery {
  query?: string;
  type?: TitleType;
  genre?: string;
  sort?: SortOption;
  page?: number;
  page_size?: number;
}

export interface TitleInput {
  name: string;
  original_name: string | null;
  slug?: string | null;
  synopsis: string;
  type: TitleType;
  release_year: number;
  maturity_rating: string;
  runtime_minutes: number | null;
  poster_url: string;
  backdrop_url: string | null;
  trailer_url: string | null;
  video_url: string | null;
  imdb_rating: number | null;
  director: string | null;
  cast: string[];
  country: string | null;
  is_featured: boolean;
  genre_ids: string[];
}

export interface SeasonInput {
  number: number;
  name?: string | null;
  synopsis?: string;
  poster_url?: string | null;
}

export interface EpisodeInput {
  number: number;
  name: string;
  synopsis?: string;
  runtime_minutes?: number | null;
  still_url?: string | null;
  video_url?: string | null;
  release_date?: string | null;
}
