// Lyrics Service using LRCLIB.net API
// API Documentation: https://lrclib.net/docs

export interface LyricsResult {
  id: number;
  trackName: string;
  artistName: string;
  albumName: string;
  duration: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
}

export interface ParsedLyricLine {
  time: number; // in seconds
  text: string;
}

// Parse synced lyrics (LRC format) into an array of time-stamped lines
export function parseSyncedLyrics(syncedLyrics: string): ParsedLyricLine[] {
  const lines: ParsedLyricLine[] = [];
  const regex = /\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)/g;
  
  let match;
  while ((match = regex.exec(syncedLyrics)) !== null) {
    const minutes = parseInt(match[1], 10);
    const seconds = parseInt(match[2], 10);
    const milliseconds = parseInt(match[3].padEnd(3, '0'), 10);
    const time = minutes * 60 + seconds + milliseconds / 1000;
    const text = match[4].trim();
    
    if (text) {
      lines.push({ time, text });
    }
  }
  
  return lines.sort((a, b) => a.time - b.time);
}

// Fetch lyrics from LRCLIB API
export async function fetchLyrics(
  trackName: string,
  artistName: string,
  albumName?: string,
  duration?: number
): Promise<LyricsResult | null> {
  try {
    const params = new URLSearchParams({
      track_name: trackName,
      artist_name: artistName,
    });
    
    if (albumName) {
      params.append('album_name', albumName);
    }
    
    if (duration) {
      params.append('duration', Math.round(duration).toString());
    }
    
    const response = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
      headers: {
        'User-Agent': 'Spofree Music Player v1.0.0 (https://github.com/spofree)'
      }
    });
    
    if (!response.ok) {
      if (response.status === 404) {
        // Lyrics not found, try searching instead
        return await searchLyrics(trackName, artistName);
      }
      return null;
    }
    
    const data = await response.json();
    return data as LyricsResult;
  } catch (error) {
    console.error('Error fetching lyrics:', error);
    return null;
  }
}

// Search for lyrics when exact match fails
export async function searchLyrics(
  trackName: string,
  artistName: string
): Promise<LyricsResult | null> {
  try {
    const query = `${trackName} ${artistName}`;
    const response = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(query)}`, {
      headers: {
        'User-Agent': 'Spofree Music Player v1.0.0 (https://github.com/spofree)'
      }
    });
    
    if (!response.ok) {
      return null;
    }
    
    const results = await response.json();
    
    if (Array.isArray(results) && results.length > 0) {
      // Return the first result that has lyrics
      const withLyrics = results.find(
        (r: LyricsResult) => r.plainLyrics || r.syncedLyrics
      );
      return withLyrics || results[0];
    }
    
    return null;
  } catch (error) {
    console.error('Error searching lyrics:', error);
    return null;
  }
}

// Get the current lyric line based on playback time
export function getCurrentLyricIndex(
  lyrics: ParsedLyricLine[],
  currentTime: number
): number {
  if (!lyrics.length) return -1;
  
  // Find the last lyric line that has started
  for (let i = lyrics.length - 1; i >= 0; i--) {
    if (currentTime >= lyrics[i].time) {
      return i;
    }
  }
  
  return -1;
}

// Cache for lyrics to avoid refetching
const lyricsCache = new Map<string, LyricsResult | null>();

export function getCacheKey(trackName: string, artistName: string): string {
  return `${trackName.toLowerCase()}:${artistName.toLowerCase()}`;
}

export async function fetchLyricsWithCache(
  trackName: string,
  artistName: string,
  albumName?: string,
  duration?: number
): Promise<LyricsResult | null> {
  const cacheKey = getCacheKey(trackName, artistName);
  
  if (lyricsCache.has(cacheKey)) {
    return lyricsCache.get(cacheKey) || null;
  }
  
  const result = await fetchLyrics(trackName, artistName, albumName, duration);
  lyricsCache.set(cacheKey, result);
  
  return result;
}

export function clearLyricsCache(): void {
  lyricsCache.clear();
}
