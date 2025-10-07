import React, { useState } from 'react';
import { analyzeTrack } from '../services/api';

function TrackForm({ onTrackAdded }) {
  const [formData, setFormData] = useState({
    artist: '',
    title: '',
    genre: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.artist.trim() || !formData.title.trim()) {
      setError('Artist and Title are required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const track = await analyzeTrack(formData.artist, formData.title, formData.genre);
      onTrackAdded(track);
      
      // Reset form
      setFormData({
        artist: '',
        title: '',
        genre: ''
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to analyze track');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6 shadow-lg">
      <h3 className="text-xl font-semibold text-white mb-4">
        Add New Track
      </h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="artist" className="block text-sm font-medium text-gray-300 mb-1">
            Artist *
          </label>
          <input
            type="text"
            id="artist"
            name="artist"
            value={formData.artist}
            onChange={handleInputChange}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            placeholder="Enter artist name"
            disabled={loading}
          />
        </div>

        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-1">
            Title *
          </label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            placeholder="Enter track title"
            disabled={loading}
          />
        </div>

        <div>
          <label htmlFor="genre" className="block text-sm font-medium text-gray-300 mb-1">
            Genre (Optional)
          </label>
          <input
            type="text"
            id="genre"
            name="genre"
            value={formData.genre}
            onChange={handleInputChange}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            placeholder="e.g., Techno, House, Hip-Hop"
            disabled={loading}
          />
        </div>

        {error && (
          <div className="text-red-400 text-sm bg-red-900/20 border border-red-800 rounded-md p-3">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !formData.artist.trim() || !formData.title.trim()}
          className="w-full bg-purple-600 text-white py-2 px-4 rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Analyzing...' : 'Analyze Track'}
        </button>
      </form>

      <div className="mt-4 text-xs text-gray-400">
        <p>* AI will analyze BPM, Key, Energy, and Genre automatically</p>
      </div>
    </div>
  );
}

export default TrackForm;