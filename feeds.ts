import { AlbumItem, Song, searchAlbumsAPI, searchTracksAPI } from './api';

const ALBUM_QUERIES: Record<string, { title: string; query: string }[]> = {
  All: [
    { title: 'New Releases & Upcoming Albums (Hindi)', query: 'New Hindi Movie Albums 2026' },
    { title: 'New Bengali & South Albums', query: 'Latest Bengali Tamil Movie Albums 2026' },
  ],
  Hindi: [{ title: 'Latest & Upcoming Hindi Movie Albums', query: 'New Bollywood Movie Albums 2026' }],
  Bengali: [{ title: 'Latest & Upcoming Bengali Albums', query: 'New Bengali Movie Albums' }],
  English: [{ title: 'New Global English Albums', query: 'New English Pop Albums 2026' }],
  Punjabi: [{ title: 'New Punjabi & Pakistani Albums', query: 'Latest Punjabi Albums 2026' }],
  South: [{ title: 'Latest South Movie Albums', query: 'New Tamil Telugu Movie Albums 2026' }],
  Bihari: [{ title: 'New Bhojpuri & Bihari Albums', query: 'Latest Bhojpuri Albums 2026' }],
  'Old Classics': [{ title: 'Golden Era Evergreen Movie Albums', query: 'Kishore Kumar Lata Old Movie Albums' }],
  Phonk: [{ title: 'Trending Phonk & Drift Albums', query: 'Brazilian Phonk Album' }],
};

const SONG_CONFIGS: Record<string, { title: string; query: string; limit: number }[]> = {
  All: [
    { title: 'Top 50 Global & India Trending', query: 'Top 50 India Hits 2026', limit: 25 },
    { title: 'New & Upcoming Releases (All Languages)', query: 'New Release Songs Hindi Bengali English 2026', limit: 20 },
    { title: 'Latest Hindi & Bollywood Hits', query: 'Latest Bollywood Hindi Hits', limit: 15 },
    { title: 'Golden Era Old Classics (All Languages)', query: 'Kishore Kumar Lata Hemanta Old Classics', limit: 15 },
    { title: 'Latest Bengali Hits', query: 'Latest Bengali Songs Arijit Anupam', limit: 15 },
    { title: 'Punjabi & Pakistani Chartbusters', query: 'Latest Punjabi Pakistani Coke Studio Hits', limit: 15 },
    { title: 'South Indian Hits (Tamil & Telugu)', query: 'Latest Tamil Telugu Anirudh Hits', limit: 15 },
    { title: 'Bihari & Bhojpuri Trending', query: 'Latest Bhojpuri Bihari Hit Songs', limit: 15 },
    { title: 'Trending Phonk & Bass', query: 'Brazilian Phonk Drift Bass', limit: 15 },
  ],
  'Old Classics': [
    { title: 'Hindi Golden Era (Kishore, Lata, Rafi)', query: 'Kishore Kumar Lata Mohammed Rafi Old Hits', limit: 25 },
    { title: 'Bengali Swarnajug (Hemanta, Manna Dey)', query: 'Hemanta Mukherjee Manna Dey Old Classics', limit: 25 },
    { title: 'English 70s, 80s & 90s Retro Classics', query: '80s 90s English Classic Hits', limit: 20 },
  ],
  Hindi: [{ title: 'Top 50 New & Trending Hindi', query: 'Latest Hindi Bollywood Hits 2026', limit: 30 }],
  Bengali: [{ title: 'Top 50 New & Trending Bengali', query: 'Latest Bengali Hit Songs 2026', limit: 30 }],
  English: [{ title: 'Top 50 New Global English', query: 'Top 50 Global English Hits 2026', limit: 30 }],
  Punjabi: [{ title: 'Top 50 Punjabi & Pakistani', query: 'Latest Punjabi Diljit AP Dhillon Atif', limit: 30 }],
  South: [{ title: 'Top 50 South (Tamil/Telugu/Malayalam)', query: 'Latest South Indian Hit Songs 2026', limit: 30 }],
  Bihari: [{ title: 'Top 50 Bihari & Bhojpuri', query: 'Top Bhojpuri Bihari Trending Songs', limit: 30 }],
  Phonk: [{ title: 'Trending Phonk & Gym Bass', query: 'Phonk Aggressive Drift Gym Mix', limit: 30 }],
};

export async function fetchCategoryData(cat: string): Promise<{
  albums: { title: string; albums: AlbumItem[] }[];
  sections: { title: string; songs: Song[] }[];
}> {
  const [loadedAlbums, loadedSongs] = await Promise.all([
    Promise.all(
      (ALBUM_QUERIES[cat] || ALBUM_QUERIES.All).map(async (a) => ({
        title: a.title,
        albums: await searchAlbumsAPI(a.query, 10),
      }))
    ),
    Promise.all(
      (SONG_CONFIGS[cat] || SONG_CONFIGS.All).map(async (s) => ({
        title: s.title,
        songs: await searchTracksAPI(s.query, s.limit),
      }))
    ),
  ]);

  return {
    albums: loadedAlbums.filter((a) => a.albums.length > 0),
    sections: loadedSongs.filter((s) => s.songs.length > 0),
  };
}
