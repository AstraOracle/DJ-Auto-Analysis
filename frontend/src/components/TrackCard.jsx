import React, { useState } from 'react';

function TrackCard({ track, onUpdate, onRemove, editable = true }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTrack, setEditedTrack] = useState(track);

  const handleSave = () => {
    onUpdate(editedTrack);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedTrack(track);
    setIsEditing(false);
  };

  const handleFieldChange = (field, value) => {
    setEditedTrack(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 0.8) return 'confidence-high';
    if (confidence >= 0.6) return 'confidence-medium';
    return 'confidence-low';
  };

  const getConfidenceText = (confidence) => {
    if (confidence >= 0.8) return 'High';
    if (confidence >= 0.6) return 'Medium';
    return 'Low';
  };

  return (
    <div className="track-card">
      <div className="track-header">
        <div className="track-info">
          <div className="track-title">{track.title}</div>
          <div className="track-artist">by {track.artist}</div>
        </div>
        
        {editable && (
          <div className="track-actions">
            {isEditing ? (
              <>
                <button
                  onClick={handleSave}
                  className="btn btn-success btn-sm"
                >
                  ✅
                </button>
                <button
                  onClick={handleCancel}
                  className="btn btn-outline btn-sm"
                >
                  ❌
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className="btn btn-secondary btn-sm"
                >
                  ✏️
                </button>
                <button
                  onClick={() => onRemove(track.trackId)}
                  className="btn btn-danger btn-sm"
                >
                  🗑️
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="track-grid">
        <div className="track-field">
          <span className="track-label">BPM</span>
          {isEditing ? (
            <input
              type="number"
              value={editedTrack.bpm || ''}
              onChange={(e) => handleFieldChange('bpm', parseInt(e.target.value) || '')}
              className="form-input"
              placeholder="120"
            />
          ) : (
            <span className="track-value">{track.bpm || 'N/A'}</span>
          )}
        </div>

        <div className="track-field">
          <span className="track-label">Key</span>
          {isEditing ? (
            <input
              type="text"
              value={editedTrack.key || ''}
              onChange={(e) => handleFieldChange('key', e.target.value)}
              className="form-input"
              placeholder="Cmin"
            />
          ) : (
            <span className="track-value">{track.key || 'N/A'}</span>
          )}
        </div>

        <div className="track-field">
          <span className="track-label">Energy</span>
          {isEditing ? (
            <select
              value={editedTrack.energy || ''}
              onChange={(e) => handleFieldChange('energy', e.target.value)}
              className="form-input"
            >
              <option value="">Select Energy</option>
              <option value="Low">Low</option>
              <option value="Medium-Low">Medium-Low</option>
              <option value="Medium">Medium</option>
              <option value="Medium-High">Medium-High</option>
              <option value="High">High</option>
            </select>
          ) : (
            <span className="track-value">{track.energy || 'N/A'}</span>
          )}
        </div>

        <div className="track-field">
          <span className="track-label">Genre</span>
          {isEditing ? (
            <input
              type="text"
              value={editedTrack.genre || ''}
              onChange={(e) => handleFieldChange('genre', e.target.value)}
              className="form-input"
              placeholder="House"
            />
          ) : (
            <span className="track-value">{track.genre || 'N/A'}</span>
          )}
        </div>
      </div>

      {track.confidence && (
        <div className="track-confidence">
          <span className="text-gray-400">AI Confidence</span>
          <span className={getConfidenceColor(track.confidence)}>
            {getConfidenceText(track.confidence)} ({(track.confidence * 100).toFixed(0)}%)
          </span>
        </div>
      )}
    </div>
  );
}

export default TrackCard;