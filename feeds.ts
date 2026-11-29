import { AlbumItem, Song, searchAlbumsAPI, searchTracksAPI } from './api';

const ALBUM_QUERIES: Record<string, { title: string; query: string }[]> = {
  All: [
    { title: 'New Releases & Upcoming Albums (Hindi)', query: 'New Hindi Movie Albums' },
    { title: 'New Bengali & South Albums', query: 'Latest Bengali Tamil Movie Albums' },
  ],
  Hindi: [{ title: 'Latest & Upcoming Hindi Movie Albums', query: 'New Bollywood Movie Albums' }],
  Bengali: [{ title: 'Latest & Upcoming Bengali Albums', query: 'New Bengali Movie Albums' }],
  English: [{ title: 'New Global English Albums', query: 'New English Pop Albums' }],
  Punjabi: [{ title: 'New Punjabi & Pakistani Albums', query: 'Latest Punjabi Albums' }],
  South: [{ title: 'Latest South Movie Albums', query: 'New Tamil Telugu Movie Albums' }],
  Bihari: [{ title: 'New Bhojpuri & Bihari Albums', query: 'Latest Bhojpuri Albums' }],
  'Old Classics': [{ title: 'Golden Era Evergreen Movie Albums', query: 'Kishore Kumar Lata Old Movie Albums' }],
  Phonk: [{ title: 'Trending Phonk & Drift Albums', query: 'Brazilian Phonk Album' }],
};

const SONG_CONFIGS: Record<string, { title: string; query: string; limit: number }[]> = {
  All: [
    { title: 'Top 50 Trending Now (India & Global)', query: 'Trending Hindi English Hits', limit: 25 },
    { title: 'New Releases (All Languages)', query: 'New Songs Arijit Pritam Anirudh', limit: 20 },
    { title: 'Latest Bengali Hits', query: 'Latest Bengali Songs Arijit Anupam', limit: 15 },
    { title: 'Golden Era Old Classics', query: 'Kishore Kumar Lata Hemanta Old Hits', limit: 15 },
    { title: 'Punjabi & Pakistani Chartbusters', query: 'Latest Punjabi Diljit Atif Coke Studio', limit: 15 },
    { title: 'South Indian Hits (Tamil & Telugu)', query: 'Latest Tamil Telugu Anirudh Hits', limit: 15 },
    { title: 'Bihari & Bhojpuri Trending', query: 'Latest Bhojpuri Pawan Khesari Hit Songs', limit: 15 },
    { title: 'Trending Phonk & Bass', query: 'Brazilian Phonk Drift Bass', limit: 15 },
  ],
  'Old Classics': [
    { title: 'Hindi Golden Era (Kishore, Lata, Rafi)', query: 'Kishore Kumar Lata Mohammed Rafi Old Hits', limit: 25 },
    { title: 'Bengali Swarnajug (Hemanta, Manna Dey)', query: 'Hemanta Mukherjee Manna Dey Old Classics', limit: 25 },
    { title: 'English 70s, 80s & 90s Retro Classics', query: '80s 90s English Classic Hits', limit: 20 },
  ],
  Hindi: [{ title: 'Top 50 New & Trending Hindi', query: 'Latest Hindi Bollywood Hits', limit: 30 }],
  Bengali: [{ title: 'Top 50 New & Trending Bengali', query: 'Latest Bengali Hit Songs', limit: 30 }],
  English: [{ title: 'Top 50 New Global English', query: 'Top Global English Pop Hits', limit: 30 }],
  Punjabi: [{ title: 'Top 50 Punjabi & Pakistani', query: 'Latest Punjabi Diljit AP Dhillon Atif', limit: 30 }],
  South: [{ title: 'Top 50 South (Tamil/Telugu/Malayalam)', query: 'Latest South Indian Hit Songs', limit: 30 }],
  Bihari: [{ title: 'Top 50 Bihari & Bhojpuri', query: 'Top Bhojpuri Bihari Trending Songs', limit: 30 }],
  Phonk: [{ title: 'Trending Phonk & Gym Bass', query: 'Phonk Aggressive Drift Gym Mix', limit: 30 }],
};

export async function fetchCategoryData(
  cat: string,
  onPartial?: (albums: { title: string; albums: AlbumItem[] }[], sections: { title: string; songs: Song[] }[]) => void
) {
  const sList = SONG_CONFIGS[cat] || SONG_CONFIGS.All;
  const aList = ALBUM_QUERIES[cat] || ALBUM_QUERIES.All;

  // Stage 1: Instant load first 2 trending sections so screen never stays blank
  const firstTwo = await Promise.all(
    sList.slice(0, 2).map(async (s) => ({ title: s.title, songs: await searchTracksAPI(s.query, s.limit) }))
  );
  const validFirst = firstTwo.filter((s) => s.songs.length > 0);
  if (onPartial && validFirst.length > 0) onPartial([], validFirst);

  // Stage 2: Load remaining language sections & albums
  const [loadedAlbums, restSongs] = await Promise.all([
    Promise.all(aList.map(async (a) => ({ title: a.title, albums: await searchAlbumsAPI(a.query, 10) }))),
    Promise.all(sList.slice(2).map(async (s) => ({ title: s.title, songs: await searchTracksAPI(s.query, s.limit) }))),
  ]);

  return {
    albums: loadedAlbums.filter((a) => a.albums.length > 0),
    sections: [...validFirst, ...restSongs.filter((s) => s.songs.length > 0)],
  };
}
