export interface Song {
  id: string;
  title: string;
  artist: string;
  album?: string;
  albumId?: string;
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
  language?: string;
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
  return String(str || '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#039;/g, "'").trim();
}

export async function getSearchSuggestions(query: string): Promise<{ text: string; type: string; song?: Song }[]> {
  const q = query.trim();
  if (!q) return [];
  const list: { text: string; type: string; song?: Song }[] = [];

  try {
    const res = await fetchWithTimeout(`https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(q)}`, {}, 2500);
    if (res.ok) {
      const json = await res.json();
      const terms: string[] = Array.isArray(json?.[1]) ? json[1].slice(0, 5) : [];
      terms.forEach((t) => list.push({ text: t, type: 'Suggestion' }));
    }
  } catch (e) {}

  try {
    const quickSongs = await searchTracksAPI(q, 4, 'all');
    quickSongs.forEach((s) => {
      list.push({ text: `${s.title} - ${s.artist}`, type: 'Song', song: s });
    });
  } catch (e) {}

  return list;
}

export async function searchTracksAPI(query: string, limit = 25, filter: 'all' | 'song' | 'artist' | 'album' | 'lyricist' = 'all'): Promise<Song[]> {
  const cleanQ = query.trim();
  if (!cleanQ) return [];
  const searchTerm = filter === 'lyricist' ? `${cleanQ} lyrics` : cleanQ;
  let combined: Song[] = [];

  for (const baseUrl of SAAVN_MIRRORS) {
    try {
      const res = await fetchWithTimeout(`${baseUrl}/search/songs?query=${encodeURIComponent(searchTerm)}&limit=${limit}`);
      if (!res.ok) continue;
      const json = await res.json();
      const results = json?.data?.results || json?.results || [];
      if (Array.isArray(results) && results.length > 0) {
        combined = results.map((item: any) => {
          const dl = item.downloadUrl || [];
          const bestAudio = dl.find((d: any) => d.quality === '320kbps')?.url || dl[dl.length - 1]?.url || '';
          const imgs = item.image || [];
          return {
            id: String(item.id),
            title: cleanText(item.name || item.title || 'Unknown'),
            artist: cleanText(item.artists?.primary?.map((a: any) => a.name).join(', ') || item.primaryArtists || 'Unknown Artist'),
            album: cleanText(item.album?.name || ''),
            albumId: String(item.album?.id || ''),
            image: imgs[imgs.length - 1]?.url || 'https://via.placeholder.com/300',
            url: bestAudio.replace(/^http:\/\//i, 'https://'),
            duration: Number(item.duration || 210),
          };
        }).filter((s) => s.url !== '');
        if (combined.length > 0) break;
      }
    } catch (e) {}
  }

  if (combined.length < 5) {
    try {
      const res = await fetchWithTimeout(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(searchTerm)}&app_name=MusicOn`);
      const json = await res.json();
      if (Array.isArray(json?.data)) {
        const audTracks: Song[] = json.data.slice(0, 15).map((t: any) => ({
          id: `aud_${t.id}`,
          title: cleanText(t.title || 'Unknown Track'),
          artist: cleanText(t.user?.name || 'Unknown Artist'),
          album: 'Indie / Remix',
          image: t.artwork?.['480x480'] || 'https://via.placeholder.com/300',
          url: `https://discoveryprovider.audius.co/v1/tracks/${t.id}/stream?app_name=MusicOn`,
          duration: Number(t.duration || 180),
        }));
        combined = [...combined, ...audTracks];
      }
    } catch (e) {}
  }

  const qLower = cleanQ.toLowerCase();
  return combined.sort((a, b) => {
    const score = (s: Song) => {
      const t = s.title.toLowerCase();
      const ar = s.artist.toLowerCase();
      const al = (s.album || '').toLowerCase();
      if (filter === 'artist') return ar.includes(qLower) ? 15 : 0;
      if (filter === 'album') return al.includes(qLower) ? 15 : 0;
      let pts = 0;
      if (t === qLower) pts += 25;
      else if (t.startsWith(qLower)) pts += 15;
      else if (t.includes(qLower)) pts += 10;
      if (ar.includes(qLower)) pts += 7;
      if (al.includes(qLower)) pts += 5;
      return pts;
    };
    return score(b) - score(a);
  });
}

export async function searchAlbumsAPI(query: string, limit = 12): Promise<AlbumItem[]> {
  for (const baseUrl of SAAVN_MIRRORS) {
    try {
      const res = await fetchWithTimeout(`${baseUrl}/search/albums?query=${encodeURIComponent(query)}&limit=${limit}`);
      if (!res.ok) continue;
      const json = await res.json();
      const results = json?.data?.results || json?.results || [];
      if (Array.isArray(results) && results.length > 0) {
        return results.map((al: any) => {
          const imgs = al.image || [];
          return {
            id: String(al.id),
            title: cleanText(al.name || al.title || 'Album'),
            subtitle: cleanText(al.artists?.primary?.map((a: any) => a.name).join(', ') || al.year || 'New Release'),
            image: imgs[imgs.length - 1]?.url || 'https://via.placeholder.com/300',
          };
        });
      }
    } catch (e) {}
  }
  return [];
}

