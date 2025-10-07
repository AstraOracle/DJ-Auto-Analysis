import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { 
  savePlaylist, 
  getPlaylists, 
  getPlaylist,
  updatePlaylist 
} from '../services/storageService.js';
import { optimizePlaylist } from '../services/playlistOptimizer.js';
import { validatePlaylistInput } from '../utils/validators.js';

const router = express.Router();

// FIXED: Consistent scoring function (SAME AS FRONTEND)
const calculateSetScore = (tracks) => {
  if (!tracks || tracks.length < 2) return 0;
  
  let totalScore = 0;
  let comparisons = 0;
  
  for (let i = 1; i < tracks.length; i++) {
    const prev = tracks[i - 1];
    const curr = tracks[i];
    let pairScore = 0;
    
    // BPM compatibility (max 30 points)
    if (prev.bpm && curr.bpm) {
      const bpmDiff = Math.abs(prev.bpm - curr.bpm);
      if (bpmDiff <= 5) pairScore += 30;
      else if (bpmDiff <= 10) pairScore += 20;
      else if (bpmDiff <= 15) pairScore += 10;
    }
    
    // Key compatibility (max 25 points)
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
    
    // Energy compatibility (max 25 points)
    if (prev.energy && curr.energy) {
      const energyLevels = { 'Low': 1, 'Medium-Low': 2, 'Medium': 3, 'Medium-High': 4, 'High': 5 };
      const energy1 = energyLevels[prev.energy] || 3;
      const energy2 = energyLevels[curr.energy] || 3;
      const energyDiff = Math.abs(energy1 - energy2);
      
      if (energyDiff === 0) pairScore += 25;
      else if (energyDiff === 1) pairScore += 20;
      else if (energyDiff === 2) pairScore += 10;
    }
    
    // Genre compatibility (max 20 points)
    if (prev.genre && curr.genre && prev.genre === curr.genre) {
      pairScore += 20;
    }
    
    totalScore += pairScore;
    comparisons++;
  }
  
  return comparisons > 0 ? Math.round(totalScore / comparisons) : 0;
};

router.post('/', async (req, res) => {
  try {
    const { playlistName, tracks = [] } = req.body;
    
    const validationError = validatePlaylistInput({ playlistName, tracks });
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const playlist = {
      playlistId: uuidv4(),
      playlistName: playlistName.trim(),
      tracks,
      setScore: calculateSetScore(tracks), // Calculate score on creation
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await savePlaylist(playlist);
    res.json(playlist);
  } catch (error) {
    console.error('Error creating playlist:', error);
    res.status(500).json({ error: 'Failed to create playlist' });
  }
});

router.get('/', async (req, res) => {
  try {
    const playlists = await getPlaylists();
    res.json(playlists);
  } catch (error) {
    console.error('Error fetching playlists:', error);
    res.status(500).json({ error: 'Failed to fetch playlists' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const existingPlaylist = await getPlaylist(id);
    if (!existingPlaylist) {
      return res.status(404).json({ error: 'Playlist not found' });
    }

    // CRITICAL FIX: Always recalculate score when tracks change
    const tracksToScore = updates.tracks || existingPlaylist.tracks;
    const newScore = calculateSetScore(tracksToScore);

    const updatedPlaylist = {
      ...existingPlaylist,
      ...updates,
      setScore: newScore, // Use recalculated score
      updatedAt: new Date().toISOString()
    };

    await updatePlaylist(id, updatedPlaylist);
    res.json(updatedPlaylist);
  } catch (error) {
    console.error('Error updating playlist:', error);
    res.status(500).json({ error: 'Failed to update playlist' });
  }
});

router.post('/:id/optimize', async (req, res) => {
  try {
    const { id } = req.params;
    const { tracks } = req.body;
    
    if (!tracks) {
      return res.status(400).json({ error: 'Tracks are required for optimization' });
    }

    const playlist = {
      playlistId: id,
      tracks: tracks
    };

    const optimizationResult = await optimizePlaylist(playlist);
    res.json(optimizationResult);
  } catch (error) {
    console.error('Error optimizing playlist:', error);
    res.status(500).json({ error: 'Failed to optimize playlist' });
  }
});

export default router;