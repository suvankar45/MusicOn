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
import { HomeTab, SearchTab, LibraryTab, DownloadsTab, ProfileTab, PlayerBars } from './Screens';

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'search' | 'library' | 'downloads' | 'profile'>('home');
  const [navStack, setNavStack] = useState<{ tab: any; cat: string }[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<'all' | 'song' | 'artist' | 'album' | 'lyricist'>('all');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [homeCategory, setHomeCategory] = useState('All');
  const [homeAlbums, setHomeAlbums] = useState<any[]>([]);
  const [homeSections, setHomeSections] = useState<any[]>([]);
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

  const navigateTo = (tab: any, cat = homeCategory) => {
    if (tab !== activeTab || cat !== homeCategory) setNavStack((p) => [...p.slice(-15), { tab: activeTab, cat: homeCategory }]);
    setActiveTab(tab);
  };

  useEffect(() => {
    if (status.didJustFinish && !autoNextLock.current) {
      autoNextLock.current = true;
      if (isRepeat && currentSong) { try { player.seekTo(0); player.play(); } catch (e) {} }
      else playNext();
      setTimeout(() => { autoNextLock.current = false; }, 1200);
    }
  }, [status.didJustFinish]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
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
        setNavStack((p) => p.slice(0, -1));
        setActiveTab(last.tab);
        if (last.cat !== homeCategory) loadCategoryFeed(last.cat, false);
        return true;
      }
      if (activeTab !== 'home') { setActiveTab('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [lyricsText, showQueueModal, showCreatePlaylist, songToAdd, showSpotifyModal, showEqualizer, showFullPlayer, selectedPlaylist, activeTab, searchResults, navStack, homeCategory]);

  useEffect(() => {
    if (!sleepMinutes) return;
    const t = setTimeout(() => { try { player.pause(); } catch (e) {} setSleepMinutes(null); Alert.alert('Sleep Timer', 'Playback stopped.'); }, sleepMinutes * 60000);
    return () => clearTimeout(t);
  }, [sleepMinutes]);

  const runAutoSync = async (urls: string[], pls: CustomPlaylist[]) => {
    if (!urls.length) return;
    setIsAutoSyncing(true);
    try {
      let list = [...pls];
      for (const u of urls) {
        const fresh = await fetchSpotifyPlaylistTracks(u, () => {});
        const idx = list.findIndex((p) => p.name === fresh.name);
        if (idx >= 0) {
          const merged = [...list[idx].songs];
          fresh.songs.forEach((s) => { if (!merged.some((m) => m.id === s.id)) merged.push(s); });
          list[idx] = { ...list[idx], songs: merged, cover: fresh.cover };
        } else list = [fresh, ...list];
      }
      setCustomPlaylists(list);
      await AsyncStorage.setItem('@musicon_playlists', JSON.stringify(list));
    } catch (e) {}
    setIsAutoSyncing(false);
  };

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).catch(() => {});
    (async () => {
      try {
        const [l, d, p, h, u] = await Promise.all([
          AsyncStorage.getItem('@musicon_likes'),
          AsyncStorage.getItem('@musicon_downloads'),
          AsyncStorage.getItem('@musicon_playlists'),
          AsyncStorage.getItem('@musicon_history'),
          AsyncStorage.getItem('@musicon_sync_urls'),
        ]);
        const pp = p ? JSON.parse(p) : [];
        const pu = u ? JSON.parse(u) : [];
        if (l) setLikedSongs(JSON.parse(l));
        if (d) setDownloads(JSON.parse(d));
        if (p) setCustomPlaylists(pp);
        if (h) setHistorySongs(JSON.parse(h));
        if (u) setSyncedUrls(pu);
        if (pu.length) runAutoSync(pu, pp);
      } catch (e) {}
    })();
    loadCategoryFeed('All', false);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) { setSuggestions([]); return; }
    const t = setTimeout(async () => setSuggestions(await getSearchSuggestions(searchQuery)), 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const loadCategoryFeed = async (cat: string, push = true) => {
    if (push && cat !== homeCategory) setNavStack((p) => [...p.slice(-15), { tab: 'home', cat: homeCategory }]);
    setHomeCategory(cat);
    setLoading(true);
    const data = await fetchCategoryData(cat, (secs) => {
      setHomeSections(secs);
      if (secs.length) setQueue((q) => (q.length ? q : secs[0].songs));
      setLoading(false);
    });
    setHomeAlbums(data.albums);
    setHomeSections(data.sections);
    if (data.sections.length) setQueue((q) => (q.length ? q : data.sections[0].songs));
    setLoading(false);
  };

  const openAlbum = async (al: AlbumItem) => {
    setLoading(true);
    const songs = await fetchAlbumSongs(al.id, al.title);
    setLoading(false);
    setSelectedPlaylist({ id: al.id, name: al.title, cover: al.image, songs });
  };

  const handleSearch = async (q: string, f = searchFilter) => {
    setSearchQuery(q);
    setSuggestions([]);
    if (!q.trim()) return;
    setLoading(true);
    const res = await searchTracksAPI(q, 30, f, audioQuality);
    setSearchResults(res);
    if (res.length) setQueue(res);
    setLoading(false);
  };

  const playSong = async (song: Song, ctx?: Song[]) => {
    try {
      if (ctx?.length) setQueue(ctx);
      else if (!queue.some((s) => s.id === song.id)) setQueue((p) => [song, ...p]);
      const src = downloads.find((d) => d.id === song.id)?.localUri || song.url;
      if (!src) return Alert.alert('Error', 'Audio paoa jayni.');
      setCurrentSong(song);
      player.replace(src);
      player.play();
      const hist = [song, ...historySongs.filter((h) => h.id !== song.id)].slice(0, 40);
      setHistorySongs(hist);
      AsyncStorage.setItem('@musicon_history', JSON.stringify(hist)).catch(() => {});
    } catch (e) { Alert.alert('Error', 'Playback failed.'); }
  };

  const playNext = () => currentSong && queue.length && playSong(queue[isShuffle ? Math.floor(Math.random() * queue.length) : (queue.findIndex((s) => s.id === currentSong.id) + 1) % queue.length], queue);
  const playPrevious = () => currentSong && queue.length && ((status.currentTime || 0) > 4 ? player.seekTo(0) : playSong(queue[(queue.findIndex((s) => s.id === currentSong.id) - 1 + queue.length) % queue.length], queue));
  const togglePlayPause = () => currentSong && (status.playing ? player.pause() : player.play());
  const seekToPosition = (s: number) => currentSong && player.seekTo(Math.max(0, Math.min(s, status.duration || 210)));
  const skipBy = (d: number) => seekToPosition((status.currentTime || 0) + d);
  const removeFromQueue = (id: string) => setQueue((p) => p.filter((s) => s.id !== id));
  const openLyrics = async (s: Song) => { setLyricsText('Loading...'); setLyricsText(await fetchSongLyrics(s.title, s.artist)); };
  const startSimilarRadio = async (s: Song) => {
    const sim = await searchTracksAPI(`${s.artist.split(',')[0]} hits`, 20, 'all', audioQuality);
    if (sim.length) { setQueue([s, ...sim.filter((x) => x.id !== s.id)]); Alert.alert('Radio', 'Similar songs added to queue!'); }
  };

  const toggleLike = async (s: Song) => {
    const up = likedSongs.some((x) => x.id === s.id) ? likedSongs.filter((x) => x.id !== s.id) : [s, ...likedSongs];
    setLikedSongs(up);
    await AsyncStorage.setItem('@musicon_likes', JSON.stringify(up));
  };

  const createNewPlaylist = async () => {
    if (!newPlaylistName.trim()) return;
    const pl: CustomPlaylist = { id: `pl_${Date.now()}`, name: newPlaylistName.trim(), cover: songToAdd?.image || 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=300', songs: songToAdd ? [songToAdd] : [] };
    const up = [pl, ...customPlaylists];
    setCustomPlaylists(up);
    await AsyncStorage.setItem('@musicon_playlists', JSON.stringify(up));
    setNewPlaylistName('');
    setShowCreatePlaylist(false);
    setSongToAdd(null);
  };

  const addSongToPlaylist = async (pid: string) => {
    if (!songToAdd) return;
    const up = customPlaylists.map((pl) => (pl.id !== pid || pl.songs.some((s) => s.id === songToAdd.id) ? pl : { ...pl, songs: [songToAdd, ...pl.songs] }));
    setCustomPlaylists(up);
    await AsyncStorage.setItem('@musicon_playlists', JSON.stringify(up));
    setSongToAdd(null);
  };

  const downloadSong = async (s: Song) => {
    if (downloads.some((d) => d.id === s.id)) return;
    try {
      setDownloadingIds((p) => [...p, s.id]);
      const res = await FileSystem.downloadAsync(s.url, `${FileSystem.documentDirectory}${s.id}.mp3`);
      const up = [{ ...s, localUri: res.uri }, ...downloads];
      setDownloads(up);
      await AsyncStorage.setItem('@musicon_downloads', JSON.stringify(up));
      Alert.alert('Downloaded', `${s.title} saved offline!`);
    } catch (e) {} finally { setDownloadingIds((p) => p.filter((i) => i !== s.id)); }
  };

  const deleteDownload = async (s: Song) => {
    if (s.localUri) await FileSystem.deleteAsync(s.localUri, { idempotent: true }).catch(() => {});
    const up = downloads.filter((d) => d.id !== s.id);
    setDownloads(up);
    await AsyncStorage.setItem('@musicon_downloads', JSON.stringify(up));
  };

  const importSpotifyPlaylist = async () => {
    setImportingSpotify(true);
    try {
      const u = spotifyUrl.trim();
      const pl = await fetchSpotifyPlaylistTracks(u, setImportProgress);
      const up = [pl, ...customPlaylists.filter((p) => p.name !== pl.name)];
      setCustomPlaylists(up);
      await AsyncStorage.setItem('@musicon_playlists', JSON.stringify(up));
      if (!syncedUrls.includes(u)) { const nu = [u, ...syncedUrls]; setSyncedUrls(nu); await AsyncStorage.setItem('@musicon_sync_urls', JSON.stringify(nu)); }
      setShowSpotifyModal(false);
      setSpotifyUrl('');
      Alert.alert('Synced!', `${pl.songs.length} songs imported!`);
    } catch (e: any) { Alert.alert('Error', e.message || 'Failed'); }
    finally { setImportingSpotify(false); setImportProgress(''); }
  };

  const formatTime = (s: number) => (!s || isNaN(s) ? '0:00' : `${Math.floor(s / 60)}:${Math.floor(s % 60) < 10 ? '0' : ''}${Math.floor(s % 60)}`);

  const renderSongRow = (item: Song, ctx: Song[], off = false) => (
    <TouchableOpacity key={item.id} style={[styles.songRow, currentSong?.id === item.id && styles.activeSongRow]} onPress={() => playSong(item, ctx)}>
      <Image source={{ uri: item.image }} style={styles.rowArt} />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={[styles.rowTitle, currentSong?.id === item.id && { color: '#C084FC' }]} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.rowArtist} numberOfLines={1}>{item.artist}</Text>
      </View>
      <TouchableOpacity onPress={() => setSongToAdd(item)} style={styles.iconAction}><Ionicons name="add-circle-outline" size={21} color="#C084FC" /></TouchableOpacity>
      <TouchableOpacity onPress={() => toggleLike(item)} style={styles.iconAction}><Ionicons name={likedSongs.some((s) => s.id === item.id) ? 'heart' : 'heart-outline'} size={21} color="#EC4899" /></TouchableOpacity>
      <TouchableOpacity onPress={() => (off ? deleteDownload(item) : downloadSong(item))} style={styles.iconAction}>
        {downloadingIds.includes(item.id) ? <ActivityIndicator size="small" color="#A855F7" /> : <Ionicons name={off ? 'trash-outline' : downloads.some((d) => d.id === item.id) ? 'checkmark-circle' : 'download-outline'} size={21} color={off ? '#EF4444' : '#22C55E'} />}
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const modalProps = { showFullPlayer, setShowFullPlayer, showQueueModal, setShowQueueModal, queue, removeFromQueue, currentSong, status, likedSongs, toggleLike, isShuffle, setIsShuffle, isRepeat, setIsRepeat, playPrevious, togglePlayPause, playNext, seekToPosition, skipBy, openLyrics, lyricsText, setLyricsText, startSimilarRadio, selectedPlaylist, setSelectedPlaylist, playSong, renderSongRow, showSpotifyModal, setShowSpotifyModal, spotifyUrl, setSpotifyUrl, importingSpotify, importProgress, importSpotifyPlaylist, showEqualizer, setShowEqualizer, eqEnabled, setEqEnabled, eqPreset, setEqPreset, eqBands, setEqBands, formatTime, customPlaylists, songToAdd, setSongToAdd, addSongToPlaylist, showCreatePlaylist, setShowCreatePlaylist, newPlaylistName, setNewPlaylistName, createNewPlaylist };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0B0714" />
      {activeTab === 'home' && <HomeTab setActiveTab={navigateTo} setShowSpotifyModal={setShowSpotifyModal} homeCategory={homeCategory} loadCategoryFeed={loadCategoryFeed} homeAlbums={homeAlbums} openAlbum={openAlbum} homeSections={homeSections} playSong={playSong} loading={loading} renderSongRow={renderSongRow} handleSearch={(q: string) => { navigateTo('search'); handleSearch(q, 'all'); }} />}
      {activeTab === 'search' && <SearchTab searchQuery={searchQuery} setSearchQuery={setSearchQuery} suggestions={suggestions} playSong={playSong} searchFilter={searchFilter} setSearchFilter={setSearchFilter} handleSearch={handleSearch} loading={loading} searchResults={searchResults} renderSongRow={renderSongRow} />}
      {activeTab === 'library' && <LibraryTab setShowSpotifyModal={setShowSpotifyModal} setShowCreatePlaylist={setShowCreatePlaylist} setSelectedPlaylist={setSelectedPlaylist} likedSongs={likedSongs} historySongs={historySongs} customPlaylists={customPlaylists} isAutoSyncing={isAutoSyncing} onSyncNow={() => runAutoSync(syncedUrls, customPlaylists)} syncedCount={syncedUrls.length} />}
      {activeTab === 'downloads' && <DownloadsTab downloads={downloads} renderSongRow={renderSongRow} />}
      {activeTab === 'profile' && <ProfileTab setShowEqualizer={setShowEqualizer} eqPreset={eqPreset} setShowSpotifyModal={setShowSpotifyModal} sleepMinutes={sleepMinutes} setSleepMinutes={setSleepMinutes} audioQuality={audioQuality} setAudioQuality={setAudioQuality} />}
      <PlayerBars currentSong={currentSong} status={status} togglePlayPause={togglePlayPause} setShowFullPlayer={setShowFullPlayer} setShowQueueModal={setShowQueueModal} activeTab={activeTab} navigateTo={navigateTo} />
      <AppModals {...modalProps} />
    </SafeAreaView>
  );
      }