export async function fetchAlbumSongs(albumId: string, fallbackTitle: string): Promise<Song[]> {
  for (const baseUrl of SAAVN_MIRRORS) {
    try {
      const res = await fetchWithTimeout(`${baseUrl}/albums?id=${encodeURIComponent(albumId)}`);
      if (!res.ok) continue;
      const json = await res.json();
      const songs = json?.data?.songs || [];
      if (Array.isArray(songs) && songs.length > 0) {
        return songs.map((item: any) => {
          const dl = item.downloadUrl || [];
          const bestAudio = dl.find((d: any) => d.quality === '320kbps')?.url || dl[dl.length - 1]?.url || '';
          const imgs = item.image || [];
          return {
            id: String(item.id),
            title: cleanText(item.name || item.title),
            artist: cleanText(item.artists?.primary?.map((a: any) => a.name).join(', ') || 'Artist'),
            album: fallbackTitle,
            image: imgs[imgs.length - 1]?.url || 'https://via.placeholder.com/300',
            url: bestAudio.replace(/^http:\/\//i, 'https://'),
            duration: Number(item.duration || 210),
          };
        }).filter((s) => s.url !== '');
      }
    } catch (e) {}
  }
  return searchTracksAPI(fallbackTitle, 15, 'album');
}

export async function fetchSongLyrics(title: string, artist: string): Promise<string> {
  try {
    const cleanT = title.split('(')[0].split('-')[0].trim();
    const cleanA = artist.split(',')[0].trim();
    const res = await fetchWithTimeout(`https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanT)}&artist_name=${encodeURIComponent(cleanA)}`, {}, 4000);
    if (res.ok) {
      const json = await res.json();
      if (json?.plainLyrics) return json.plainLyrics;
    }
  } catch (e) {}
  return `♪ ${title}\nArtist: ${artist}\n\n(Live lyrics ei gan-tir jonno ekhono available noy, kintu apni high-quality audio enjoy korte paren!)`;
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
    const tokenRes = await fetchWithTimeout('https://open.spotify.com/get_access_token?reason=transport&productType=web_player', { headers: { 'User-Agent': 'Mozilla/5.0' } }, 5000);
    if (tokenRes.ok) {
      const tokenJson = await tokenRes.json();
      if (tokenJson?.accessToken) {
        const metaRes = await fetchWithTimeout(`https://api.spotify.com/v1/playlists/${playlistId}?fields=name,images,tracks.total`, { headers: { Authorization: `Bearer ${tokenJson.accessToken}` } }, 5000);
        if (metaRes.ok) {
          const meta = await metaRes.json();
          playlistName = meta.name || playlistName;
          playlistCover = meta.images?.[0]?.url || playlistCover;
          const total = Math.min(meta.tracks?.total || 0, 300);
          for (let offset = 0; offset < total; offset += 100) {
            onProgress(`Spotify list fetch hocche (${offset}/${total})...`);
            const pageRes = await fetchWithTimeout(`https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=100&offset=${offset}&fields=items(track(name,artists(name)))`, { headers: { Authorization: `Bearer ${tokenJson.accessToken}` } }, 6000);
            if (!pageRes.ok) break;
            const pageJson = await pageRes.json();
            for (const item of pageJson.items || []) {
              if (item?.track?.name) rawTracks.push({ title: item.track.name, artist: item.track.artists?.[0]?.name || '' });
            }
          }
        }
      }
    }
  } catch (e) {}

  if (rawTracks.length === 0) {
    const embedRes = await fetchWithTimeout(`https://open.spotify.com/embed/playlist/${playlistId}`, { headers: { 'User-Agent': 'Mozilla/5.0' } }, 6000);
    const html = await embedRes.text();
    const jsonMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">(.+?)<\/script>/);
    if (!jsonMatch) throw new Error('Playlist-ti Private ache. Public kore abar try korun.');
    const entity = JSON.parse(jsonMatch[1])?.props?.pageProps?.state?.data?.entity;
    playlistName = entity?.name || playlistName;
    playlistCover = entity?.coverArt?.sources?.[0]?.url || playlistCover;
    rawTracks = (entity?.trackList || []).map((t: any) => ({ title: t.title, artist: (t.subtitle || '').split(',')[0] }));
  }

  const matchedSongs: Song[] = [];
  for (let i = 0; i < rawTracks.length; i += 4) {
    const batch = rawTracks.slice(i, i + 4);
    onProgress(`Adding (${matchedSongs.length} added / ${Math.min(i + 4, rawTracks.length)} of ${rawTracks.length})...`);
    const results = await Promise.allSettled(batch.map((t) => searchTracksAPI(`${t.title} ${t.artist}`.trim(), 1)));
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value.length > 0 && !matchedSongs.some((s) => s.id === r.value[0].id)) {
        matchedSongs.push(r.value[0]);
      }
    }
  }
  if (matchedSongs.length === 0) throw new Error('Gan-gulo online library-te match kora jayni.');
  return { id: `sp_${playlistId}_${Date.now()}`, name: playlistName, cover: playlistCover, songs: matchedSongs };
}
