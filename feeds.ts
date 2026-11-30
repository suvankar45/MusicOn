import { AlbumItem, Song, searchAlbumsAPI, searchTracksAPI } from './api';

const CAT_QUERIES: Record<string, { title: string; query: string; limit: number }[]> = {
  All: [
    { title: 'Top 50 Popular This Month', query: 'Top Hits Electronic Pop', limit: 25 },
    { title: 'Fresh New Releases', query: 'New Release Indie Pop', limit: 20 },
    { title: 'Hindi & Desi Vibes', query: 'Hindi Bollywood Indie', limit: 15 },
    { title: 'Bengali Indie & Folk', query: 'Bengali Bangla Music', limit: 15 },
    { title: 'Punjabi & Bhangra Beats', query: 'Punjabi Bhangra', limit: 15 },
    { title: 'Trending Phonk & Drift', query: 'Brazilian Phonk Drift', limit: 15 },
    { title: 'Golden Era Retro Classics', query: 'Classic Retro Acoustic', limit: 15 },
  ],
  'Old Classics': [
    { title: 'Retro Acoustic & Classics', query: 'Classic Acoustic Retro', limit: 25 },
    { title: 'Evergreen Instrumental & Vocal', query: 'Evergreen Classic Ballad', limit: 20 },
  ],
  Hindi: [{ title: 'Top Hindi & Desi Tracks', query: 'Hindi Bollywood', limit: 30 }],
  Bengali: [{ title: 'Top Bengali & Bangla Tracks', query: 'Bengali Bangla', limit: 30 }],
  English: [{ title: 'Top 50 Global English Hits', query: 'Pop Rock Hits', limit: 30 }],
  Punjabi: [{ title: 'Top Punjabi Beats', query: 'Punjabi Bhangra', limit: 30 }],
  South: [{ title: 'South Indian Fusion & Beats', query: 'Tamil Telugu Fusion', limit: 30 }],
  Bihari: [{ title: 'Folk & Desi Rhythms', query: 'Indian Folk Desi', limit: 30 }],
  Phonk: [{ title: 'Trending Phonk & Gym Bass', query: 'Phonk Drift Bass', limit: 30 }],
};

export async function fetchCategoryData(
  cat: string,
  onFastLoad?: (sections: { title: string; songs: Song[] }[]) => void,
  history: Song[] = []
) {
  const list = CAT_QUERIES[cat] || CAT_QUERIES.All;

  // Joytify-style Personalized Suggestions from Listening History
  const topArtist = history[0]?.artist?.split(',')[0]?.trim();
  const suggestQuery = topArtist ? topArtist : 'Trending Chill Pop';
  const suggestTitle = topArtist ? `Suggested Based on ${topArtist}` : 'Quick Picks For You';

  const [suggestedSongs, firstTwo] = await Promise.all([
    searchTracksAPI(suggestQuery, 12, 'all'),
    Promise.all(list.slice(0, 2).map(async (s) => ({ title: s.title, songs: await searchTracksAPI(s.query, s.limit) }))),
  ]);

  const initialSections = [
    ...(suggestedSongs.length > 0 ? [{ title: suggestTitle, songs: suggestedSongs }] : []),
    ...firstTwo.filter((s) => s.songs.length > 0),
  ];

  if (onFastLoad && initialSections.length > 0) onFastLoad(initialSections);

  const [albums, rest] = await Promise.all([
    searchAlbumsAPI(cat === 'All' ? 'Featured Album' : cat, 10),
    Promise.all(list.slice(2).map(async (s) => ({ title: s.title, songs: await searchTracksAPI(s.query, s.limit) }))),
  ]);

  return {
    albums: albums.length > 0 ? [{ title: 'Featured Albums & Collections', albums }] : [],
    sections: [...initialSections, ...rest.filter((s) => s.songs.length > 0)],
  };
}
