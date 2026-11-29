import React, { useState, useEffect } from 'react';
import { Text, View, TouchableOpacity, Image, ActivityIndicator, SafeAreaView, Alert, StatusBar, BackHandler } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './styles';
import { AppModals } from './Modals';
import { Song, AlbumItem, CustomPlaylist, searchTracksAPI, searchAlbumsAPI, fetchAlbumSongs, getSearchSuggestions, fetchSongLyrics, fetchSpotifyPlaylistTracks } from './api';
import { HomeTab, SearchTab, LibraryTab, DownloadsTab, ProfileTab } from './Screens';

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'search' | 'library' | 'downloads' | 'profile'>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<'all' | 'song' | 'artist' | 'album' | 'lyricist'>('all');
  const [suggestions, setSuggestions] = useState<{ text: string; type: string; song?: Song }[]>([]);
  const [homeCategory, setHomeCategory] = useState('All');
  const [homeAlbums, setHomeAlbums] = useState<{ title: string; albums: AlbumItem[] }[]>([]);
  const [homeSections, setHomeSections] = useState<{ title: string; songs: Song[] }[]>([]);
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [likedSongs, setLikedSongs] = useState<Song[]>([]);
  const [historySongs, setHistorySongs] = useState<Song[]>([]);
  const [customPlaylists, setCustomPlaylists] = useState<CustomPlaylist[]>([]);
  const [downloads, setDownloads] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [downloadingIds, setDownloadingIds] = useState<string[]>([]);

  const [queue, setQueue] = useState<Song[]>([]);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [showFullPlayer, setShowFullPlayer] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);

  const [showSpotifyModal, setShowSpotifyModal] = useState(false);
  const [spotifyUrl, setSpotifyUrl] = useState('');
  const [importingSpotify, setImportingSpotify] = useState(false);
  const [importProgress, setImportProgress] = useState('');
  const [selectedPlaylist, setSelectedPlaylist] = useState<CustomPlaylist | null>(null);
  const [songToAdd, setSongToAdd] = useState<Song | null>(null);
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const [showEqualizer, setShowEqualizer] = useState(false);
  const [eqEnabled, setEqEnabled] = useState(true);
  const [eqPreset, setEqPreset] = useState('Custom');
  const [eqBands, setEqBands] = useState([65, 50, 75, 60, 80]);
  const [lyricsText, setLyricsText] = useState<string | null>(null);
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null);

  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    const onBackPress = () => {
      if (lyricsText) { setLyricsText(null); return true; }
      if (showCreatePlaylist) { setShowCreatePlaylist(false); return true; }
      if (songToAdd) { setSongToAdd(null); return true; }
      if (showSpotifyModal) { setShowSpotifyModal(false); return true; }
      if (showEqualizer) { setShowEqualizer(false); return true; }
      if (showFullPlayer) { setShowFullPlayer(false); return true; }
      if (selectedPlaylist) { setSelectedPlaylist(null); return true; }
      if (activeTab !== 'home') { setActiveTab('home'); return true; }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [lyricsText, showCreatePlaylist, songToAdd, showSpotifyModal, showEqualizer, showFullPlayer, selectedPlaylist, activeTab]);

  useEffect(() => {
    if (!sleepMinutes) return;
    const timer = setTimeout(() => {
      try { player.pause(); } catch (e) {}
      setSleepMinutes(null);
      Alert.alert('Sleep Timer', 'Timer shesh howay playback pause kora hoyeche.');
    }, sleepMinutes * 60 * 1000);
    return () => clearTimeout(timer);
  }, [sleepMinutes]);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).catch(() => {});
    (async () => {
      try {
        const l = await AsyncStorage.getItem('@musicon_likes');
        const d = await AsyncStorage.getItem('@musicon_downloads');
        const p = await AsyncStorage.getItem('@musicon_playlists');
        const h = await AsyncStorage.getItem('@musicon_history');
        if (l) setLikedSongs(JSON.parse(l));
        if (d) setDownloads(JSON.parse(d));
        if (p) setCustomPlaylists(JSON.parse(p));
        if (h) setHistorySongs(JSON.parse(h));
      } catch (e) {}
    })();
    loadCategoryFeed('All');
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) { setSuggestions([]); return; }
    const t = setTimeout(async () => {
      const sugg = await getSearchSuggestions(searchQuery);
      setSuggestions(sugg);
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const loadCategoryFeed = async (cat: string) => {
    setHomeCategory(cat);
    setLoading(true);
    const albumQueries: Record<string, { title: string; query: string }[]> = {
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

    const songConfigs: Record<string, { title: string; query: string; limit: number }[]> = {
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

    const [loadedAlbums, loadedSongs] = await Promise.all([
      Promise.all((albumQueries[cat] || albumQueries.All).map(async (a) => ({ title: a.title, albums: await searchAlbumsAPI(a.query, 10) }))),
      Promise.all((songConfigs[cat] || songConfigs.All).map(async (s) => ({ title: s.title, songs: await searchTracksAPI(s.query, s.limit) }))),
    ]);

    setHomeAlbums(loadedAlbums.filter((a) => a.albums.length > 0));
    const validSongs = loadedSongs.filter((s) => s.songs.length > 0);
    setHomeSections(validSongs);
    if (validSongs.length > 0) setQueue(validSongs[0].songs);
    setLoading(false);
  };

  const openAlbum = async (album: AlbumItem) => {
    setLoading(true);
    const songs = await fetchAlbumSongs(album.id, album.title);
    setLoading(false);
    setSelectedPlaylist({ id: album.id, name: album.title, cover: album.image, songs });
  };

  const handleSearch = async (q: string, f = searchFilter) => {
    setSearchQuery(q);
    setSuggestions([]);
    if (!q.trim()) return;
    setLoading(true);
    setSearchResults(await searchTracksAPI(q, 30, f));
    setLoading(false);
  };

  const playSong = async (song: Song, listContext?: Song[]) => {
    try {
      if (listContext && listContext.length > 0) setQueue(listContext);
      const offline = downloads.find((d) => d.id === song.id);
      const src = offline?.localUri ? offline.localUri : song.url;
      if (!src) return Alert.alert('Error', 'Audio stream paoa jayni.');
      setCurrentSong(song);
      player.replace(src);
      player.play();

      const updatedHist = [song, ...historySongs.filter((h) => h.id !== song.id)].slice(0, 40);
      setHistorySongs(updatedHist);
      AsyncStorage.setItem('@musicon_history', JSON.stringify(updatedHist)).catch(() => {});
    } catch (e) {
      Alert.alert('Playback Error', 'Gan-ti play kora jacche na.');
    }
  };

  const startSimilarRadio = async (song: Song) => {
    const similar = await searchTracksAPI(`${song.artist.split(',')[0]} similar hits`, 20);
    if (similar.length > 0) {
      setQueue([song, ...similar.filter((s) => s.id !== song.id)]);
      Alert.alert('Radio Started', `${song.artist.split(',')[0]}-er moto gan queue-te add hoyeche!`);
    }
  };

  const openLyrics = async (song: Song) => {
    setLyricsText('Lyrics load hocche...');
    setLyricsText(await fetchSongLyrics(song.title, song.artist));
  };

  const seekToPosition = (seconds: number) => {
    if (!currentSong) return;
    try { player.seekTo(Math.max(0, Math.min(seconds, status.duration || currentSong.duration || 210))); } catch (e) {}
  };

  const skipBy = (delta: number) => seekToPosition((status.currentTime || 0) + delta);

  const togglePlayPause = () => {
    if (!currentSong) return;
    try { status.playing ? player.pause() : player.play(); } catch (e) {}
  };

  const playNext = () => {
    if (!currentSong || queue.length === 0) return;
    const idx = queue.findIndex((s) => s.id === currentSong.id);
    playSong(queue[isShuffle ? Math.floor(Math.random() * queue.length) : (idx + 1) % queue.length]);
  };

  const playPrevious = () => {
    if (!currentSong || queue.length === 0) return;
    if ((status.currentTime || 0) > 4) return seekToPosition(0);
    const idx = queue.findIndex((s) => s.id === currentSong.id);
    playSong(queue[(idx - 1 + queue.length) % queue.length]);
  };

  const toggleLike = async (song: Song) => {
    const exists = likedSongs.some((s) => s.id === song.id);
    const updated = exists ? likedSongs.filter((s) => s.id !== song.id) : [song, ...likedSongs];
    setLikedSongs(updated);
    await AsyncStorage.setItem('@musicon_likes', JSON.stringify(updated));
  };

  const createNewPlaylist = async () => {
    if (!newPlaylistName.trim()) return Alert.alert('Error', 'Playlist-er ekta nam din');
    const newPl: CustomPlaylist = {
      id: `pl_${Date.now()}`,
      name: newPlaylistName.trim(),
      cover: songToAdd?.image || 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=300',
      songs: songToAdd ? [songToAdd] : [],
    };
    const updated = [newPl, ...customPlaylists];
    setCustomPlaylists(updated);
    await AsyncStorage.setItem('@musicon_playlists', JSON.stringify(updated));
    setNewPlaylistName('');
    setShowCreatePlaylist(false);
    if (songToAdd) {
      Alert.alert('Added!', `"${songToAdd.title}" "${newPl.name}"-e add hoyeche!`);
      setSongToAdd(null);
    }
  };

  const addSongToPlaylist = async (playlistId: string) => {
    if (!songToAdd) return;
    const updated = customPlaylists.map((pl) => (pl.id !== playlistId || pl.songs.some((s) => s.id === songToAdd.id) ? pl : { ...pl, songs: [songToAdd, ...pl.songs] }));
    setCustomPlaylists(updated);
    await AsyncStorage.setItem('@musicon_playlists', JSON.stringify(updated));
    Alert.alert('Added!', `"${songToAdd.title}" playlist-e add hoyeche!`);
    setSongToAdd(null);
  };

  const downloadSong = async (song: Song) => {
    if (downloads.some((d) => d.id === song.id)) return Alert.alert('Saved', 'Gan-ti age thekei offline downloads-e ache.');
    try {
      setDownloadingIds((prev) => [...prev, song.id]);
      const res = await FileSystem.downloadAsync(song.url, `${FileSystem.documentDirectory}${song.id}.mp3`);
      const updated = [{ ...song, localUri: res.uri }, ...downloads];
      setDownloads(updated);
      await AsyncStorage.setItem('@musicon_downloads', JSON.stringify(updated));
      Alert.alert('Downloaded', `"${song.title}" offline save hoyeche!`);
    } catch (e) {
      Alert.alert('Failed', 'Download kora jayni.');
    } finally {
      setDownloadingIds((prev) => prev.filter((id) => id !== song.id));
    }
  };

  const deleteDownload = async (song: Song) => {
    if (song.localUri) await FileSystem.deleteAsync(song.localUri, { idempotent: true }).catch(() => {});
    const updated = downloads.filter((d) => d.id !== song.id);
    setDownloads(updated);
    await AsyncStorage.setItem('@musicon_downloads', JSON.stringify(updated));
  };

  const importSpotifyPlaylist = async () => {
    setImportingSpotify(true);
    try {
      const newPl = await fetchSpotifyPlaylistTracks(spotifyUrl, setImportProgress);
      const updated = [newPl, ...customPlaylists];
      setCustomPlaylists(updated);
      await AsyncStorage.setItem('@musicon_playlists', JSON.stringify(updated));
      setShowSpotifyModal(false);
      setSpotifyUrl('');
      Alert.alert('Success!', `${newPl.songs.length} ti gan import hoyeche!`);
    } catch (err: any) {
      Alert.alert('Import Error', err.message || 'Playlist import kora jayni.');
    } finally {
      setImportingSpotify(false);
      setImportProgress('');
    }
  };

  const formatTime = (sec: number) => {
    if (!sec || isNaN(sec)) return '0:00';
    return `${Math.floor(sec / 60)}:${Math.floor(sec % 60) < 10 ? '0' : ''}${Math.floor(sec % 60)}`;
  };

  const renderSongRow = (item: Song, listContext: Song[], isOfflineTab = false) => {
    const isLiked = likedSongs.some((s) => s.id === item.id);
    const isDownloaded = downloads.some((d) => d.id === item.id);
    const isDownloading = downloadingIds.includes(item.id);
    const isCurrent = currentSong?.id === item.id;
    return (
      <TouchableOpacity key={item.id} style={[styles.songRow, isCurrent && styles.activeSongRow]} onPress={() => playSong(item, listContext)}>
        <Image source={{ uri: item.image }} style={styles.rowArt} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={[styles.rowTitle, isCurrent && { color: '#C084FC' }]} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.rowArtist} numberOfLines={1}>{item.artist}{item.album ? ` • ${item.album}` : ''}</Text>
        </View>
        <TouchableOpacity onPress={() => setSongToAdd(item)} style={styles.iconAction}><Ionicons name="add-circle-outline" size={21} color="#C084FC" /></TouchableOpacity>
        <TouchableOpacity onPress={() => toggleLike(item)} style={styles.iconAction}><Ionicons name={isLiked ? 'heart' : 'heart-outline'} size={21} color={isLiked ? '#EC4899' : '#9CA3AF'} /></TouchableOpacity>
        {isOfflineTab ? (
          <TouchableOpacity onPress={() => deleteDownload(item)} style={styles.iconAction}><Ionicons name="trash-outline" size={21} color="#EF4444" /></TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={() => downloadSong(item)} disabled={isDownloading || isDownloaded} style={styles.iconAction}>
            {isDownloading ? <ActivityIndicator size="small" color="#A855F7" /> : <Ionicons name={isDownloaded ? 'checkmark-circle' : 'download-outline'} size={21} color={isDownloaded ? '#22C55E' : '#9CA3AF'} />}
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0B0714" />
      {activeTab === 'home' && <HomeTab setActiveTab={setActiveTab} setShowSpotifyModal={setShowSpotifyModal} homeCategory={homeCategory} loadCategoryFeed={loadCategoryFeed} homeAlbums={homeAlbums} openAlbum={openAlbum} homeSections={homeSections} playSong={playSong} loading={loading} renderSongRow={renderSongRow} />}
      {activeTab === 'search' && <SearchTab searchQuery={searchQuery} setSearchQuery={setSearchQuery} suggestions={suggestions} playSong={playSong} searchFilter={searchFilter} setSearchFilter={setSearchFilter} handleSearch={handleSearch} loading={loading} searchResults={searchResults} renderSongRow={renderSongRow} />}
      {activeTab === 'library' && <LibraryTab setShowSpotifyModal={setShowSpotifyModal} setShowCreatePlaylist={setShowCreatePlaylist} setSelectedPlaylist={setSelectedPlaylist} likedSongs={likedSongs} historySongs={historySongs} customPlaylists={customPlaylists} />}
      {activeTab === 'downloads' && <DownloadsTab downloads={downloads} renderSongRow={renderSongRow} />}
      {activeTab === 'profile' && <ProfileTab setShowEqualizer={setShowEqualizer} eqPreset={eqPreset} setShowSpotifyModal={setShowSpotifyModal} sleepMinutes={sleepMinutes} setSleepMinutes={setSleepMinutes} />}

      {currentSong && (
        <TouchableOpacity style={styles.miniPlayer} activeOpacity={0.9} onPress={() => setShowFullPlayer(true)}>
          <Image source={{ uri: currentSong.image }} style={styles.miniArt} />
          <View style={{ flex: 1, marginHorizontal: 10 }}><Text style={styles.miniTitle} numberOfLines={1}>{currentSong.title}</Text><Text style={styles.miniArtist} numberOfLines={1}>{currentSong.artist}</Text></View>
          <TouchableOpacity onPress={() => setSongToAdd(currentSong)} style={{ padding: 6 }}><Ionicons name="add-circle-outline" size={22} color="#C084FC" /></TouchableOpacity>
          <TouchableOpacity onPress={togglePlayPause} style={styles.miniPlayBtn}><Ionicons name={status.playing ? 'pause' : 'play'} size={22} color="#FFF" /></TouchableOpacity>
        </TouchableOpacity>
      )}

      <View style={styles.bottomNav}>
        {[{ key: 'home', label: 'Home', icon: 'home' }, { key: 'search', label: 'Search', icon: 'search' }, { key: 'library', label: 'Your Library', icon: 'library' }, { key: 'downloads', label: 'Downloads', icon: 'arrow-down-circle' }, { key: 'profile', label: 
