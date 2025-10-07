export const generateId = () => {
  return Math.random().toString(36).substr(2, 9);
};

export const formatBPM = (bpm) => {
  return Math.round(bpm);
};

export const normalizeKey = (key) => {
  if (!key) return '';
  
  const normalized = key.trim()
    .replace(/\s+/g, '')
    .replace(/sharp/g, '#')
    .replace(/flat/g, 'b')
    .replace(/([A-G])#/g, '$1#')
    .replace(/([A-G])b/g, '$1b');
  
  // Ensure proper casing: First letter uppercase, rest lowercase
  return normalized.charAt(0).toUpperCase() + normalized.slice(1).toLowerCase();
};