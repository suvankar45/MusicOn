import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  SafeAreaView,
  Alert,
  StatusBar,
  Platform,
  Modal,
  Linking,
  Switch,
} from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

interface Song {
  id: string;
  title: string;
  artist: string;
  image: string;
  url: string;
  duration?: number;
  localUri?: string;
}

interface CustomPlaylist {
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

  // Player & Queue
  const [queue, setQueue] = useState<Song[]>([]);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [showFullPlayer, setShowFullPlayer] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);

  // Modals (Spotify Import, Playlist Detail, Equalizer)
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
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
    }).catch(() => {});
    loadSavedData();
    loadHomeFeed();
  }, []);

  const loadSavedData = async () => {
    try {
      const savedLikes = await AsyncStorage.getItem('@musicon_likes');
      const savedDownloads = await AsyncStorage.getItem('@musicon_downloads');
      const savedPlaylists = await AsyncStorage.getItem('@musicon_playlists');
      if (savedLikes) setLikedSongs(JSON.parse(savedLikes));
      if (savedDownloads) setDownloads(JSON.parse(savedDownloads));
      if (savedPlaylists) setCustomPlaylists(JSON.parse(savedPlaylists));
    } catch (e) {
      console.error('Storage error', e);
    }
  };

  const searchTracksAPI = async (query: string, limit = 20): Promise<Song[]> => {
    for (const baseUrl of SAAVN_MIRRORS) {
      try {
        const res = await fetch(`${baseUrl}/search/songs?query=${encodeURIComponent(query)}&limit=${limit}`);
        if (!res.ok) continue;
        const json = await res.json();
        const results = json?.data?.results || json?.results || [];
        if (Array.isArray(results) && results.length > 0) {
          const mapped: Song[] = results.map((item: any) => {
            const downloadUrls = item.downloadUrl || [];
            const bestAudio =
              downloadUrls.find((d: any) => d.quality === '320kbps')?.url ||
              downloadUrls[downloadUrls.length - 1]?.url ||
              '';
            const images = item.image || [];
            const bestImg = images[images.length - 1]?.url || 'https://via.placeholder.com/300';

            return {
              id: String(item.id),
              title: String(item.name || item.title || 'Unknown')
                .replace(/&quot;/g, '"')
                .replace(/&amp;/g, '&'),
              artist:
                item.artists?.primary?.map((a: any) => a.name).join(', ') ||
                item.primaryArtists ||
                'Unknown Artist',
              image: bestImg,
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
      const res = await fetch(
        `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=MusicOn`
      );
      const json = await res.json();
      if (Array.isArray(json?.data) && json.data.length > 0) {
        return json.data.slice(0, limit).map((track: any) => ({
          id: `aud_${track.id}`,
          title: track.title || 'Unknown Track',
          artist: track.user?.name || 'Unknown Artist',
          image: track.artwork?.['480x480'] || 'https://via.placeholder.com/300',
          url: `https://discoveryprovider.audius.co/v1/tracks/${track.id}/stream?app_name=MusicOn`,
          duration: Number(track.duration || 180),
        }));
      }
    } catch (e) {}

    return [];
  };

  const loadHomeFeed = async () => {
    setLoading(true);
    const tracks = await searchTracksAPI('Top Trending Hits Hindi English', 15);
    setTrendingSongs(tracks);
    setQueue(tracks);
    setLoading(false);
  };

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (!q.trim()) return;
    setLoading(true);
    const results = await searchTracksAPI(q, 25);
    setSearchResults(results);
    setLoading(false);
  };

  const playSong = (song: Song, listContext?: Song[]) => {
    try {
      if (listContext && listContext.length > 0) {
        setQueue(listContext);
      }
      const offlineVersion = downloads.find((d) => d.id === song.id);
      const sourceUri = offlineVersion?.localUri ? offlineVersion.localUri : song.url;
      if (!sourceUri) {
        Alert.alert('Error', 'Audio stream paoa jayni.');
        return;
      }
      setCurrentSong(song);
      player.replace(sourceUri);
      player.play();
    } catch (e) {
      Alert.alert('Playback Error', 'Gan-ti play kora jacche na.');
    }
  };

  const togglePlayPause = () => {
    if (!currentSong) return;
    try {
      if (status.playing) player.pause();
      else player.play();
    } catch (e) {}
  };

  const playNext = () => {
    if (!currentSong || queue.length === 0) return;
    const idx = queue.findIndex((s) => s.id === currentSong.id);
    const nextIdx = isShuffle ? Math.floor(Math.random() * queue.length) : (idx + 1) % queue.length;
    playSong(queue[nextIdx]);
  };

  const playPrevious = () => {
    if (!currentSong || queue.length === 0) return;
    const idx = queue.findIndex((s) => s.id === currentSong.id);
    const prevIdx = (idx - 1 + queue.length) % queue.length;
    playSong(queue[prevIdx]);
  };

  const toggleLike = async (song: Song) => {
    const exists = likedSongs.some((s) => s.id === song.id);
    const updated = exists ? likedSongs.filter((s) => s.id !== song.id) : [song, ...likedSongs];
    setLikedSongs(updated);
    await AsyncStorage.setItem('@musicon_likes', JSON.stringify(updated));
  };

  const downloadSong = async (song: Song) => {
    if (downloads.some((d) => d.id === song.id)) {
      Alert.alert('Saved', 'Gan-ti age thekei offline downloads-e ache.');
      return;
    }
    try {
      setDownloadingIds((prev) => [...prev, song.id]);
      const fileUri = `${FileSystem.documentDirectory}${song.id}.mp3`;
      const res = await FileSystem.downloadAsync(song.url, fileUri);
      const offlineSong: Song = { ...song, localUri: res.uri };
      const updated = [offlineSong, ...downloads];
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
    if (song.localUri) {
      await FileSystem.deleteAsync(song.localUri, { idempotent: true }).catch(() => {});
    }
    const updated = downloads.filter((d) => d.id !== song.id);
    setDownloads(updated);
    await AsyncStorage.setItem('@musicon_downloads', JSON.stringify(updated));
  };

  // Spotify Public Playlist Importer
  const importSpotifyPlaylist = async () => {
    const match = spotifyUrl.match(/playlist\/([a-zA-Z0-9]+)/);
    if (!match) {
      Alert.alert('Invalid Link', 'Sothik Spotify Playlist URL paste korun (e.g. https://open.spotify.com/playlist/...)');
      return;
    }
    const playlistId = match[1];
    setImportingSpotify(true);
    setImportProgress('Spotify playlist fetch kora hocche...');
    try {
      const embedRes = await fetch(`https://open.spotify.com/embed/playlist/${playlistId}`, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
      });
      const html = await embedRes.text();
      const jsonMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">(.+?)<\/script>/);
      if (!jsonMatch) {
        throw new Error('Playlist private ba read kora jacche na.');
      }
      const nextData = JSON.parse(jsonMatch[1]);
      const entity = nextData?.props?.pageProps?.state?.data?.entity;
      const playlistTitle = entity?.name || 'Spotify Imported Playlist';
      const playlistCover = entity?.coverArt?.sources?.[0]?.url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300';
      const trackList = entity?.trackList || [];

      if (trackList.length === 0) {
        throw new Error('Ei playlist-e kono public gan paoa jayni.');
      }

      const matchedSongs: Song[] = [];
      const maxImport = Math.min(trackList.length, 25);

      for (let i = 0; i < maxImport; i++) {
        const t = trackList[i];
        const query = `${t.title} ${t.subtitle || ''}`.trim();
        setImportProgress(`Matching (${i + 1}/${maxImport}): ${t.title}`);
        const found = await searchTracksAPI(query, 1);
        if (found.length > 0) {
          matchedSongs.push(found[0]);
        }
      }

      if (matchedSongs.length === 0) {
        throw new Error('Gan-gulo online library-te match kora jayni.');
      }

      const newPlaylist: CustomPlaylist = {
        id: `sp_${playlistId}_${Date.now()}`,
        name: playlistTitle,
        cover: playlistCover,
        songs: matchedSongs,
      };

      const updatedPlaylists = [newPlaylist, ...customPlaylists];
      setCustomPlaylists(updatedPlaylists);
      await AsyncStorage.setItem('@musicon_playlists', JSON.stringify(updatedPlaylists));

      setShowSpotifyModal(false);
      setSpotifyUrl('');
      Alert.alert('Import Successful!', `"${playlistTitle}" theke ${matchedSongs.length} ti gan add hoyeche!`);
    } catch (err: any) {
      Alert.alert('Spotify Import Error', err.message || 'Playlist import kora jayni.');
    } finally {
      setImportingSpotify(false);
      setImportProgress('');
    }
  };

  const formatTime = (sec: number) => {
    if (!sec || isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const renderSongRow = (item: Song, listContext: Song[], isOfflineTab = false) => {
    const isLiked = likedSongs.some((s) => s.id === item.id);
    const isDownloaded = downloads.some((d) => d.id === item.id);
    const isDownloading = downloadingIds.includes(item.id);
    const isCurrent = currentSong?.id === item.id;

    return (
      <TouchableOpacity
        key={item.id}
        style={[styles.songRow, isCurrent && styles.activeSongRow]}
        onPress={() => playSong(item, listContext)}
      >
        <Image source={{ uri: item.image }} style={styles.rowArt} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[styles.rowTitle, isCurrent && { color: '#C084FC' }]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.rowArtist} numberOfLines={1}>
            {item.artist}
          </Text>
        </View>
        <TouchableOpacity onPress={() => toggleLike(item)} style={styles.iconAction}>
          <Ionicons name={isLiked ? 'heart' : 'heart-outline'} size={21} color={isLiked ? '#EC4899' : '#9CA3AF'} />
        </TouchableOpacity>
        {isOfflineTab ? (
          <TouchableOpacity onPress={() => deleteDownload(item)} style={styles.iconAction}>
            <Ionicons name="trash-outline" size={21} color="#EF4444" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={() => downloadSong(item)}
            disabled={isDownloading || isDownloaded}
            style={styles.iconAction}
          >
            {isDownloading ? (
              <ActivityIndicator size="small" color="#A855F7" />
            ) : (
              <Ionicons
                name={isDownloaded ? 'checkmark-circle' : 'download-outline'}
                size={21}
                color={isDownloaded ? '#22C55E' : '#9CA3AF'}
              />
            )}
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0B0714" />

      {/* HOME TAB */}
      {activeTab === 'home' && (
        <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
          <View style={styles.topHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="headset" size={24} color="#C084FC" style={{ marginRight: 6 }} />
              <Text style={styles.brandText}>
                Music<Text style={{ color: '#EC4899' }}>On</Text>
              </Text>
            </View>
            <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity onPress={() => setActiveTab('search')} style={styles.headerIconBtn}>
                <Ionicons name="search" size={22} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowSpotifyModal(true)} style={styles.headerIconBtn}>
                <Ionicons name="cloud-download-outline" size={22} color="#A855F7" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Hero Banner */}
          <View style={styles.heroCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroGreet}>Good Morning!</Text>
              <Text style={styles.heroTitle}>Let's play{'\n'}some music 🎧</Text>
              <TouchableOpacity
                style={styles.heroPlayBtn}
                onPress={() => trendingSongs.length > 0 && playSong(trendingSongs[0], trendingSongs)}
              >
                <Ionicons name="play" size={20} color="#FFF" />
                <Text style={styles.heroPlayText}>Play Trending</Text>
              </TouchableOpacity>
            </View>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400' }}
              style={styles.heroImage}
            />
          </View>

          {/* Trending Today Horizontal */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Trending Today</Text>
            <TouchableOpacity onPress={() => setActiveTab('search')}>
              <Text style={styles.seeAll}>See all ›</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#A855F7" style={{ marginVertical: 20 }} />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 16 }}>
              {trendingSongs.slice(0, 8).map((song) => (
                <TouchableOpacity
                  key={song.id}
                  style={styles.trendingCard}
                  onPress={() => playSong(song, trendingSongs)}
                >
                  <Image source={{ uri: song.image }} style={styles.trendingImg} />
                  <Text style={styles.trendingTitle} numberOfLines={1}>{song.title}</Text>
                  <Text style={styles.trendingSub} numberOfLines={1}>{song.artist}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* Made For You */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Made For You</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 16 }}>
            {DAILY_MIXES.map((mix, idx) => (
              <TouchableOpacity
                key={idx}
                style={[styles.mixCard, { borderColor: mix.color }]}
                onPress={() => {
                  setActiveTab('search');
                  handleSearch(mix.query);
                }}
              >
                <Image source={{ uri: mix.img }} style={styles.mixImg} />
                <View style={styles.mixOverlay}>
                  <Text style={styles.mixTitle}>{mix.title}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Top Songs List */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Top Picks For You</Text>
          </View>
          {trendingSongs.map((s) => renderSongRow(s, trendingSongs))}
        </ScrollView>
      )}

      {/* SEARCH TAB */}
      {activeTab === 'search' && (
        <View style={{ flex: 1 }}>
          <View style={styles.topHeader}>
            <Text style={styles.pageTitle}>Search</Text>
          </View>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search songs, artists, albums..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={() => handleSearch(searchQuery)}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => handleSearch(searchQuery)}>
                <Text style={{ color: '#C084FC', fontWeight: 'bold' }}
