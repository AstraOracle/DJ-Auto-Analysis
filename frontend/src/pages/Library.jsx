import React, { useState, useEffect } from 'react';
import { getPlaylists, updatePlaylist } from '../services/api';
import PlaylistBuilder from '../components/PlaylistBuilder';

function Library() {
  const [playlists, setPlaylists] = useState([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPlaylists();
  }, []);

  const loadPlaylists = async () => {
    setLoading(true);
    try {
      const data = await getPlaylists();

      // ✅ Filter out playlists with no tracks
      const filtered = data.filter(p => Array.isArray(p.tracks) && p.tracks.length > 0);

      setPlaylists(filtered);
    } catch (error) {
      console.error('Error loading playlists:', error);
      alert('Failed to load playlists: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handlePlaylistUpdate = async (updatedPlaylist) => {
    try {
      if (updatedPlaylist.playlistId) {
        const result = await updatePlaylist(updatedPlaylist.playlistId, updatedPlaylist);
        setPlaylists(prev =>
          prev
            .map(p => (p.playlistId === result.playlistId ? result : p))
            .filter(p => Array.isArray(p.tracks) && p.tracks.length > 0) // ✅ Remove empty after update
        );
        setSelectedPlaylist(result.tracks.length > 0 ? result : null);
      } else {
        setPlaylists(prev => [
          ...prev.filter(p => Array.isArray(p.tracks) && p.tracks.length > 0),
          updatedPlaylist
        ]);
        setSelectedPlaylist(updatedPlaylist);
      }
    } catch (error) {
      console.error('Error updating playlist:', error);
      alert('Failed to update playlist: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleTracksReordered = (newTracksOrder) => {
    setSelectedPlaylist(prev => ({
      ...prev,
      tracks: newTracksOrder
    }));
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading py-12 text-center text-gray-400">
          Loading playlists...
        </div>
      </div>
    );
  }

  return (
    <div className="container py-6">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Your DJ Library</h2>
        <p className="text-gray-400">Manage and optimize your saved playlists</p>
      </div>

      {!selectedPlaylist ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {playlists.length > 0 ? (
            playlists.map(playlist => (
              <div
                key={playlist.playlistId}
                className="card cursor-pointer hover:border-purple-500 transition-colors p-4"
                onClick={() => setSelectedPlaylist(playlist)}
              >
                <h3 className="text-xl font-semibold text-white mb-2">
                  {playlist.playlistName}
                </h3>
                <p className="text-gray-400 mb-4">
                  {playlist.tracks.length} tracks
                </p>
                <div className="flex justify-between items-center">
                  <span
                    className={`font-medium ${
                      playlist.setScore >= 80
                        ? 'text-green-400'
                        : playlist.setScore >= 60
                        ? 'text-yellow-400'
                        : 'text-red-400'
                    }`}
                  >
                    Score: {playlist.setScore}%
                  </span>
                  <span className="text-gray-500 text-sm">
                    {new Date(playlist.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <div className="text-6xl mb-4">🎵</div>
              <p className="text-gray-400 text-lg mb-2">
                No playlists saved yet
              </p>
              <p className="text-gray-500">
                Create your first playlist on the Home page
              </p>
            </div>
          )}
        </div>
      ) : (
        <div>
          <div className="flex justify-between items-center mb-4">
            <button
              onClick={() => setSelectedPlaylist(null)}
              className="btn btn-outline"
            >
              ← Back to Library
            </button>
            <div className="text-sm text-gray-400">
              Last updated:{' '}
              {new Date(selectedPlaylist.updatedAt).toLocaleString()}
            </div>
          </div>

          <PlaylistBuilder
            tracks={selectedPlaylist.tracks}
            playlistName={selectedPlaylist.playlistName}
            playlistId={selectedPlaylist.playlistId}
            onPlaylistNameChange={(name) =>
              setSelectedPlaylist((prev) => ({
                ...prev,
                playlistName: name,
              }))
            }
            onTrackUpdated={(track) =>
              handlePlaylistUpdate({
                ...selectedPlaylist,
                tracks: selectedPlaylist.tracks.map((t) =>
                  t.trackId === track.trackId ? track : t
                ),
              })
            }
            onTrackRemoved={(trackId) =>
              handlePlaylistUpdate({
                ...selectedPlaylist,
                tracks: selectedPlaylist.tracks.filter(
                  (t) => t.trackId !== trackId
                ),
              })
            }
            onTracksReordered={handleTracksReordered}
            onPlaylistUpdate={handlePlaylistUpdate}
            isSavedPlaylist={true}
          />
        </div>
      )}
    </div>
  );
}

export default Library;
