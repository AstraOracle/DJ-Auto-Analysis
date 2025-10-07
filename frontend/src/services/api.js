import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const analyzeTrack = async (artist, title, genre = '') => {
  const response = await api.post('/tracks/analyze', {
    artist,
    title,
    genre
  });
  return response.data;
};

export const createPlaylist = async (playlistData) => {
  const response = await api.post('/playlists', playlistData);
  return response.data;
};

export const getPlaylists = async () => {
  const response = await api.get('/playlists');
  return response.data;
};

export const updatePlaylist = async (playlistId, updates) => {
  const response = await api.put(`/playlists/${playlistId}`, updates);
  return response.data;
};

export const optimizePlaylist = async (playlistId, playlistData) => {
  const response = await api.post(`/playlists/${playlistId}/optimize`, playlistData);
  return response.data;
};

export default api;