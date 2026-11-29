export interface Song {
  id: string;
  title: string;
  artist: string;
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

export async function searchTracksAPI(query: string, limit = 20): Promise<Song[]> {
  for (const baseUrl of SAAVN_MIRRORS) {
    try {
      const res = await fetch(`${baseUrl}/search/songs?query=${encodeURIComponent(query)}&limit=${limit}`);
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
            title: String(item.name || item.title || 'Unknown').replace(/&quot;/g, '"').replace(/&amp;/g, '&'),
            artist: item.artists?.primary?.map((a: any) => a.name).join(', ') || item.primaryArtists || 'Unknown Artist',
            image: imgs[imgs.length - 1]?.url || 'https://via.placeholder.com/300',
            url: bestAudio.replace(/^http:\/\//i, 'https://'),
            duration: Number(item.duration || 210),
          };
        });
        const valid = mapped.filter((s) => s.url !== '');
        if (valid.length > 0) return valid;
      }
    } catch (e) {}
  }

  try {
    const res = await fetch(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=MusicOn`);
    const json = await res.json();
    if (Array.isArray(json?.data) && json.data.length > 0) {
      return json.data.slice(0, limit).map((t: any) => ({
        id: `aud_${t.id}`,
        title: t.title || 'Unknown Track',
        artist: t.user?.name || 'Unknown Artist',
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

  onProgress('Spotify playlist metadata fetch kora hocche...');
  let playlistName = 'Spotify Imported Playlist';
  let playlistCover = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300';
  let rawTracks: { title: string; artist: string }[] = [];

  try {
    const tokenRes = await fetch('https://open.spotify.com/get_access_token?reason=transport&productType=web_player', {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    const tokenJson = await tokenRes.json();
    const accessToken = tokenJson?.accessToken;

    if (accessToken) {
      const metaRes = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}?fields=name,images,tracks.total`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (metaRes.ok) {
        const meta = await metaRes.json();
        playlistName = meta.name || playlistName;
        playlistCover = meta.images?.[0]?.url || playlistCover;
        const total = meta.tracks?.total || 0;

        for (let offset = 0; offset < total; offset += 100) {
          onProgress(`Spotify theke ganer list ana hocche (${offset}/${total})...`);
          const pageRes = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=100&offset=${offset}&fields=items(track(name,artists(name)))`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (!pageRes.ok) break;
          const pageJson = await pageRes.json();
          for (const item of pageJson.items || []) {
            if (item?.track?.name) {
              rawTracks.push({
                title: item.track.name,
                artist: item.track.artists?.map((a: any) => a.name).join(' ') || '',
              });
            }
          }
        }
      }
    }
  } catch (e) {}

  if (rawTracks.length === 0) {
    const embedRes = await fetch(`https://open.spotify.com/embed/playlist/${playlistId}`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const html = await embedRes.text();
    const jsonMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">(.+?)<\/script>/);
    if (!jsonMatch) throw new Error('Playlist private ba read kora jacche na.');
    const entity = JSON.parse(jsonMatch[1])?.props?.pageProps?.state?.data?.entity;
    playlistName = entity?.name || playlistName;
    playlistCover = entity?.coverArt?.sources?.[0]?.url || playlistCover;
    rawTracks = (entity?.trackList || []).map((t: any) => ({ title: t.title, artist: t.subtitle || '' }));
  }

  if (rawTracks.length === 0) throw new Error('Ei playlist-e kono public gan paoa jayni.');

  const matchedSongs: Song[] = [];
  const batchSize = 5;
  for (let i = 0; i < rawTracks.length; i += batchSize) {
    const batch = rawTracks.slice(i, i + batchSize);
    onProgress(`Matching (${Math.min(i + batchSize, rawTracks.length)}/${rawTracks.length})...`);
    const results = await Promise.all(
      batch.map((t) => searchTracksAPI(`${t.title} ${t.artist}`.trim(), 1))
    );
    for (const found of results) {
      if (found.length > 0 && !matchedSongs.some((s) => s.id === found[0].id)) {
        matchedSongs.push(found[0]);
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
