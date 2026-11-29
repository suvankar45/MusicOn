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

const MIRRORS = [
  'https://saavn.sumit.co/api',
  'https://saavn.dev/api',
  'https://jiosaavn-api-privatecvc2.vercel.app',
];

async function safeFetch(url: string, opts: any = {}, ms = 4500) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { ...opts, signal: c.signal });
    clearTimeout(t);
    return r;
  } catch (e) {
    clearTimeout(t);
    throw e;
  }
}

const clean = (s: any) =>
  String(s || '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#039;/g, "'").trim();

const pickUrl = (dl: any[], q: '320kbps' | '160kbps' | '96kbps' = '320kbps') => {
  if (!Array.isArray(dl) || !dl.length) return '';
  const u = dl.find((d: any) => d.quality === q)?.url || (q === '96kbps' ? dl[0]?.url : dl[dl.length - 1]?.url) || '';
  return u.replace(/^http:\/\//i, 'https://');
};

export async function searchTracksAPI(
  query: string,
  limit = 25,
  filter: 'all' | 'song' | 'artist' | 'album' | 'lyricist' = 'all',
  quality: '320kbps' | '160kbps' | '96kbps' = '320kbps'
): Promise<Song[]> {
  const q = query.trim();
  if (!q) return [];
  const term = filter === 'lyricist' ? `${q} lyrics` : q;
  let songs: Song[] = [];

  for (const base of MIRRORS) {
    try {
      const res = await safeFetch(`${base}/search/songs?query=${encodeURIComponent(term)}&limit=${limit}`);
      if (!res.ok) continue;
      const json = await res.json();
      const raw = json?.data?.results || json?.results || [];
      if (Array.isArray(raw) && raw.length > 0) {
        songs = raw.map((it: any) => ({
          id: String(it.id),
          title: clean(it.name || it.title || 'Unknown'),
          artist: clean(it.artists?.primary?.map((a: any) => a.name).join(', ') || it.primaryArtists || 'Artist'),
          album: clean(it.album?.name || ''),
          image: (it.image || [])[(it.image || []).length - 1]?.url || 'https://via.placeholder.com/300',
          url: pickUrl(it.downloadUrl || [], quality),
          duration: Number(it.duration || 210),
        })).filter((s) => s.url !== '');
        if (songs.length > 0) break;
      }
    } catch (e) {}
  }

  if (songs.length < 4) {
    try {
      const res = await safeFetch(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(term)}&app_name=MusicOn`);
      const json = await res.json();
      if (Array.isArray(json?.data)) {
        const extra = json.data.slice(0, 12).map((t: any) => ({
          id: `aud_${t.id}`,
          title: clean(t.title),
          artist: clean(t.user?.name || 'Artist'),
          album: 'Indie / Remix',
          image: t.artwork?.['480x480'] || 'https://via.placeholder.com/300',
          url: `https://discoveryprovider.audius.co/v1/tracks/${t.id}/stream?app_name=MusicOn`,
          duration: Number(t.duration || 180),
        }));
        songs = [...songs, ...extra];
      }
    } catch (e) {}
  }

  const ql = q.toLowerCase();
  return songs.sort((a, b) => {
    const pts = (s: Song) => {
      if (filter === 'artist') return s.artist.toLowerCase().includes(ql) ? 15 : 0;
      if (filter === 'album') return (s.album || '').toLowerCase().includes(ql) ? 15 : 0;
      let p = 0;
      if (s.title.toLowerCase() === ql) p += 25;
      else if (s.title.toLowerCase().includes(ql)) p += 12;
      if (s.artist.toLowerCase().includes(ql)) p += 7;
      if ((s.album || '').toLowerCase().includes(ql)) p += 5;
      return p;
    };
    return pts(b) - pts(a);
  });
}

export async function getSearchSuggestions(query: string) {
  if (query.trim().length < 2) return [];
  const list = await searchTracksAPI(query, 6, 'all', '320kbps');
  return list.map((s) => ({ text: `${s.title} • ${s.artist}`, type: 'Play', song: s }));
}

export async function searchAlbumsAPI(query: string, limit = 10): Promise<AlbumItem[]> {
  for (const base of MIRRORS) {
    try {
      const res = await safeFetch(`${base}/search/albums?query=${encodeURIComponent(query)}&limit=${limit}`);
      if (!res.ok) continue;
      const json = await res.json();
      const raw = json?.data?.results || json?.results || [];
      if (Array.isArray(raw) && raw.length > 0) {
        return raw.map((al: any) => ({
          id: String(al.id),
          title: clean(al.name || al.title || 'Album'),
          subtitle: clean(al.artists?.primary?.map((a: any) => a.name).join(', ') || al.year || 'Album'),
          image: (al.image || [])[(al.image || []).length - 1]?.url || 'https://via.placeholder.com/300',
        }));
      }
    } catch (e) {}
  }
  return [];
}

