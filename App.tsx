import React, { useState, useEffect, useRef } from 'react';
import { Text, View, TouchableOpacity, Image, ActivityIndicator, SafeAreaView, Alert, StatusBar, BackHandler } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './styles';
import { AppModals } from './Modals';
import { Song, AlbumItem, CustomPlaylist, searchTracksAPI, fetchAlbumSongs, getSearchSuggestions, fetchSongLyrics, fetchSpotifyPlaylistTracks } from './api';
import { fetchCategoryData } from './feeds';
import { HomeTab, SearchTab, LibraryTab, DownloadsTab, ProfileTab } from './Screens';

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'search' | 'library' | 'downloads' | 'profile'>('home');
  const [navStack, setNavStack] = useState<{ tab: any; cat: string }[]>([]);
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
  const [syncedUrls, setSyncedUrls] = useState<string[]>([]);
  const [isAutoSyncing, setIsAutoSyncing] = useState(false);
  const [downloads, setDownloads] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [downloadingIds, setDownloadingIds] = useState<string[]>([]);

  const [queue, setQueue] = useState<Song[]>([]);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [showFullPlayer, setShowFullPlayer] = useState(false);
  const [showQueueModal, setShowQueueModal] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [audioQuality, setAudioQuality] = useState<'320kbps' | '160kbps' | '96kbps'>('320kbps');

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
  const autoNextLock = useRef(false);

  const navigateTo = (tab: 'home' | 'search' | 'library' | 'downloads' | 'profile', cat = homeCategory) => {
    if (tab !== activeTab || cat !== homeCategory) {
      setNavStack((prev) => [...prev.slice(-15), { tab: activeTab, cat: homeCategory }]);
    }
    setActiveTab(tab);
  };

  // True Auto-Next when current song finishes
  useEffect(() => {
    if (status.didJustFinish && !autoNextLock.current) {
      autoNextLock.current = true;
      if (isRepeat && currentSong) {
        try { player.seekTo(0); player.play(); } catch (e) {}
      } else {
        playNext();
      }
      setTimeout(() => { autoNextLock.current = false; }, 1200);
    }
  }, [status.didJustFinish]);

  // Full Previous-Page Stack & Back Gesture Handler
  useEffect(() => {
    const onBackPress = () => {
      if (lyricsText) { setLyricsText(null); return true; }
      if (showQueueModal) { setShowQueueModal(false); return true; }
      if (showCreatePlaylist) { setShowCreatePlaylist(false); return true; }
      if (songToAdd) { setSongToAdd(null); return true; }
      if (showSpotifyModal) { setShowSpotifyModal(false); return true; }
      if (showEqualizer) { setShowEqualizer(false); return true; }
      if (showFullPlayer) { setShowFullPlayer(false); return true; }
      if (selectedPlaylist) { setSelectedPlaylist(null); return true; }
      if (activeTab === 'search' && searchResults.length > 0) { setSearchResults([]); setSearchQuery(''); return true; }
      if (navStack.length > 0) {
        const last = navStack[navStack.length - 1];
        setNavStack((prev) => prev.slice(0, -1));
        setActiveTab(last.tab);
        if (last.cat !== homeCategory) loadCategoryFeed(last.cat, false);
        return true;
      }
      if (activeTab !== 'home') { setActiveTab('home'); return true; }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [lyricsText, showQueueModal, showCreatePlaylist, songToAdd, showSpotifyModal, showEqualizer, showFullPlayer, selectedPlaylist, activeTab, searchResults, navStack, homeCategory]);

  useEffect(() => {
    if (!sleepMinutes) return;
    const timer = setTimeout(() => {
      try { player.pause(); } catch (e) {}
      setSleepMinutes(null);
      Alert.alert('Sleep Timer', 'Timer shesh howay playback pause kora hoyeche.');
    }, sleepMinutes * 60 * 1000);
    return () => clearTimeout(timer);
  }, [sleepMinutes]);

  const runAutoSync = async (urlsToSync: string[], existingPlaylists: CustomPlaylist[]) => {
    if (urlsToSync.length === 0) return;
    setIsAutoSyncing(true);
    try {
      let updatedList = [...existingPlaylists];
      for (const url of urlsToSync) {
        const freshPl = await fetchSpotifyPlaylistTracks(url, () => {});
        const matchIdx = updatedList.findIndex((p) => p.name === freshPl.name);
        if (matchIdx >= 0) {
          const merged = [...updatedList[matchIdx].songs];
          freshPl.songs.forEach((s) => { if (!merged.some((m) => m.id === s.id)) merged.push(s); });
          updatedList[matchIdx] = { ...updatedList[matchIdx], songs: merged, cover: freshPl.cover };
        } else {
          updatedList = [freshPl, ...updatedList];
        }
      }
      setCustomPlaylists(updatedList);
      await AsyncStorage.setItem('@musicon_playlists', JSON.stringify(updatedList));
    } catch (e) {}
    setIsAutoSyncing(false);
  };

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).catch(() => {});
    (async () => {
      try {
        const l = await AsyncStorage.getItem('@musicon_likes');
        const d = await AsyncStorage.getItem('@musicon_downloads');
        const p = await AsyncStorage.getItem('@musicon_playlists');
        const h = await AsyncStorage.getItem('@musicon_history');
        const u = await AsyncStorage.getItem('@musicon_sync_urls');
        const parsedP = p ? JSON.parse(p) : [];
        const parsedU = u ? JSON.parse(u) : [];
        if (l) setLikedSongs(JSON.parse(l));
        if (d) setDownloads(JSON.parse(d));
        if (p) setCustomPlaylists(parsedP);
        if (h) setHistorySongs(JSON.parse(h));
        if (u) setSyncedUrls(parsedU);
        if (parsedU.length > 0) runAutoSync(parsedU, parsedP);
      } catch (e) {}
    })();
    loadCategoryFeed('All', false);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) { setSuggestions([]); return; }
    const t = setTimeout(async () => { setSuggestions(await getSearchSuggestions(searchQuery)); }, 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const loadCategoryFeed = async (cat: string, pushHistory = true) => {
    if (pushHistory && cat !== homeCategory) setNavStack((prev) => [...prev.slice(-15), { tab: 'home', cat: homeCategory }]);
    setHomeCategory(cat);
    setLoading(true);
    const data = await fetchCategoryData(cat, (_al, partialSecs) => {
      setHomeSections(partialSecs);
      if (partialSecs.length > 0) setQueue((q) => (q.length === 0 ? partialSecs[0].songs : q));
      setLoading(false);
    });
    setHomeAlbums(data.albums);
    setHomeSections(data.sections);
    if (data.sections.length > 0) setQueue((q) => (q.length === 0 ? data.sections[0].songs : q));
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
    const res = await searchTracksAPI(q, 30, f, audioQuality);
    setSearchResults(res);
    if (res.length > 0) setQueue(res);
    setLoading(false);
  };

  const playSong = async (song: Song, listContext?: Song[]) => {
    try {
      if (listContext && listContext.length > 0) setQueue(listContext);
      else if (!queue.some((s) => s.id === song.id)) setQueue((prev) => [song, ...prev]);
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

  const removeFromQueue = (id: string) => setQueue((prev) => prev.filter((s) => s.id !== id));

  const startSimilarRadio = async (song: Song) => {
    const similar = await searchTracksAPI(`${song.artist.split(',')[0]} hits`, 20, 'all', audioQuality);
    if (similar.length > 0) {
      setQueue([song, ...similar.filter((s) => s.id !== song.id)]);
      Alert.alert('Radio Started', `${song.artist.split(',')[0]}-er 20-ti gan Up Next queue-te add hoyeche!`);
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
  const togglePlayPause = () => { if (currentSong) try { status.playing ? player.pause() : player.play(); } catch (e) {} };
  const playNext = () => {
    if (!currentSong || queue.length === 0) return;
    const idx = queue.findIndex((s) => s.id === currentSong.id);
    const nextIdx = isShuffle ? Math.floor(Math.random() * queue.length) : (idx + 1) % queue.length;
    playSong(queue[nextIdx], queue);
  };
  const playPrevious = () => {
    if (!currentSong || queue.length === 0) return;
    if ((status.currentTime || 0) > 4) return seekToPosition(0);
    const idx = queue.findIndex((s) => s.id === currentSong.id);
    playSong(queue[(idx - 1 + queue.length) % queue.length], queue);
  };

  const toggleLike = async (song: Song) => {
    const updated = likedSongs.some((s) => s.id === song.id) ? likedSongs.filter((s) => s.id !== song.id) : [song, ...likedSongs];
    setLikedSongs(updated);
    await AsyncStorage.setItem('@musicon_likes', JSON.stringify(updated));
  };

  const createNewPlaylist = async () => {
    if (!newPlaylistName.trim()) return Alert.alert('Error', 'Playlist-er ekta nam din');
    const newPl: CustomPlaylist = { id: `pl_${Date.now()}`, name: newPlaylistName.trim(), cover: songToAdd?.image || 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=300', songs: songToAdd ? [songToAdd] : [] };
    const updated = [newPl, ...customPlaylists];
    setCustomPlaylists(updated);
    await AsyncStorage.setItem('@musicon_playlists', JSON.stringify(updated));
    setNewPlaylistName('');
    setShowCreatePlaylist(false);
    if (songToAdd) { Alert.alert('Added!', `"${songToAdd.title}" "${newPl.name}"-e add hoyeche!`); setSongToAdd(null); }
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
    } catch (e) { Alert.alert('Failed', 'Download kora jayni.'); }
    finally { setDownloadingIds((prev) => prev.filter((id) => id !== song.id)); }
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
      const cleanUrl = spotifyUrl.trim();
      const newPl = await fetchSpotifyPlaylistTracks(cleanUrl, setImportProgress);
      const updated = [newPl, ...customPlaylists.filter((p) => p.name !== newPl.name)];
      setCustomPlaylists(updated);
      await AsyncStorage.setItem('@musicon_playlists', JSON.stringify(updated));
      if (!syncedUrls.includes(cleanUrl)) {
        const nextUrls = [cleanUrl, ...syncedUrls];
        setSyncedUrls(nextUrls);
        await AsyncStorage.setItem('@musicon_sync_urls', JSON.stringify(nextUrls));
      }
      setShowSpotifyModal(false);
      setSpotifyUrl('');
      Alert.alert('Auto-Sync Enabled!', `${newPl.songs.length} ti gan sync hoyeche!`);
    } catch (err: any) { Alert.alert('Import Error', err.message || 'Playlist import kora jayni.'); }
    finally { setImportingSpotify(false); setImportProgress(''); }
  };

  const formatTime = (sec: number) => (!sec || isNaN(sec) ? '0:00' : `${Math.floor(sec / 60)}:${Math.floor(sec % 60) < 10 ? '0' : ''}${Math.floor(sec % 60)}`);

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

  const modalProps = {
    showFullPlayer, setShowFullPlayer, showQueueModal, setShowQueueModal, queue, removeFromQueue,
    currentSong, status, likedSongs, toggleLike, isShuffle, setIsShuffle,
    isRepeat, setIsRepeat, playPrevious, togglePlayPause, playNext,
    seekToPosition, skipBy, openLyrics, lyricsText, setLyricsText, startSimilarRadio,
    selectedPlaylist, setSelectedPlaylist, playSong, renderSongRow,
    showSpotifyModal, setShowSpotifyModal, spotifyUrl, setSpotifyUrl,
    importingSpotify, importProgress, importSpotifyPlaylist,
    showEqualizer, setShowEqualizer, eqEnabled, setEqEnabled,
    eqPreset, setEqPreset, eqBands, setEqBands, formatTime,
    customPlaylists, songToAdd, setSongToAdd, addSongToPlaylist,
    showCreatePlaylist, setShowCreatePlaylist, newPlaylistName, setNewPlaylistName, createNewPlaylist,
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0B0714" />
      {activeTab === 'home' && <HomeTab setActiveTab={navigateTo} setShowSpotifyModal={setShowSpotifyModal} homeCategory={homeCategory} loadCategoryFeed={loadCategoryFeed} homeAlbums={homeAlbums} openAlbum={openAlbum} homeSections={homeSections} playSong={playSong} loading={loading} renderSongRow={renderSongRow} handleSearch={(q: string) => { navigateTo('search'); handleSearch(q, 'all'); }} />}
      {activeTab === 'search' && <SearchTab searchQuery={searchQuery} setSearchQuery={setSearchQuery} suggestions={suggestions} playSong={playSong} searchFilter={searchFilter} setSearchFilter={setSearchFilter} handleSearch={handleSearch} loading={loading} searchResults={searchResults} renderSongRow={renderSongRow} />}
      {activeTab === 'library' && <LibraryTab setShowSpotifyModal={setShowSpotifyModal} setShowCreatePlaylist={setShowCreatePlaylist} setSelectedPlaylist={setSelectedPlaylist} likedSongs={likedSongs} historySongs={historySongs} customPlaylists={customPlaylists} isAutoSyncing={isAutoSyncing} onSyncNow={() => runAutoSync(syncedUrls, customPlaylists)} syncedCount={syncedUrls.length} />}
      {activeTab === 'downloads' && <DownloadsTab downloads={downloads} renderSongRow={renderSongRow} />}
      {activeTab === 'profile' && <ProfileTab setShowEqualizer={setShowEqualizer} eqPreset={eqPreset} setShowSpotifyModal={setShowSpotifyModal} sleepMinutes={sleepMinutes} setSleepMinutes={setSleepMinutes} audioQuality={audioQuality} setAudioQuality={setAudioQuality} />}

      {currentSong && (
        <TouchableOpacity style={styles.miniPlayer} activeOpacity={0.9
