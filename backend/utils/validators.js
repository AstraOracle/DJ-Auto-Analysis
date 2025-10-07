export const validateTrackInput = ({ artist, title, genre }) => {
  if (!artist || typeof artist !== 'string' || artist.trim().length === 0) {
    return 'Artist is required and must be a non-empty string';
  }
  
  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    return 'Title is required and must be a non-empty string';
  }
  
  if (genre && typeof genre !== 'string') {
    return 'Genre must be a string if provided';
  }
  
  if (artist.length > 200) {
    return 'Artist name too long (max 200 characters)';
  }
  
  if (title.length > 200) {
    return 'Title too long (max 200 characters)';
  }
  
  if (genre && genre.length > 100) {
    return 'Genre too long (max 100 characters)';
  }
  
  return null;
};

export const validatePlaylistInput = ({ playlistName, tracks }) => {
  if (!playlistName || typeof playlistName !== 'string' || playlistName.trim().length === 0) {
    return 'Playlist name is required and must be a non-empty string';
  }
  
  if (playlistName.length > 100) {
    return 'Playlist name too long (max 100 characters)';
  }
  
  if (!Array.isArray(tracks)) {
    return 'Tracks must be an array';
  }
  
  for (const track of tracks) {
    if (!track.trackId || typeof track.trackId !== 'string') {
      return 'Each track must have a valid trackId';
    }
  }
  
  return null;
};