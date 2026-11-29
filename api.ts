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

export interface CustomPlaylist {
  id: string;
  name: string;
  cover: string;
  songs: Song[];
}

const SAAVN_MIRRORS = [
  'https://saavn.dev/api',
  'https://jiosaavn-api-privatecvc2.vercel.app',
  'https://saavn.sumit.co/api',
];

async function fetchWithTimeout(url: string, options: any = {}, ms = 4500) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (e) {
    clearTimeout(id);
    throw e;
  }
}

function cleanText(str: any): string {
  return String(str || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#039;/g, "'")
    .trim();
}

export async function searchTracksAPI(query: string, limit = 20, filter: 'all' | 'song' | 'artist' | 'album' | 'lyricist' = 'all'): Promise<Song[]> {
  const cleanQ = query.trim();
  if (!cleanQ) return [];
  const searchTerm = filter === 'lyricist' ? `${cleanQ} lyrics` : cleanQ;

  for (const baseUrl of SAAVN_MIRRORS) {
    try {
      const res = await fetchWithTimeout(`${baseUrl}/search/songs?query=${encodeURIComponent(searchTerm)}&limit=${limit}`);
      if (!res.ok) continue;
      const json = await res.json();
      const results = json?.data?.results || json?.results || [];
      if (Array.isArray(results) && results.length > 0) {
        const mapped: Song[] = results.map((item: any) => {
          const dl = item.downloadUrl || [];
          const bestAudio = dl.find((d: any) => d.quality === '320kbps')?.url || dl[dl.length - 1]?.url || '';
          const imgs = item.image || [];
          return {
            id: String(item.id),
            title: cleanText(item.name || item.title || 'Unknown'),
            artist: cleanText(item.artists?.primary?.map((a: any) => a.name).join(', ') || item.primaryArtists || 'Unknown Artist'),
            album: cleanText(item.album?.name || ''),
            image: imgs[imgs.length - 1]?.url || 'https://via.placeholder.com/300',
            url: bestAudio.replace(/^http:\/\//i, 'https://'),
            duration: Number(item.duration || 210),
          };
        }).filter((s) => s.url !== '');

        const qLower = cleanQ.toLowerCase();
        const scored = mapped.sort((a, b) => {
          const score = (s: Song) => {
            const t = s.title.toLowerCase();
            const ar = s.artist.toLowerCase();
            const al = (s.album || '').toLowerCase();
            if (filter === 'artist') return ar.includes(qLower) ? 10 : 0;
            if (filter === 'album') return al.includes(qLower) ? 10 : 0;
            let pts = 0;
            if (t === qLower) pts += 20;
            else if (t.startsWith(qLower)) pts += 12;
            else if (t.includes(qLower)) pts += 8;
            if (ar.includes(qLower)) pts += 6;
            if (al.includes(qLower)) pts += 5;
            return pts;
          };
          return score(b) - score(a);
        });

        if (scored.length > 0) return scored;
      }
    } catch (e) {}
  }

  try {
    const res = await fetchWithTimeout(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(searchTerm)}&app_name=MusicOn`);
    const json = await res.json();
    if (Array.isArray(json?.data) && json.data.length > 0) {
      return json.data.slice(0, limit).map((t: any) => ({
        id: `aud_${t.id}`,
        title: cleanText(t.title || 'Unknown Track'),
        artist: cleanText(t.user?.name || 'Unknown Artist'),
        album: 'Audius',
        image: t.artwork?.['480x480'] || 'https://via.placeholder.com/300',
        url: `https://discoveryprovider.audius.co/v1/tracks/${t.id}/stream?app_name=MusicOn`,
        duration: Number(t.duration || 180),
      }));
    }
  } catch (e) {}
  return [];
}

export async function fetchSpotifyPlaylistTracks(spotifyUrl: string, onProgress: (msg: string) => void): Promise<CustomPlaylist> {
  const match = spotifyUrl.match(/playlist\/([a-zA-Z0-9]+)/);
  if (!match) throw new Error('Sothik Spotify Playlist URL paste korun');
  const playlistId = match[1];

  onProgress('Spotify playlist link check kora hocche...');
  let playlistName = 'Spotify Imported Playlist';
  let playlistCover = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300';
  let rawTracks: { title: string; artist: string }[] = [];

  try {
    const tokenRes = await fetchWithTimeout('https://open.spotify.com/get_access_token?reason=transport&productType=web_player', {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    }, 5000);
    if (tokenRes.ok) {
      const tokenJson = await tokenRes.json();
      const accessToken = tokenJson?.accessToken;
      if (accessToken) {
        const metaRes = await fetchWithTimeout(`https://api.spotify.com/v1/playlists/${playlistId}?fields=name,images,tracks.total`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }, 5000);
        if (metaRes.ok) {
          const meta = await metaRes.json();
          playlistName = meta.name || playlistName;
          playlistCover = meta.images?.[0]?.url || playlistCover;
          const total = Math.min(meta.tracks?.total || 0, 300);

          for (let offset = 0; offset < total; offset += 100) {
            onProgress(`Spotify list fetch hocche (${offset}/${total})...`);
            const pageRes = await fetchWithTimeout(`https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=100&offset=${offset}&fields=items(track(name,artists(name)))`, {
              headers: { Authorization: `Bearer ${accessToken}` },
            }, 6000);
            if (!pageRes.ok) break;
            const pageJson = await pageRes.json();
            for (const item of pageJson.items || []) {
              if (item?.track?.name) {
                rawTracks.push({
                  title: item.track.name,
                  artist: item.track.artists?.[0]?.name || '',
                });
              }
            }
          }
        }
      }
    }
  } catch (e) {}

  if (rawTracks.length === 0) {
    onProgress('Backup method diye Spotify playlist pora hocche...');
    const embedRes = await fetchWithTimeout(`https://open.spotify.com/embed/playlist/${playlistId}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    }, 6000);
    const html = await embedRes.text();
    const jsonMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">(.+?)<\/script>/);
    if (!jsonMatch) throw new Error('Playlist-ti Private ache. Spotify-te giye playlist-ti Public kore abar try korun.');
    const entity = JSON.parse(jsonMatch[1])?.props?.pageProps?.state?.data?.entity;
    playlistName = entity?.name || playlistName;
    playlistCover = entity?.coverArt?.sources?.[0]?.url || playlistCover;
    rawTracks = (entity?.trackList || []).map((t: any) => ({ title: t.title, artist: (t.subtitle || '').split(',')[0] }));
  }

  if (rawTracks.length === 0) throw new Error('Ei playlist-e kono public gan paoa jayni.');

  const matchedSongs: Song[] = [];
  const batchSize = 4;
  for (let i = 0; i < rawTracks.length; i += batchSize) {
    const batch = rawTracks.slice(i, i + batchSize);
    onProgress(`Adding songs (${matchedSongs.length} added / ${Math.min(i + batchSize, rawTracks.length)} of ${rawTracks.length})...`);
    const results = await Promise.allSettled(
      batch.map((t) => searchTracksAPI(`${t.title} ${t.artist}`.trim(), 1))
    );
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value.length > 0) {
        const song = r.value[0];
        if (!matchedSongs.some((s) => s.id === song.id)) matchedSongs.push(song);
      }
    }
  }

  if (matchedSongs.length === 0) throw new Error('Gan-gulo online library-te match kora jayni.');

  return {
    id: `sp_${playlistId}_${Date.now()}`,
    name: playlistName,
    cover: playlistCover,
    songs: matchedSongs,
  };
      }
