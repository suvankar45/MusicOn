import React, { useState, useEffect } from 'react';
import { Text, View, TextInput, FlatList, ScrollView, TouchableOpacity, Image, ActivityIndicator, SafeAreaView, Alert, StatusBar, Linking } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './styles';
import { AppModals } from './Modals';
import { Song, CustomPlaylist, searchTracksAPI, fetchSpotifyPlaylistTracks } from './api';

const POPULAR_SEARCHES = [
  { name: 'Arijit Singh', img: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200' },
  { name: 'Taylor Swift', img: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200' },
  { name: 'The Weeknd', img: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=200' },
  { name: 'Imagine Dragons', img: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=200' },
  { name: 'Bollywood Hits', img: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=200' },
];

const DAILY_MIXES = [
  { title: 'Daily Mix 1', query: 'Arijit Singh Romantic', color: '#3B82F6', img: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400' },
  { title: 'Daily Mix 2', query: 'Chill Lofi Hindi', color: '#9333EA', img: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400' },
  { title: 'Workout Beats', query: 'Workout Phonk Bass', color: '#EC4899', img: 'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?w=400' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'search' | 'library' | 'downloads' | 'profile'>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [trendingSongs, setTrendingSongs] = useState<Song[]>([]);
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
  const [showEqualizer, setShowEqualizer] = useState(false);
  const [eqEnabled, setEqEnabled] = useState(true);
  const [eqPreset, setEqPreset] = useState('Custom');
  const [eqBands, setEqBands] = useState([65, 50, 75, 60, 80]);

  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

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
    (async () => {
      setLoading(true);
      const tracks = await searchTracksAPI('Top Trending Hits Hindi English', 15);
      setTrendingSongs(tracks);
      setQueue(tracks);
      setLoading(false);
    })();
  }, []);

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (!q.trim()) return;
    setLoading(true);
    setSearchResults(await searchTracksAPI(q, 25));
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
    const idx = queue.findIndex((s) => s.id === currentSong.id);
    playSong(queue[(idx - 1 + queue.length) % queue.length]);
  };

  const toggleLike = async (song: Song) => {
    const exists = likedSongs.some((s) => s.id === song.id);
    const updated = exists ? likedSongs.filter((s) => s.id !== song.id) : [song, ...likedSongs];
    setLikedSongs(updated);
    await AsyncStorage.setItem('@musicon_likes', JSON.stringify(updated));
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
      Alert.alert('Success!', `${newPl.songs.length} ti gan add hoyeche!`);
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
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[styles.rowTitle, isCurrent && { color: '#C084FC' }]} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.rowArtist} numberOfLines={1}>{item.artist}</Text>
        </View>
        <TouchableOpacity onPress={() => toggleLike(item)} style={styles.iconAction}>
          <Ionicons name={isLiked ? 'heart' : 'heart-outline'} size={21} color={isLiked ? '#EC4899' : '#9CA3AF'} />
        </TouchableOpacity>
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

      {activeTab === 'home' && (
        <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
          <View style={styles.topHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="headset" size={24} color="#C084FC" style={{ marginRight: 6 }} />
              <Text style={styles.brandText}>Music<Text style={{ color: '#EC4899' }}>On</Text></Text>
            </View>
            <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity onPress={() => setActiveTab('search')} style={styles.headerIconBtn}><Ionicons name="search" size={22} color="#FFF" /></TouchableOpacity>
              <TouchableOpacity onPress={() => setShowSpotifyModal(true)} style={styles.headerIconBtn}><Ionicons name="cloud-download-outline" size={22} color="#A855F7" /></TouchableOpacity>
            </View>
          </View>
          <View style={styles.heroCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroGreet}>Good Morning!</Text>
              <Text style={styles.heroTitle}>Let's play{'\n'}some music</Text>
              <TouchableOpacity style={styles.heroPlayBtn} onPress={() => trendingSongs.length > 0 && playSong(trendingSongs[0], trendingSongs)}>
                <Ionicons name="play" size={20} color="#FFF" /><Text style={styles.heroPlayText}>Play Trending</Text>
              </TouchableOpacity>
            </View>
            <Image source={{ uri: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400' }} style={styles.heroImage} />
          </View>
          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Trending Today</Text><TouchableOpacity onPress={() => setActiveTab('search')}><Text style={styles.seeAll}>See all</Text></TouchableOpacity></View>
          {loading ? <ActivityIndicator size="large" color="#A855F7" style={{ marginVertical: 20 }} /> : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 16 }}>
              {trendingSongs.slice(0, 8).map((song) => (
                <TouchableOpacity key={song.id} style={styles.trendingCard} onPress={() => playSong(song, trendingSongs)}>
                  <Image source={{ uri: song.image }} style={styles.trendingImg} />
                  <Text style={styles.trendingTitle} numberOfLines={1}>{song.title}</Text>
                  <Text style={styles.trendingSub} numberOfLines={1}>{song.artist}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Made For You</Text></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 16 }}>
            {DAILY_MIXES.map((mix, idx) => (
              <TouchableOpacity key={idx} style={[styles.mixCard, { borderColor: mix.color }]} onPress={() => { setActiveTab('search'); handleSearch(mix.query); }}>
                <Image source={{ uri: mix.img }} style={styles.mixImg} /><View style={styles.mixOverlay}><Text style={styles.mixTitle}>{mix.title}</Text></View>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Top Picks For You</Text></View>
          {trendingSongs.map((s) => renderSongRow(s, trendingSongs))}
        </ScrollView>
      )}

      {activeTab === 'search' && (
        <View style={{ flex: 1 }}>
          <View style={styles.topHeader}><Text style={styles.pageTitle}>Search</Text></View>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#9CA3AF" />
            <TextInput style={styles.searchInput} placeholder="Search songs, artists, albums..." placeholderTextColor="#9CA3AF" value={searchQuery} onChangeText={setSearchQuery} onSubmitEditing={() => handleSearch(searchQuery)} returnKeyType="search" />
            {searchQuery.length > 0 && <TouchableOpacity onPress={() => handleSearch(searchQuery)}><Text style={styles.goText}>Go</Text></TouchableOpacity>}
          </View>
          {loading ? <ActivityIndicator size="large" color="#A855F7" style={{ marginTop: 30 }} /> : searchResults.length > 0 ? (
            <FlatList data={searchResults} keyExtractor={(item) => item.id} renderItem={({ item }) => renderSongRow(item, searchResults)} contentContainerStyle={{ paddingBottom: 140 }} />
          ) : (
            <ScrollView contentContainerStyle={{ padding: 16 }}>
              <Text style={styles.sectionTitle}>Popular Searches</Text>
              {POPULAR_SEARCHES.map((item, i) => (
                <TouchableOpacity key={i} style={styles.popularRow} onPress={() => handleSearch(item.name)}>
                  <Image source={{ uri: item.img }} style={styles.popularImg} /><Text style={styles.popularName}>{item.name}</Text><Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      {activeTab === 'library' && (
        <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
          <View style={styles.topHeader}>
            <Text style={styles.pageTitle}>Your Library</Text>
            <TouchableOpacity style={styles.spotifyBtn} onPress={() => setShowSpotifyModal(true)}><Ionicons name="add-circle" size={18} color="#000" /><Text style={styles.spotifyBtnText}>Import Spotify</Text></TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.libraryCard} onPress={() => setSelectedPlaylist({ id: 'liked', name: 'Liked Songs', cover: '', songs: likedSongs })}>
            <View style={styles.likedIconBox}><Ionicons name="heart" size={28} color="#FFF" /></View>
            <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.libTitle}>Liked Songs</Text><Text style={styles.libSub}>{likedSongs.length} songs</Text></View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>
          {customPlaylists.map((pl) => (
            <TouchableOpacity key={pl.id} style={styles.libraryCard} onPress={() => setSelectedPlaylist(pl)}>
              <Image source={{ uri: pl.cover }} style={styles.libCover} />
              <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.libTitle}>{pl.name}</Text><Text style={styles.libSub}>Spotify Imported - {pl.songs.length} songs</Text></View>
              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {activeTab === 'downloads' && (
        <View style={{ flex: 1 }}>
          <View style={styles.topHeader}><Text style={styles.pageTitle}>Downloads</Text></View>
          <View style={styles.downloadBanner}>
            <View style={styles.dlBadge}><Ionicons name="arrow-down" size={26} color="#FFF" /></View>
            <Text style={styles.dlHeading}>Your downloads (Offline)</Text><Text style={styles.dlSub}>{downloads.length} songs saved without internet</Text>
          </View>
          <FlatList data={downloads} keyExtractor={(item) => item.id} renderItem={({ item }) => renderSongRow(item, downloads, true)} contentContainerStyle={{ paddingBottom: 140 }} ListEmptyComponent={<Text style={styles.emptyCenter}>Kono gan offline download kora nei.</Text>} />
        </View>
      )}

      {activeTab === 'profile' && (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
          <View style={styles.profileHero}>
            <View style={styles.logoCircle}><Ionicons name="headset" size={44} color="#EC4899" /></View>
            <Text style={styles.brandTextLarge}>Music<Text style={{ color: '#EC4899' }}>On</Text></Text>
            <Text style={styles.tagline}>Your Music. Your Playlist. Your Freedom.</Text><Text style={styles.versionTag}>Version 2.0.0 - Ad-Free</Text>
          </View>
          <TouchableOpacity style={styles.settingItem} onPress={() => setShowEqualizer(true)}>
            <Ionicons name="options" size={22} color="#A855F7" />
            <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.settingTitle}>Equalizer & Playback</Text><Text style={styles.settingSub}>5-Band Audio Equalizer ({eqPreset})</Text></View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingItem} onPress={() => setShowSpotifyModal(true)}>
            <Ionicons name="cloud-download" size={22} color="#22C55E" />
            <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.settingTitle}>Spotify Library Sync</Text><Text style={styles.settingSub}>Paste public Spotify playlist link</Text></View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.githubBtn} onPress={() => Linking.openURL('https://github.com/suvankar45/MusicOn')}>
            <Ionicons name="logo-github" size={22} color="#FFF" /><Text style={styles.githubBtnText}>Open Source on GitHub</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {currentSong && (
        <TouchableOpacity style={styles.miniPlayer} activeOpacity={0.9} onPress={() => setShowFullPlayer(true)}>
          <Image source={{ uri: currentSong.image }} style={styles.miniArt} />
          <View style={{ flex: 1, marginHorizontal: 10 }}><Text style={styles.miniTitle} numberOfLines={1}>{currentSong.title}</Text><Text style={styles.miniArtist} numberOfLines={1}>{currentSong.artist}</Text></View>
          <TouchableOpacity onPress={() => toggleLike(currentSong)} style={{ padding: 6 }}><Ionicons name={likedSongs.some((s) => s.id === currentSong.id) ? 'heart' : 'heart-outline'} size={22} color="#EC4899" /></TouchableOpacity>
          <TouchableOpacity onPress={togglePlayPause} style={styles.miniPlayBtn}><Ionicons name={status.playing ? 'pause' : 'play'} size={22} color="#FFF" /></TouchableOpacity>
        </TouchableOpacity>
      )}

      <View style={styles.bottomNav}>
        {[{ key: 'home', label: 'Home', icon: 'home' }, { key: 'search', label: 'Search', icon: 'search' }, { key: 'library', label: 'Your Library', icon: 'library' }, { key: 'downloads', label: 'Downloads', icon: 'arrow-down-circle' }, { key: 'profile', label: 'Profile', icon: 'person' }].map((tab: any) => (
          <TouchableOpacity key={tab.key} style={styles.navItem} onPress={() => setActiveTab(tab.key)}>
            <Ionicons 