export async function fetchAlbumSongs(albumId: string, fallback: string): Promise<Song[]> {
  for (const base of MIRRORS) {
    try {
      const res = await safeFetch(`${base}/albums?id=${encodeURIComponent(albumId)}`);
      if (!res.ok) continue;
      const json = await res.json();
      const raw = json?.data?.songs || [];
      if (Array.isArray(raw) && raw.length > 0) {
        return raw.map((it: any) => ({
          id: String(it.id),
          title: clean(it.name || it.title),
          artist: clean(it.artists?.primary?.map((a: any) => a.name).join(', ') || 'Artist'),
          album: fallback,
          image: (it.image || [])[(it.image || []).length - 1]?.url || 'https://via.placeholder.com/300',
          url: pickUrl(it.downloadUrl || [], '320kbps'),
          duration: Number(it.duration || 210),
        })).filter((s) => s.url !== '');
      }
    } catch (e) {}
  }
  return searchTracksAPI(fallback, 15, 'album');
}

export async function fetchSongLyrics(title: string, artist: string): Promise<string> {
  try {
    const t = title.split('(')[0].split('-')[0].trim();
    const a = artist.split(',')[0].trim();
    const res = await safeFetch(`https://lrclib.net/api/get?track_name=${encodeURIComponent(t)}&artist_name=${encodeURIComponent(a)}`, {}, 3500);
    if (res.ok) {
      const j = await res.json();
      if (j?.plainLyrics) return j.plainLyrics;
    }
  } catch (e) {}
  return `♪ ${title}\nArtist: ${artist}\n\n(Lyrics currently unavailable for this track)`;
}

export async function fetchSpotifyPlaylistTracks(spotifyUrl: string, onProgress: (m: string) => void): Promise<CustomPlaylist> {
  const m = spotifyUrl.match(/playlist\/([a-zA-Z0-9]+)/);
  if (!m) throw new Error('Valid Spotify Playlist URL paste korun');
  const pid = m[1];
  onProgress('Spotify playlist fetch hocche...');
  let name = 'Spotify Playlist';
  let cover = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300';
  let tracks: { title: string; artist: string }[] = [];

  try {
    const tr = await safeFetch('https://open.spotify.com/get_access_token?reason=transport&productType=web_player', { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const tj = await tr.json();
    if (tj?.accessToken) {
      const mr = await safeFetch(`https://api.spotify.com/v1/playlists/${pid}?fields=name,images,tracks.total`, { headers: { Authorization: `Bearer ${tj.accessToken}` } });
      if (mr.ok) {
        const meta = await mr.json();
        name = meta.name || name;
        cover = meta.images?.[0]?.url || cover;
        const total = Math.min(meta.tracks?.total || 0, 300);
        for (let off = 0; off < total; off += 100) {
          onProgress(`Reading tracks (${off}/${total})...`);
          const pr = await safeFetch(`https://api.spotify.com/v1/playlists/${pid}/tracks?limit=100&offset=${off}&fields=items(track(name,artists(name)))`, { headers: { Authorization: `Bearer ${tj.accessToken}` } });
          if (!pr.ok) break;
          const pj = await pr.json();
          (pj.items || []).forEach((it: any) => {
            if (it?.track?.name) tracks.push({ title: it.track.name, artist: it.track.artists?.[0]?.name || '' });
          });
        }
      }
    }
  } catch (e) {}

  if (!tracks.length) {
    const er = await safeFetch(`https://open.spotify.com/embed/playlist/${pid}`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const html = await er.text();
    const jm = html.match(/<script id="__NEXT_DATA__" type="application\/json">(.+?)<\/script>/);
    if (!jm) throw new Error('Playlist-ti Private ache. Public kore abar try korun.');
    const ent = JSON.parse(jm[1])?.props?.pageProps?.state?.data?.entity;
    name = ent?.name || name;
    cover = ent?.coverArt?.sources?.[0]?.url || cover;
    tracks = (ent?.trackList || []).map((t: any) => ({ title: t.title, artist: (t.subtitle || '').split(',')[0] }));
  }

  const matched: Song[] = [];
  for (let i = 0; i < tracks.length; i += 4) {
    const batch = tracks.slice(i, i + 4);
    onProgress(`Syncing (${matched.length} added / ${Math.min(i + 4, tracks.length)} of ${tracks.length})...`);
    const res = await Promise.allSettled(batch.map((t) => searchTracksAPI(`${t.title} ${t.artist}`.trim(), 1)));
    res.forEach((r) => {
      if (r.status === 'fulfilled' && r.value[0] && !matched.some((s) => s.id === r.value[0].id)) matched.push(r.value[0]);
    });
  }
  if (!matched.length) throw new Error('Gan-gulo match kora jayni.');
  return { id: `sp_${pid}_${Date.now()}`, name, cover, songs: matched };
}
