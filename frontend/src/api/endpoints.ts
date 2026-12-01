import { api } from "./client";
import type {
  Episode,
  EpisodeInput,
  Genre,
  HomeResponse,
  Message,
  Paginated,
  Profile,
  ProfilePayload,
  RegisterPayload,
  Season,
  SeasonInput,
  TitleCard,
  TitleDetail,
  TitleInput,
  TitlesQuery,
  TokenPair,
  User,
  WatchProgress,
  WatchlistStatus,
} from "../types";

export const authApi = {
  login: (email: string, password: string) =>
    api.post<TokenPair>("/auth/login", { email, password }).then((r) => r.data),
  register: (payload: RegisterPayload) =>
    api.post<TokenPair>("/auth/register", payload).then((r) => r.data),
  me: () => api.get<User>("/auth/me").then((r) => r.data),
  logout: (refreshToken: string) =>
    api.post<Message>("/auth/logout", { refresh_token: refreshToken }).then((r) => r.data),
};

export const profilesApi = {
  list: () => api.get<Profile[]>("/profiles").then((r) => r.data),
  create: (payload: ProfilePayload) =>
    api.post<Profile>("/profiles", payload).then((r) => r.data),
  update: (profileId: string, payload: Partial<ProfilePayload>) =>
    api.patch<Profile>(`/profiles/${profileId}`, payload).then((r) => r.data),
  remove: (profileId: string) => api.delete(`/profiles/${profileId}`),
};

export const catalogApi = {
  genres: () => api.get<Genre[]>("/genres").then((r) => r.data),
  home: () => api.get<HomeResponse>("/titles/home").then((r) => r.data),
  titles: (params: TitlesQuery = {}) =>
    api.get<Paginated<TitleCard>>("/titles", { params }).then((r) => r.data),
  title: (slug: string) =>
    api.get<TitleDetail>(`/titles/${slug}`).then((r) => r.data),
};

export const watchlistApi = {
  list: () => api.get<TitleCard[]>("/watchlist").then((r) => r.data),
  ids: () => api.get<string[]>("/watchlist/ids").then((r) => r.data),
  add: (titleId: string) =>
    api.post<WatchlistStatus>(`/watchlist/${titleId}`).then((r) => r.data),
  remove: (titleId: string) => api.delete(`/watchlist/${titleId}`),
};

export const progressApi = {
  get: (titleId: string, episodeId?: string | null) =>
    api
      .get<WatchProgress | null>(`/progress/${titleId}`, {
        params: episodeId ? { episode_id: episodeId } : undefined,
      })
      .then((r) => r.data),
  save: (payload: {
    title_id: string;
    episode_id: string | null;
    position_seconds: number;
    duration_seconds: number;
  }) => api.put<WatchProgress>("/progress", payload).then((r) => r.data),
  remove: (titleId: string, episodeId?: string | null) =>
    api.delete(`/progress/${titleId}`, {
      params: episodeId ? { episode_id: episodeId } : undefined,
    }),
};

export const adminApi = {
  createGenre: (name: string) =>
    api.post<Genre>("/admin/genres", { name }).then((r) => r.data),
  updateGenre: (genreId: string, name: string) =>
    api.patch<Genre>(`/admin/genres/${genreId}`, { name }).then((r) => r.data),
  deleteGenre: (genreId: string) => api.delete(`/admin/genres/${genreId}`),

  createTitle: (payload: TitleInput) =>
    api.post<TitleDetail>("/admin/titles", payload).then((r) => r.data),
  updateTitle: (titleId: string, payload: Partial<TitleInput>) =>
    api.patch<TitleDetail>(`/admin/titles/${titleId}`, payload).then((r) => r.data),
  deleteTitle: (titleId: string) => api.delete(`/admin/titles/${titleId}`),

  createSeason: (titleId: string, payload: SeasonInput) =>
    api.post<Season>(`/admin/titles/${titleId}/seasons`, payload).then((r) => r.data),
  updateSeason: (seasonId: string, payload: Partial<SeasonInput>) =>
    api.patch<Season>(`/admin/seasons/${seasonId}`, payload).then((r) => r.data),
  deleteSeason: (seasonId: string) => api.delete(`/admin/seasons/${seasonId}`),

  createEpisode: (seasonId: string, payload: EpisodeInput) =>
    api.post<Episode>(`/admin/seasons/${seasonId}/episodes`, payload).then((r) => r.data),
  updateEpisode: (episodeId: string, payload: Partial<EpisodeInput>) =>
    api.patch<Episode>(`/admin/episodes/${episodeId}`, payload).then((r) => r.data),
  deleteEpisode: (episodeId: string) => api.delete(`/admin/episodes/${episodeId}`),
};
