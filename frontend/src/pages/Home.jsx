import React, { useState, useEffect } from 'react';
import TrackForm from '../components/TrackForm';
import PlaylistBuilder from '../components/PlaylistBuilder';

function Home() {
  const [currentTracks, setCurrentTracks] = useState([]);
  const [playlistName, setPlaylistName] = useState('');

  // Load tracks from localStorage on component mount
  useEffect(() => {
    const savedTracks = localStorage.getItem('currentTracks');
    const savedPlaylistName = localStorage.getItem('currentPlaylistName');
    
    if (savedTracks) {
      setCurrentTracks(JSON.parse(savedTracks));
    }
    if (savedPlaylistName) {
      setPlaylistName(savedPlaylistName);
    }
  }, []);

  // Save tracks to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('currentTracks', JSON.stringify(currentTracks));
  }, [currentTracks]);

  // Save playlist name to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('currentPlaylistName', playlistName);
  }, [playlistName]);

  const handleTrackAdded = (newTrack) => {
    setCurrentTracks(prev => [...prev, newTrack]);
  };

  const handleTrackUpdated = (updatedTrack) => {
    setCurrentTracks(prev => 
      prev.map(track => 
        track.trackId === updatedTrack.trackId ? updatedTrack : track
      )
    );
  };

  const handleTrackRemoved = (trackId) => {
    setCurrentTracks(prev => prev.filter(track => track.trackId !== trackId));
  };

  // CRITICAL FIX: This function MUST update the tracks state completely
  const handleTracksReordered = (newTracksOrder) => {
    console.log('Reordering tracks from:', currentTracks);
    console.log('Reordering tracks to:', newTracksOrder);
    
    // Completely replace the tracks array with the new order
    setCurrentTracks([...newTracksOrder]);
    
    // Force immediate localStorage update
    localStorage.setItem('currentTracks', JSON.stringify(newTracksOrder));
  };

  const clearAllTracks = () => {
    if (window.confirm('Are you sure you want to clear all tracks?')) {
      setCurrentTracks([]);
      setPlaylistName('');
    }
  };

  return (
    <div className="container">
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">
              Create Your DJ Set
            </h2>
            <p className="text-gray-400">
              Add tracks and let AI analyze them for BPM, Key, Energy, and Genre
            </p>
          </div>
          {currentTracks.length > 0 && (
            <button
              onClick={clearAllTracks}
              className="btn btn-danger"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg-grid-cols-2 gap-8">
        <div>
          <TrackForm onTrackAdded={handleTrackAdded} />
        </div>
        
        <div>
          <PlaylistBuilder
            tracks={currentTracks}
            playlistName={playlistName}
            onPlaylistNameChange={setPlaylistName}
            onTrackUpdated={handleTrackUpdated}
            onTrackRemoved={handleTrackRemoved}
            onTracksReordered={handleTracksReordered}
          />
        </div>
      </div>
    </div>
  );
}

export default Home;