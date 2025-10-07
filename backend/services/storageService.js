import { readFile, writeFile } from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');
const TRACKS_FILE = join(DATA_DIR, 'tracks.json');
const PLAYLISTS_FILE = join(DATA_DIR, 'playlists.json');

const ensureDataDir = () => {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
};

const readJSONFile = async (filePath) => {
  try {
    ensureDataDir();
    if (!existsSync(filePath)) {
      return [];
    }
    const data = await readFile(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading ${filePath}:`, error);
    return [];
  }
};

const writeJSONFile = async (filePath, data) => {
  try {
    ensureDataDir();
    await writeFile(filePath, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error(`Error writing ${filePath}:`, error);
    throw error;
  }
};

export const saveTrack = async (track) => {
  const tracks = await readJSONFile(TRACKS_FILE);
  const existingIndex = tracks.findIndex(t => t.trackId === track.trackId);
  
  if (existingIndex >= 0) {
    tracks[existingIndex] = track;
  } else {
    tracks.push(track);
  }
  
  await writeJSONFile(TRACKS_FILE, tracks);
  return track;
};

export const getTrack = async (trackId) => {
  const tracks = await readJSONFile(TRACKS_FILE);
  return tracks.find(t => t.trackId === trackId);
};

export const getTracks = async () => {
  return await readJSONFile(TRACKS_FILE);
};

export const savePlaylist = async (playlist) => {
  const playlists = await readJSONFile(PLAYLISTS_FILE);
  playlists.push(playlist);
  await writeJSONFile(PLAYLISTS_FILE, playlists);
  return playlist;
};

export const getPlaylists = async () => {
  return await readJSONFile(PLAYLISTS_FILE);
};

export const getPlaylist = async (playlistId) => {
  const playlists = await readJSONFile(PLAYLISTS_FILE);
  return playlists.find(p => p.playlistId === playlistId);
};

export const updatePlaylist = async (playlistId, updates) => {
  const playlists = await readJSONFile(PLAYLISTS_FILE);
  const index = playlists.findIndex(p => p.playlistId === playlistId);
  
  if (index === -1) {
    throw new Error('Playlist not found');
  }
  
  playlists[index] = { ...playlists[index], ...updates };
  await writeJSONFile(PLAYLISTS_FILE, playlists);
  return playlists[index];
};

export const deletePlaylist = async (playlistId) => {
  const playlists = await readJSONFile(PLAYLISTS_FILE);
  const filteredPlaylists = playlists.filter(p => p.playlistId !== playlistId);
  await writeJSONFile(PLAYLISTS_FILE, filteredPlaylists);
  return true;
};