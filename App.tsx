import React, { useState, useEffect } from 'react';
import { Text, View, TouchableOpacity, Image, ActivityIndicator, SafeAreaView, Alert, StatusBar, BackHandler } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './styles';
import { AppModals } from './Modals';
import { Song, CustomPlaylist, searchTracksAPI, fetchSpotifyPlaylistTracks } from './api';
import { HomeTab, SearchTab, LibraryTab, DownloadsTab, ProfileTab } from './Screens';

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'search' | 'library' | 'downloads' | 'profile'>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<'all' | 'song' | 'artist' | 'album' | 'lyricist'>('all');
  const [homeCategory, setHomeCategory] = useState('All');
  const [homeSections, setHomeSections] = useState<{ title: string; songs: Song[] }[]>([]);
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [likedSongs, setLikedSongs] = useState<Song[]>([]);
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

  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    const onBackPress = () => {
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
  }, [showCreatePlaylist, songToAdd, showSpotifyModal, showEqualizer, showFullPlayer, selectedPlaylist, activeTab]);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).catch(() => {});
    (async () => {
      try {
        const l = await AsyncStorage.getItem('@musicon_likes');
        const d = await AsyncStorage.getItem('@musicon_downloads');
        const p = await AsyncStorage.getItem('@musicon_playlists');
        if (l) setLikedSongs(JSON.parse(l));
        if (d) setDownloads(JSON.parse(d));
        if (p) setCustomPlaylists(JSON.parse(p));
      } catch (e) {}
    })();
    loadCategoryFeed('All');
  }, []);

  const loadCategoryFeed = async (cat: string) => {
    setHomeCategory(cat);
    setLoading(true);
    const configs: Record<string, { title: string; query: string; limit: number }[]> = {
      All: [
        { title: 'Top 50 Global & India Hits', query: 'Top 50 India Hits 2026', limit: 25 },
        { title: 'Latest Hindi & Bollywood Trending', query: 'Latest Bollywood Hindi Hits', limit: 15 },
        { title: 'Golden Era Old Classics (All Languages)', query: 'Kishore Kumar Lata Hemanta Old Classics', limit: 20 },
        { title: 'Latest Bengali Hits', query: 'Latest Bengali Songs Arijit Anupam', limit: 15 },
        { title: 'Trending Phonk & Bass', query: 'Brazilian Phonk Drift Bass', limit: 15 },
        { title: 'Punjabi & Pakistani Chartbusters', query: 'Latest Punjabi Pakistani Coke Studio Hits', limit: 15 },
        { title: 'South Indian Hits (Tamil & Telugu)', query: 'Latest Tamil Telugu Anirudh Hits', limit: 15 },
        { title: 'Bihari & Bhojpuri Trending', query: 'Latest Bhojpuri Bihari Hit Songs', limit: 15 },
        { title: 'English Pop & All-Time Classics', query: 'Top English Pop Classics Hits', limit: 15 },
      ],
      'Old Classics': [
        { title: 'Hindi Golden Era (Kishore, Lata, Rafi, Mukesh)', query: 'Kishore Kumar Lata Mangeshkar Mohammed Rafi Old Hits', limit: 25 },
        { title: 'Bengali Swarnajug (Hemanta, Manna Dey, Sandhya)', query: 'Hemanta Mukherjee Manna Dey Bengali Old Classics', limit: 25 },
        { title: 'English 70s, 80s & 90s Evergreen Classics', query: '80s 90s English Classic Hits', limit: 20 },
        { title: 'Punjabi, Ghazal & South Retro Classics', query: 'Jagjit Singh Ghazal Old South Classics', limit: 20 },
      ],
      Hindi: [
        { title: 'Top 50 Latest Hindi Songs', query: 'Top 50 Hindi Bollywood Songs', limit: 25 },
        { title: 'Hindi Old Classics (60s - 90s)', query: 'Bollywood 90s 80s 70s Evergreen Songs', limit: 25 },
      ],
      Bengali: [
        { title: 'Top 50 Latest Bengali Hits', query: 'Top Bengali Movie Songs Modern', limit: 25 },
        { title: 'Bengali Old Classics (Swarnajug)', query: 'Bengali Old Movie Songs Kishore Hemanta', limit: 25 },
      ],
      English: [
        { title: 'Top 50 English Global', query: 'Top 50 Global English Hits', limit: 25 },
        { title: 'English All-Time Retro Classics', query: 'English All Time Greatest Classic Songs', limit: 25 },
      ],
      Punjabi: [
        { title: 'Latest Punjabi & Pakistani Hits', query: 'Latest Punjabi Diljit AP Dhillon Atif', limit: 25 },
        { title: 'Old Punjabi & Sufi Classics', query: 'Nusrat Fateh Ali Khan Old Punjabi Hits', limit: 20 },
      ],
      South: [
        { title: 'Latest South (Tamil/Telugu/Malayalam)', query: 'Latest South Indian Hit Songs', limit: 25 },
        { title: 'Old South Classics (Ilaiyaraaja & SPB)', query: 'Ilaiyaraaja SP Balasubrahmanyam Old Hits', limit: 20 },
      ],
      Bihari: [
        { title: 'Top 50 Bihari & Bhojpuri Hits', query: 'Top Bhojpuri Bihari Trending Songs', limit: 25 },
        { title: 'Bhojpuri & Maithili Folk Classics', query: 'Old Bhojpuri Maithili Folk Songs', limit: 20 },
      ],
      Phonk: [
        { title: 'Trending Phonk & Gym Bass', query: 'Phonk Aggressive Drift Gym Mix', limit: 30 },
      ],
    };

    const list = configs[cat] || configs.All;
    const loaded = await Promise.all(
      list.map(async (item) => ({
        title: item.title,
        songs: await searchTracksAPI(item.query, item.limit),
      }))
    );
    const valid = loaded.filter((sec) => sec.songs.length > 0);
    setHomeSections(valid);
    if (valid.length > 0) setQueue(valid[0].songs);
    setLoading(false);
  };

  const handleSearch = async (q: string, f = searchFilter) => {
    setSearchQuery(q);
    if (!q.trim()) return;
    setLoading(true);
    setSearchResults(await searchTracksAPI(q, 30, f));
    setLoading(false);
  };

  const playSong = (song: Song, listContext?: Song[]) => {
    try {
      if (listContext && listContext.length > 0) setQueue(listContext);
      const offline = downloads.find((d) => d.id === song.id);
      const src = offline?.localUri ? offline.localUri : song.url;
      if (!src) return Alert.alert('Error', 'Audio stream paoa jayni.');
      setCurrentSong(song);
      player.replace(src);
      player.play();
    } catch (e) {
      Alert.alert('Playback Error', 'Gan-ti play kora jacche na.');
    }
  };

  const seekToPosition = (seconds: number) => {
    if (!currentSong) return;
    try {
      const total = status.duration || currentSong.duration || 210;
      player.seekTo(Math.max(0, Math.min(seconds, total)));
    } catch (e) {}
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
    const updated = customPlaylists.map((pl) => {
      if (pl.id !== playlistId || pl.songs.some((s) => s.id === songToAdd.id)) return pl;
      return { ...pl, songs: [songToAdd, ...pl.songs] };
    });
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
      {activeTab === 'home' && <HomeTab setActiveTab={setActiveTab} setShowSpotifyModal={setShowSpotifyModal} homeCategory={homeCategory} loadCategoryFeed={loadCategoryFeed} homeSections={homeSections} playSong={playSong} loading={loading} renderSongRow={renderSongRow} />}
      {activeTab === 'search' && <SearchTab searchQuery={searchQuery} setSearchQuery={setSearchQuery} searchFilter={searchFilter} setSearchFilter={setSearchFilter} handleSearch={handleSearch} loading={loading} searchResults={searchResults} renderSongRow={renderSongRow} />}
      {activeTab === 'library' && <LibraryTab setShowSpotifyModal={setShowSpotifyModal} setShowCreatePlaylist={setShowCreatePlaylist} setSelectedPlaylist={setSelectedPlaylist} likedSongs={likedSongs} customPlaylists={customPlaylists} />}
      {activeTab === 'downloads' && <DownloadsTab downloads={downloads} renderSongRow={renderSongRow} />}
      {activeTab === 'profile' && <ProfileTab setShowEqualizer={setShowEqualizer} eqPreset={eqPreset} setShowSpotifyModal={setShowSpotifyModal} />}

      {currentSong && (
        <TouchableOpacity style={styles.miniPlayer} activeOpacity={0.9} onPress={() => setShowFullPlayer(true)}>
          <Image source={{ uri: currentSong.image }} style={styles.miniArt} />
          <View style={{ flex: 1, marginHorizontal: 10 }}><Text style={styles.miniTitle} numberOfLines={1}>{currentSong.title}</Text><Text style={styles.miniArtist} numberOfLines={1}>{currentSong.artist}</Text></View>
          <TouchableOpacity onPress={() => setSongToAdd(currentSong)} style={{ padding: 6 }}><Ionicons name="add-circle-outline" size={22} color="#C084FC" /></TouchableOpacity>
          <TouchableOpacity onPress={togglePlayPause} style={styles.miniPlayBtn}><Ionicons name={status.playing ? 'pause' : 'play'} size={22} color="#FFF" /></TouchableOpacity>
        </TouchableOpacity>
      )}

      <View style={styles.bottomNav}>
        {[{ key: 'home', label: 'Home', icon: 'home' }, { key: 'search', label: 'Search', icon: 'search' }, { key: 'library', label: 'Your Library', icon: 'library' }, { key: 'downloads', label: 'Downloads', icon: 'arrow-down-circle' }, { key: 'profile', label: 'Profile', icon: 'person' }].map((tab: any) => (
          <TouchableOpacity key={tab.key} style={styles.navItem} onPress={() => setActiveTab(tab.key)}>
            <Ionicons name={activeTab === tab.key ? tab.icon : `${tab.icon}-outline`} size={22} color={activeTab === tab.key ? '#C084FC' : '#9CA3AF'} />
            <Text style={[styles.navText, activeTab === tab.key && { color: '#C084FC', fontWeight: '700' }]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <AppModals showFullPlayer={showFullPlayer} setShowFullPlayer={setShowFullPlayer} currentSong={currentSong} status={status} likedSongs={likedSongs} toggleLike={toggleLike} isShuffle={isShuffle} setIsShuffle={setIsShuffle} isRepeat={isRepeat} setIsRepeat={setIsRepeat} playPrevious={playPrevious} togglePlayPause={togglePlayPause} playNext={playNext} seekToPosition={seekToPosition} skipBy={skipBy} selectedPlaylist={selectedPlaylist} setSelectedPlaylist={setSelectedPlaylist} playSong={playSong} renderSongRow={renderSongRow} showSpotifyModal={showSpotifyModal} setShowSpotifyModal={setShowSpotifyModal} spotifyUrl={spotifyUrl} setSpotifyUrl={setSpotifyUrl} importingSpotify={importingSpotify} importProgress={importProgress} importSpotifyPlaylist={importSpotifyPlaylist} showEqualizer={showEqualizer} setShowEqualizer={setShowEqualizer} eqEnabled={eqEnabled} setEqEnabled={setEqEnabled} eqPreset={eqPreset} setEqPreset={setEqPreset} eqBands={eqBands} setEqBands={setEqBands} formatTime={formatTime} customPlaylists={customPlaylists} songToAdd={songToAdd} setSongToAdd={setSongToAdd} addSongToPlaylist={addSongToPlaylist} showCreatePlaylist={showCreatePlaylist} setShowCreatePlaylist={setShowCreatePlaylist} newPlaylistName={newPlaylistName} setNewPlaylistName={setNewPlaylistName} createNewPlaylist={createNewPlaylist} />
    </SafeAreaView>
  );
}
