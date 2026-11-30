export interface Song {
  id: string;
  title: string;
  artist: string;
  album?: string;
  image: string;
  url: string;
  duration?: number;
  localUri?: string;
}

export interface AlbumItem {
  id: string;
  title: string;
  subtitle: string;
  image: string;
}

export interface CustomPlaylist {
  id: string;
  name: string;
  cover: string;
  songs: Song[];
}

const BLOCKED_TAGS = ['remix', 'slowed', 'reverb', 'lofi', 'lo-fi', 'cover', '8d audio', 'ai version', 'mashup', 'ringtone'];

export function sanitizeTitle(raw: string): string {
  return String(raw || '')
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/- (remastered|single|version|live|official).*/i, '')
    .trim();
}

export function isOriginalTrack(title: string): boolean {
  const lower = String(title || '').toLowerCase();
  return !BLOCKED_TAGS.some((tag) => lower.includes(tag));
}

async function safeFetch(url: string, ms = 5000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(id);
    return res;
  } catch (e) {
    clearTimeout(id);
    throw e;
  }
}

export async function searchTracksAPI(
  query: string,
  limit = 25,
  filter: 'all' | 'song' | 'artist' | 'album' | 'lyricist' = 'all',
  _quality: '320kbps' | '160kbps' | '96kbps' = '320kbps'
): Promise<Song[]> {
  const cleanQ = sanitizeTitle(query);
  if (!cleanQ) return [];
  let results: Song[] = [];

  // 1. Primary Source: Audius Open Decentralized Music API
  try {
    const res = await safeFetch(
      `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(cleanQ)}&app_name=MusicOn`
    );
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data)) {
        results = json.data
          .filter((t: any) => t?.title && isOriginalTrack(t.title))
          .map((t: any) => ({
            id: `aud_${t.id}`,
            title: String(t.title).trim(),
            artist: String(t.user?.name || 'Independent Artist').trim(),
            album: String(t.mood || t.genre || 'Single'),
            image: t.artwork?.['480x480'] || t.artwork?.['150x150'] || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300',
            url: `https://discoveryprovider.audius.co/v1/tracks/${t.id}/stream?app_name=MusicOn`,
            duration: Number(t.duration || 180),
          }));
      }
    }
  } catch (e) {}

  // 2. Secondary Source: Jamendo Open Independent Music Catalog
  if (results.length < 8) {
    try {
      const res = await safeFetch(
        `https://api.jamendo.com/v3.0/tracks/?client_id=56d30c95&format=json&limit=${limit}&search=${encodeURIComponent(cleanQ)}&audioformat=mp32`
      );
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.results)) {
          const jamTracks: Song[] = json.results
            .filter((t: any) => t?.name && isOriginalTrack(t.name) && t.audio)
            .map((t: any) => ({
              id: `jam_${t.id}`,
              title: String(t.name).trim(),
              artist: String(t.artist_name || 'Artist').trim(),
              album: String(t.album_name || 'Single'),
              image: t.album_image || t.image || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300',
              url: String(t.audio).replace(/^http:\/\//i, 'https://'),
              duration: Number(t.duration || 180),
            }));
          results = [...results, ...jamTracks];
        }
      }
    } catch (e) {}
  }

  const ql = cleanQ.toLowerCase();
  return results
    .sort((a, b) => {
      const score = (s: Song) => {
        if (filter === 'artist') return s.artist.toLowerCase().includes(ql) ? 20 : 0;
        if (filter === 'album') return (s.album || '').toLowerCase().includes(ql) ? 20 : 0;
        let pts = 0;
        if (s.title.toLowerCase() === ql) pts += 25;
        else if (s.title.toLowerCase().startsWith(ql)) pts += 15;
        else if (s.title.toLowerCase().includes(ql)) pts += 10;
        if (s.artist.toLowerCase().includes(ql)) pts += 8;
        return pts;
      };
      return score(b) - score(a);
    })
    .slice(0, limit);
}

export async function getSearchSuggestions(query: string) {
  if (query.trim().length < 2) return [];
  const list = await searchTracksAPI(query, 6, 'all');
  return list.map((s) => ({ text: `${s.title} • ${s.artist}`, type: 'Play', song: s }));
}

export async function searchAlbumsAPI(query: string, limit = 10): Promise<AlbumItem[]> {
  const tracks = await searchTracksAPI(query, limit, 'album');
  const seen = new Set<string>();
  const albums: AlbumItem[] = [];
  tracks.forEach((t) => {
    const key = (t.album || t.title).toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      albums.push({ id: t.id, title: t.album || t.title, subtitle: t.artist, image: t.image });
    }
  });
  return albums.slice(0, limit);
}

export async function fetchAlbumSongs(_albumId: string, fallbackTitle: string): Promise<Song[]> {
  return searchTracksAPI(fallbackTitle, 15, 'all');
}

export async function fetchSongLyrics(title: string, artist: string): Promise<string> {
  try {
    const t = sanitizeTitle(title);
    const a = artist.split(',')[0].trim();
    const res = await safeFetch(`https://lrclib.net/api/get?track_name=${encodeURIComponent(t)}&artist_name=${encodeURIComponent(a)}`, 3500);
    if (res.ok) {
      const j = await res.json();
      if (j?.plainLyrics) return j.plainLyrics;
    }
  } catch (e) {}
  return `♪ ${title}\nArtist: ${artist}\n\n(Live lyrics ei track-tir jonno available noy)`;
}
