import React, { useState } from 'react';
import TrackCard from './TrackCard';
import { createPlaylist, updatePlaylist, optimizePlaylist } from '../services/api';


function PlaylistBuilder({
  tracks = [],
  playlistName = '',
  playlistId,
  onPlaylistNameChange = () => {},
  onTrackUpdated = () => {},
  onTrackRemoved = () => {},
  onPlaylistUpdate = null,        // parent callback that should save and return saved playlist
  onTracksReordered = () => {},
  isSavedPlaylist = false
}) {
  const [optimizedData, setOptimizedData] = useState(null);
  const [optimizing, setOptimizing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [applying, setApplying] = useState(false);
  const [isUsingOptimizedOrder, setIsUsingOptimizedOrder] = useState(false);

  // When showing the preview of optimized order, use that, otherwise use incoming prop tracks
  const currentTracks =
    optimizedData && isUsingOptimizedOrder ? optimizedData.optimizedOrder : tracks;

  // --- scoring logic (unchanged) ---
  const calculateCompatibilityScore = (tracksArray) => {
    if (!tracksArray || tracksArray.length < 2) return 0;
    let totalScore = 0;
    let comparisons = 0;

    for (let i = 1; i < tracksArray.length; i++) {
      const prev = tracksArray[i - 1];
      const curr = tracksArray[i];
      let pairScore = 0;

      // BPM
      if (prev.bpm && curr.bpm) {
        const bpmDiff = Math.abs(prev.bpm - curr.bpm);
        if (bpmDiff <= 5) pairScore += 30;
        else if (bpmDiff <= 10) pairScore += 20;
        else if (bpmDiff <= 15) pairScore += 10;
      }

      // Key (compatibility map)
      if (prev.key && curr.key) {
        const keyCompatibility = {
          'Cmaj': ['Amaj', 'Fmaj', 'Gmaj', 'Emin'],
          'Amaj': ['Cmaj', 'Fmaj', 'Dmaj', 'F#min'],
          'Fmaj': ['Cmaj', 'Gmaj', 'Bbmaj', 'Dmin'],
          'Gmaj': ['Cmaj', 'Dmaj', 'Emaj', 'Bmin'],
          'Dmaj': ['Amaj', 'Gmaj', 'Bmaj', 'Bmin'],
          'Amin': ['Cmin', 'Gmin', 'Fmin', 'Ebmaj'],
          'Emin': ['Gmin', 'Dmin', 'Amin', 'Cmaj'],
          'Bmin': ['Dmin', 'Amin', 'Gmin', 'Fmaj']
        };
        const compatibleKeys = keyCompatibility[prev.key] || [];
        if (prev.key === curr.key) pairScore += 25;
        else if (compatibleKeys.includes(curr.key)) pairScore += 20;
        else pairScore += 5;
      }

      // Energy
      if (prev.energy && curr.energy) {
        const energyLevels = { 'Low': 1, 'Medium-Low': 2, 'Medium': 3, 'Medium-High': 4, 'High': 5 };
        const energyDiff = Math.abs((energyLevels[prev.energy] || 3) - (energyLevels[curr.energy] || 3));
        if (energyDiff === 0) pairScore += 25;
        else if (energyDiff === 1) pairScore += 20;
        else if (energyDiff === 2) pairScore += 10;
      }

      // Genre
      if (prev.genre && curr.genre && prev.genre === curr.genre) pairScore += 20;

      totalScore += pairScore;
      comparisons++;
    }

    return comparisons > 0 ? Math.round(totalScore / comparisons) : 0;
  };

  // --- optimization request ---
  const handleOptimize = async () => {
    if (!tracks || tracks.length < 2) {
      alert('Need at least 2 tracks to optimize');
      return;
    }
    setOptimizing(true);
    try {
      console.log('Requesting optimization for tracks:', tracks);
      const result = await optimizePlaylist(playlistId || 'temp', { tracks });
      console.log('Optimization result:', result);
      setOptimizedData(result);
      setIsUsingOptimizedOrder(true);
    } catch (err) {
      console.error('optimize error', err);
      alert('Optimization failed: ' + (err?.response?.data?.error || err?.message || err));
    } finally {
      setOptimizing(false);
    }
  };

  // --- save playlist (create or update) ---
  const handleSavePlaylist = async () => {
    if (!playlistName || !playlistName.trim()) {
      alert('Please enter a playlist name');
      return;
    }
    if (!currentTracks || currentTracks.length === 0) {
      alert('Please add at least one track');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        playlistName: playlistName.trim(),
        tracks: currentTracks
      };

      let saved;
      if (isSavedPlaylist && playlistId) {
        // use API directly to ensure persistence if parent not provided
        saved = await updatePlaylist(playlistId, payload);
      } else {
        saved = await createPlaylist(payload);
      }

      // call parent's onPlaylistUpdate if available so parent state syncs
      if (onPlaylistUpdate) {
        try {
          await onPlaylistUpdate(saved);
        } catch (parentErr) {
          console.warn('parent onPlaylistUpdate threw while saving playlist', parentErr);
        }
      }

      // reset optimization preview after save
      setOptimizedData(null);
      setIsUsingOptimizedOrder(false);
      alert('Playlist saved.');
    } catch (err) {
      console.error('savePlaylist error', err);
      alert('Save failed: ' + (err?.response?.data?.error || err?.message || err));
    } finally {
      setSaving(false);
    }
  };

  // --- APPLY OPTIMIZED ORDER (robust) ---
  const handleApplyOptimizedOrder = async () => {
    if (!optimizedData?.optimizedOrder || applying) return;

    const newTracks = optimizedData.optimizedOrder;
    // make a shallow copy of original tracks for rollback
    const originalTracks = Array.isArray(tracks) ? [...tracks] : [];

    setApplying(true);
    console.log('Applying optimized order (optimistic UI):', newTracks);

    try {
      // 1) Optimistically update parent UI
      try {
        onTracksReordered(newTracks);
      } catch (uiErr) {
        console.warn('onTracksReordered threw', uiErr);
      }

      // 2) Persist change: prefer parent's onPlaylistUpdate (it should save and return saved playlist)
      let saved = null;
      if (onPlaylistUpdate) {
        try {
          saved = await onPlaylistUpdate({
            playlistId,
            playlistName,
            tracks: newTracks
          });
          console.log('Parent returned saved playlist (onPlaylistUpdate):', saved);
        } catch (parentErr) {
          console.error('Parent onPlaylistUpdate failed:', parentErr);
          // fallthrough to attempt direct API call as fallback
        }
      }

      // 3) If parent didn't save (no saved or error), attempt to call API directly as fallback
      if (!saved && playlistId) {
        console.log('Fallback: calling updatePlaylist API directly');
        saved = await updatePlaylist(playlistId, { playlistName, tracks: newTracks });
        console.log('Direct API update result:', saved);
        // make sure parent gets the result
        try { if (onPlaylistUpdate) await onPlaylistUpdate(saved); } catch (_) {}
      }

      // If no playlistId (new playlist) try create
      if (!saved && !playlistId) {
        console.log('No playlistId: creating playlist directly');
        saved = await createPlaylist({ playlistName, tracks: newTracks });
        try { if (onPlaylistUpdate) await onPlaylistUpdate(saved); } catch (_) {}
      }

      // Success: clear optimization UI
      setOptimizedData(null);
      setIsUsingOptimizedOrder(false);
      console.log('Optimized order applied & persisted.');
      alert('✅ Optimized order applied and saved.');
    } catch (err) {
      // Persist failed — rollback the UI
      console.error('Failed to persist optimized order, rolling back:', err);
      try {
        onTracksReordered(originalTracks);
      } catch (rollbackErr) {
        console.warn('Rollback onTracksReordered threw', rollbackErr);
      }
      alert('Failed to apply optimized order. Reverted to original order.');
    } finally {
      setApplying(false);
    }
  };

  const handleRevertOrder = () => {
    setOptimizedData(null);
    setIsUsingOptimizedOrder(false);
  };

  // --- track edit/remove handlers that persist when saved playlist ---
  const handleTrackUpdate = async (updatedTrack) => {
    try {
      // update parent UI (caller supplied onTrackUpdated)
      try { onTrackUpdated(updatedTrack); } catch (uiErr) { console.warn('onTrackUpdated threw', uiErr); }

      // if we were previewing an optimized order, cancel the preview
      if (isUsingOptimizedOrder) {
        setOptimizedData(null);
        setIsUsingOptimizedOrder(false);
      }

      // If the playlist is persisted on server, also persist track update via parent's onPlaylistUpdate or API fallback
      if (isSavedPlaylist) {
        const newTracks = currentTracks.map(t => (t.trackId === updatedTrack.trackId ? updatedTrack : t));
        if (onPlaylistUpdate) {
          try {
            await onPlaylistUpdate({ playlistId, playlistName, tracks: newTracks });
          } catch (e) {
            console.warn('Parent onPlaylistUpdate failed while updating track, trying direct API', e);
            if (playlistId) await updatePlaylist(playlistId, { playlistName, tracks: newTracks });
          }
        } else if (playlistId) {
          await updatePlaylist(playlistId, { playlistName, tracks: newTracks });
        }
      }
    } catch (err) {
      console.error('handleTrackUpdate error', err);
      alert('Failed to update track: ' + (err?.message || err));
    }
  };

  const handleTrackRemove = async (trackId) => {
    try {
      try { onTrackRemoved(trackId); } catch (uiErr) { console.warn('onTrackRemoved threw', uiErr); }

      if (isUsingOptimizedOrder) {
        setOptimizedData(null);
        setIsUsingOptimizedOrder(false);
      }

      if (isSavedPlaylist) {
        const newTracks = currentTracks.filter(t => t.trackId !== trackId);
        if (onPlaylistUpdate) {
          try {
            await onPlaylistUpdate({ playlistId, playlistName, tracks: newTracks });
          } catch (e) {
            console.warn('Parent onPlaylistUpdate failed while removing track, trying direct API', e);
            if (playlistId) await updatePlaylist(playlistId, { playlistName, tracks: newTracks });
          }
        } else if (playlistId) {
          await updatePlaylist(playlistId, { playlistName, tracks: newTracks });
        }
      }
    } catch (err) {
      console.error('handleTrackRemove error', err);
      alert('Failed to remove track: ' + (err?.message || err));
    }
  };

  const currentScore = calculateCompatibilityScore(currentTracks);
  const originalScore = calculateCompatibilityScore(tracks);
  const optimizedScore = optimizedData ? optimizedData.overallScore : currentScore;

  return (
    <div className="card">
      <div className="card-header">
        <div className="flex justify-between items-center mb-6">
          <div className="flex-1">
            <input
              type="text"
              value={playlistName}
              onChange={(e) => onPlaylistNameChange(e.target.value)}
              placeholder="My Awesome Playlist"
              className="text-3xl font-bold bg-transparent text-white placeholder-gray-500 focus:outline-none w-full p-2 border-b border-gray-600 focus:border-purple-500"
            />
          </div>

          <div className="btn-group">
            {tracks?.length >= 2 && !isUsingOptimizedOrder && (
              <button onClick={handleOptimize} disabled={optimizing} className="btn btn-secondary">
                {optimizing ? '🔄 Optimizing...' : '✨ Optimize Order'}
              </button>
            )}

            <button
              onClick={handleSavePlaylist}
              disabled={saving || currentTracks.length === 0 || !playlistName?.trim()}
              className="btn btn-primary"
            >
              {saving ? '💾 Saving...' : isSavedPlaylist ? '💾 Update' : '💾 Save Playlist'}
            </button>
          </div>
        </div>

        <div className="playlist-stats">
          <div className="stat-item">
            <span className="stat-value">{currentTracks.length}</span>
            <span className="stat-label">Tracks</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">{currentScore}%</span>
            <span className="stat-label">Current Score</span>
          </div>

          {optimizedData && isUsingOptimizedOrder && (
            <div className="stat-item">
              <span className="stat-value text-green-400">{optimizedScore}%</span>
              <span className="stat-label">Optimized</span>
            </div>
          )}
        </div>
      </div>

      {optimizedData && isUsingOptimizedOrder && (
        <div className="optimization-banner">
          <div className="optimization-header flex justify-between items-center">
            <div className="optimization-title">🎯 Optimization Complete!</div>
            <div className="btn-group">
              <button onClick={handleApplyOptimizedOrder} disabled={applying} className="btn btn-success btn-sm">
                {applying ? '⏳ Applying...' : '✅ Apply Changes'}
              </button>
              <button onClick={handleRevertOrder} className="btn btn-outline btn-sm">↩️ Revert</button>
            </div>
          </div>

          <div className="optimization-stats">
            <div>
              <span className="text-gray-300 text-sm">Original Score</span>
              <div className="text-white font-semibold">{originalScore}%</div>
            </div>
            <div>
              <span className="text-gray-300 text-sm">Optimized Score</span>
              <div className="text-green-400 font-semibold">{optimizedScore}%</div>
            </div>
            <div>
              <span className="text-gray-300 text-sm">Improvement</span>
              <div className="text-yellow-400 font-semibold">+{optimizedScore - originalScore}%</div>
            </div>
          </div>

          {optimizedData?.swapSuggestions?.length > 0 && (
            <div className="optimization-suggestions mt-2">
              <div className="suggestions-title">💡 Suggestions</div>
              <ul className="suggestions-list list-disc pl-5">
                {optimizedData.swapSuggestions.map((s, i) => (
                  <li key={i}>{s.reason}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="space-y-4 max-h-96 overflow-y-auto mt-4">
        {currentTracks.map((track, idx) => (
          <div key={track.trackId} className="flex items-start gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg mt-4">
              {idx + 1}
            </div>
            <div className="flex-1">
              <TrackCard track={track} onUpdate={handleTrackUpdate} onRemove={handleTrackRemove} editable />
            </div>
          </div>
        ))}

        {(!currentTracks || currentTracks.length === 0) && (
          <div className="empty-state text-center py-8 text-gray-400">
            🎵 No tracks yet. Add tracks using the form to get started.
          </div>
        )}
      </div>
    </div>
  );
}

export default PlaylistBuilder;
