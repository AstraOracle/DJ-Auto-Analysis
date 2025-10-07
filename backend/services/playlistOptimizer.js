const KEY_COMPATIBILITY = {
  'Cmaj': ['Amaj', 'Fmaj', 'Gmaj', 'Emin'],
  'Amaj': ['Cmaj', 'Fmaj', 'Dmaj', 'F#min'],
  'Fmaj': ['Cmaj', 'Gmaj', 'Bbmaj', 'Dmin'],
  'Gmaj': ['Cmaj', 'Dmaj', 'Emaj', 'Bmin'],
  'Dmaj': ['Amaj', 'Gmaj', 'Bmaj', 'Bmin'],
  'Emaj': ['Amaj', 'Bmaj', 'C#maj', 'G#min'],
  'Bmaj': ['Emaj', 'F#maj', 'G#maj', 'G#min'],
  'Amin': ['Cmin', 'Gmin', 'Fmin', 'Ebmaj'],
  'Emin': ['Gmin', 'Dmin', 'Amin', 'Cmaj'],
  'Bmin': ['Dmin', 'Amin', 'Gmin', 'Fmaj'],
  'F#min': ['Amin', 'Emin', 'Bmin', 'Dmaj'],
  'C#min': ['Emin', 'Bmin', 'G#min', 'Bmaj'],
  'G#min': ['Bmin', 'F#min', 'D#min', 'Fmaj'],
  'D#min': ['F#min', 'C#min', 'A#min', 'Cmaj'],
  'A#min': ['C#min', 'G#min', 'Fmin', 'Ebmaj']
};

const ENERGY_LEVELS = {
  'Low': 1,
  'Medium-Low': 2,
  'Medium': 3,
  'Medium-High': 4,
  'High': 5
};

// FIXED: Consistent scoring algorithm
const calculateTrackCompatibility = (track1, track2) => {
  let score = 0;
  
  // BPM compatibility (max 30 points)
  if (track1.bpm && track2.bpm) {
    const bpmDiff = Math.abs(track1.bpm - track2.bpm);
    if (bpmDiff <= 5) score += 30;
    else if (bpmDiff <= 10) score += 20;
    else if (bpmDiff <= 15) score += 10;
  }
  
  // Key compatibility (max 25 points)
  if (track1.key && track2.key) {
    const compatibleKeys = KEY_COMPATIBILITY[track1.key] || [];
    if (track1.key === track2.key) score += 25;
    else if (compatibleKeys.includes(track2.key)) score += 20;
    else score += 5;
  }
  
  // Energy compatibility (max 25 points)
  if (track1.energy && track2.energy) {
    const energy1 = ENERGY_LEVELS[track1.energy] || 3;
    const energy2 = ENERGY_LEVELS[track2.energy] || 3;
    const energyDiff = Math.abs(energy1 - energy2);
    
    if (energyDiff === 0) score += 25;
    else if (energyDiff === 1) score += 20;
    else if (energyDiff === 2) score += 10;
  }
  
  // Genre compatibility (max 20 points)
  if (track1.genre && track2.genre && track1.genre === track2.genre) {
    score += 20;
  }
  
  return score; // Returns score out of 100 possible
};

export const optimizePlaylist = async (playlist) => {
  const tracks = [...playlist.tracks];
  
  if (tracks.length < 2) {
    return {
      optimizedOrder: tracks,
      swapSuggestions: [],
      overallScore: 100
    };
  }
  
  // Calculate original score
  let originalTotalScore = 0;
  let originalComparisons = 0;
  
  for (let i = 1; i < tracks.length; i++) {
    originalTotalScore += calculateTrackCompatibility(tracks[i - 1], tracks[i]);
    originalComparisons++;
  }
  const originalScore = originalComparisons > 0 ? Math.round(originalTotalScore / originalComparisons) : 100;

  // Simple greedy optimization
  const optimizedOrder = [tracks[0]];
  const remainingTracks = tracks.slice(1);
  const swapSuggestions = [];
  
  while (remainingTracks.length > 0) {
    const lastTrack = optimizedOrder[optimizedOrder.length - 1];
    let bestScore = -1;
    let bestIndex = -1;
    
    for (let i = 0; i < remainingTracks.length; i++) {
      const score = calculateTrackCompatibility(lastTrack, remainingTracks[i]);
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }
    
    if (bestIndex >= 0) {
      optimizedOrder.push(remainingTracks[bestIndex]);
      remainingTracks.splice(bestIndex, 1);
      
      // Generate swap suggestion if compatibility is low
      if (bestScore < 50) {
        swapSuggestions.push({
          position: optimizedOrder.length - 1,
          currentTrack: `${lastTrack.artist} - ${lastTrack.title}`,
          nextTrack: `${optimizedOrder[optimizedOrder.length - 1].artist} - ${optimizedOrder[optimizedOrder.length - 1].title}`,
          reason: `Low compatibility (${bestScore}%) - consider different track order`
        });
      }
    }
  }
  
  // Calculate overall optimized score
  let optimizedTotalScore = 0;
  let optimizedComparisons = 0;
  
  for (let i = 1; i < optimizedOrder.length; i++) {
    optimizedTotalScore += calculateTrackCompatibility(optimizedOrder[i - 1], optimizedOrder[i]);
    optimizedComparisons++;
  }
  
  const overallScore = optimizedComparisons > 0 ? Math.round(optimizedTotalScore / optimizedComparisons) : 100;
  
  return {
    optimizedOrder,
    swapSuggestions,
    overallScore,
    originalOrder: playlist.tracks
  };
};