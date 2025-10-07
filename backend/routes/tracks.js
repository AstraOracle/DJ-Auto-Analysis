import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { analyzeTrack } from '../services/aiService.js';
import { saveTrack, getTrack } from '../services/storageService.js';
import { validateTrackInput } from '../utils/validators.js';

const router = express.Router();

router.post('/analyze', async (req, res) => {
  try {
    const { artist, title, genre } = req.body;
    
    const validationError = validateTrackInput({ artist, title, genre });
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const trackData = await analyzeTrack(artist, title, genre);
    const track = {
      trackId: uuidv4(),
      artist: artist.trim(),
      title: title.trim(),
      bpm: trackData.bpm,
      key: trackData.key,
      energy: trackData.energy,
      genre: trackData.genre || genre,
      confidence: trackData.confidence,
      createdAt: new Date().toISOString()
    };

    await saveTrack(track);
    
    res.json(track);
  } catch (error) {
    console.error('Error analyzing track:', error);
    res.status(500).json({ 
      error: error.message || 'Failed to analyze track' 
    });
  }
});

export default router;