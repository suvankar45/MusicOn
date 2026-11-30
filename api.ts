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

const BLOCKED_TAGS = ['remix', 'slowed', 'reverb', 'lofi', 'lo-fi', '8d audio', 'ai version', 'ringtone'];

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

  // 1. Official Apple iTunes Global Catalog (100% Accurate Bollywood, Bengali, Punjabi, South & English)
  try {
    const entity = filter === 'artist' ? '&attribute=artistTerm' : filter === 'album' ? '&attribute=albumTerm' : '';
    const res = await safeFetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQ)}&media=music&entity=song&country=IN&limit=${limit}${entity}`
    );
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.results)) {
        const itunesSongs: Song[] = json.results
          .filter((t: any) => t?.trackName && t?.previewUrl && isOriginalTrack(t.trackName))
          .map((t: any) => ({
            id: `itu_${t.trackId}`,
            title: String(t.trackName).trim(),
            artist: String(t.artistName || 'Artist').trim(),
            album: String(t.collectionName || 'Single').trim(),
            image: String(t.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
            url: String(t.previewUrl).replace(/^http:\/\//i, 'https://'),
            duration: Math.round((t.trackTimeMillis || 30000) / 1000),
          }));
        results = [...results, ...itunesSongs];
      }
    }
  } catch (e) {}

  // 2. Audius Full-Length Independent & Phonk Tracks
  try {
    const res = await safeFetch(
      `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(cleanQ)}&app_name=MusicOn`
    );
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data)) {
        const audTracks: Song[] = json.data
          .filter((t: any) => t?.title && isOriginalTrack(t.title))
          .slice(0, 12)
          .map((t: any) => ({
            id: `aud_${t.id}`,
            title: String(t.title).trim(),
            artist: String(t.user?.name || 'Artist').trim(),
            album: String(t.genre || 'Independent'),
            image: t.artwork?.['480x480'] || t.artwork?.['150x150'] || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300',
            url: `https://discoveryprovider.audius.co/v1/tracks/${t.id}/stream?app_name=MusicOn`,
            duration: Number(t.duration || 180),
          }));
        results = [...results, ...audTracks];
      }
    }
  } catch (e) {}

  return results.slice(0, limit);
}

export async function getSearchSuggestions(query: string) {
  if (query.trim().length < 2) return [];
  const list = await searchTracksAPI(query, 6, 'all');
  return list.map((s) => ({ text: `${s.title} • ${s.artist}`, type: 'Play', song: s }));
}

export async function searchAlbumsAPI(query: string, limit = 10): Promise<AlbumItem[]> {
  try {
    const res = await safeFetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=album&country=IN&limit=${limit}`
    );
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.results)) {
        return json.results.map((al: any) => ({
          id: String(al.collectionId),
          title: String(al.collectionName || 'Album').trim(),
          subtitle: String(al.artistName || 'Various Artists').trim(),
          image: String(al.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
        }));
      }
    }
  } catch (e) {}
  return [];
}

export async function fetchAlbumSongs(albumId: string, fallbackTitle: string): Promise<Song[]> {
  try {
    const res = await safeFetch(`https://itunes.apple.com/lookup?id=${encodeURIComponent(albumId)}&entity=song`);
    if (res.ok) {
      const json = await res.json();
      const tracks = (json?.results || []).filter((r: any) => r.wrapperType === 'track' && r.previewUrl);
      if (tracks.length > 0) {
        return tracks.map((t: any) => ({
          id: `itu_${t.trackId}`,
          title: String(t.trackName).trim(),
          artist: String(t.artistName || 'Artist').trim(),
          album: fallbackTitle,
          image: String(t.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
          url: String(t.previewUrl).replace(/^http:\/\//i, 'https://'),
          duration: Math.round((t.trackTimeMillis || 30000) / 1000),
        }));
      }
    }
  } catch (e) {}
  return searchTracksAPI(fallbackTitle, 15, 'album');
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
  return `♪ ${title}\nArtist: ${artist}\n\n(Lyrics currently unavailable for this track)`;
}
