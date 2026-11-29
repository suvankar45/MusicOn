import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  SafeAreaView,
  Alert,
  StatusBar,
  Platform,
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
  localUri?: string;
}

const SAAVN_MIRRORS = [
  'https://saavn.dev/api',
  'https://jiosaavn-api-privatecvc2.vercel.app',
  'https://saavn.sumit.co/api',
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'explore' | 'playlist' | 'downloads'>('explore');
  const [searchQuery, setSearchQuery] = useState('');
  const [songs, setSongs] = useState<Song[]>([]);
  const [playlist, setPlaylist] = useState<Song[]>([]);
  const [downloads, setDownloads] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [downloadingIds, setDownloadingIds] = useState<string[]>([]);

  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
    }).catch(() => {});
    loadSavedData();
    fetchSongs('Arijit Singh');
  }, []);

  const loadSavedData = async () => {
    try {
      const savedPlaylist = await AsyncStorage.getItem('@musicon_playlist');
      const savedDownloads = await AsyncStorage.getItem('@musicon_downloads');
      if (savedPlaylist) {
        setPlaylist(JSON.parse(savedPlaylist));
      }
      if (savedDownloads) {
        setDownloads(JSON.parse(savedDownloads));
      }
    } catch (e) {
      console.error('Failed to load local storage', e);
    }
  };

  const fetchFromSaavnMirrors = async (query: string): Promise<Song[]> => {
    for (const baseUrl of SAAVN_MIRRORS) {
      try {
        const res = await fetch(
          `${baseUrl}/search/songs?query=${encodeURIComponent(query)}&limit=25`
        );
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
            const bestImg =
              images[images.length - 1]?.url || 'https://via.placeholder.com/150';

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
            };
          });
          const valid = mapped.filter((s) => s.url !== '');
          if (valid.length > 0) return valid;
        }
      } catch (e) {
        // Try next mirror
      }
    }
    return [];
  };

  const fetchFromAudius = async (query: string): Promise<Song[]> => {
    try {
      const res = await fetch(
        `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(
          query
        )}&app_name=MusicOn`
      );
      const json = await res.json();
      if (Array.isArray(json?.data) && json.data.length > 0) {
        return json.data.slice(0, 25).map((track: any) => ({
          id: `aud_${track.id}`,
          title: track.title || 'Unknown Track',
          artist: track.user?.name || 'Unknown Artist',
          image: track.artwork?.['480x480'] || 'https://via.placeholder.com/150',
          url: `https://discoveryprovider.audius.co/v1/tracks/${track.id}/stream?app_name=MusicOn`,
        }));
      }
    } catch (e) {
      // Fallback failed
    }
    return [];
  };

  const fetchSongs = async (query: string) => {
    if (!query.trim()) {
      return;
    }
    setLoading(true);
    try {
      let fetched = await fetchFromSaavnMirrors(query);
      if (fetched.length === 0) {
        fetched = await fetchFromAudius(query);
      }
      setSongs(fetched);
    } catch (error) {
      Alert.alert('Network Error', 'Internet connection check korun.');
    } finally {
      setLoading(false);
    }
  };

  const playSong = (song: Song) => {
    try {
      const offlineVersion = downloads.find((d) => d.id === song.id);
      const sourceUri = offlineVersion?.localUri ? offlineVersion.localUri : song.url;
      if (!sourceUri) {
        Alert.alert('Error', 'Ei gan-tir audio link paoa jayni.');
        return;
      }
      setCurrentSong(song);
      player.replace(sourceUri);
      player.play();
    } catch (error) {
      Alert.alert('Playback Error', 'Gan-ti play kora jacche na.');
    }
  };

  const togglePlayPause = () => {
    if (!currentSong) {
      return;
    }
    try {
      if (status.playing) {
        player.pause();
      } else {
        player.play();
      }
    } catch (e) {
      // Ignore toggle error
    }
  };

  const togglePlaylist = async (song: Song) => {
    const exists = playlist.some((item) => item.id === song.id);
    const updated = exists
      ? playlist.filter((item) => item.id !== song.id)
      : [song, ...playlist];
    setPlaylist(updated);
    await AsyncStorage.setItem('@musicon_playlist', JSON.stringify(updated));
  };

  const downloadSong = async (song: Song) => {
    if (downloads.some((d) => d.id === song.id)) {
      Alert.alert('Already Downloaded', 'Ei gan-ti age thekei offline save kora ache.');
      return;
    }
    try {
      setDownloadingIds((prev) => [...prev, song.id]);
      const fileUri = `${FileSystem.documentDirectory}${song.id}.mp3`;
      const downloadRes = await FileSystem.downloadAsync(song.url, fileUri);

      const offlineSong: Song = { ...song, localUri: downloadRes.uri };
      const updatedDownloads = [offlineSong, ...downloads];
      setDownloads(updatedDownloads);
      await AsyncStorage.setItem('@musicon_downloads', JSON.stringify(updatedDownloads));
      Alert.alert('Download Complete', `"${song.title}" offline-e save hoyeche!`);
    } catch (e) {
      Alert.alert('Download Failed', 'Gan-ti download kora jayni.');
    } finally {
      setDownloadingIds((prev) => prev.filter((id) => id !== song.id));
    }
  };

  const deleteDownload = async (song: Song) => {
    try {
      if (song.localUri) {
        await FileSystem.deleteAsync(song.localUri, { idempotent: true });
      }
      const updated = downloads.filter((d) => d.id !== song.id);
      setDownloads(updated);
      await AsyncStorage.setItem('@musicon_downloads', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  const getDisplayedData = () => {
    if (activeTab === 'playlist') {
      return playlist;
    }
    if (activeTab === 'downloads') {
      return downloads;
    }
    return songs;
  };

  const renderSongItem = ({ item }: { item: Song }) => {
    const isSavedInPlaylist = playlist.some((p) => p.id === item.id);
    const isDownloaded = downloads.some((d) => d.id === item.id);
    const isDownloading = downloadingIds.includes(item.id);
    const isCurrent = currentSong?.id === item.id;

    return (
      <TouchableOpacity
        style={[styles.songCard, isCurrent && styles.activeSongCard]}
        onPress={() => playSong(item)}
      >
        <Image source={{ uri: item.image }} style={styles.albumArt} />
        <View style={styles.songInfo}>
          <Text style={styles.songTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.songArtist} numberOfLines={1}>
            {item.artist}
          </Text>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity onPress={() => togglePlaylist(item)} style={styles.iconBtn}>
            <Ionicons
              name={isSavedInPlaylist ? 'heart' : 'heart-outline'}
              size={22}
              color={isSavedInPlaylist ? '#1DB954' : '#B3B3B3'}
            />
          </TouchableOpacity>

          {activeTab === 'downloads' ? (
            <TouchableOpacity onPress={() => deleteDownload(item)} style={styles.iconBtn}>
              <Ionicons name="trash-outline" size={22} color="#FF5252" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => downloadSong(item)}
              disabled={isDownloading || isDownloaded}
              style={styles.iconBtn}
            >
              {isDownloading ? (
                <ActivityIndicator size="small" color="#1DB954" />
              ) : (
                <Ionicons
                  name={isDownloaded ? 'checkmark-circle' : 'arrow-down-circle-outline'}
                  size={23}
                  color={isDownloaded ? '#1DB954' : '#B3B3B3'}
                />
              )}
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#121212" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>MusicOn</Text>
        <Text style={styles.headerSub}>Free Stream & Offline Player</Text>
      </View>

      {activeTab === 'explore' && (
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#888" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Gan, artist ba movie search korun..."
            placeholderTextColor="#888"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => fetchSongs(searchQuery)}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => fetchSongs(searchQuery)}>
              <Text style={styles.searchBtnText}>Go</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'explore' && styles.activeTab]}
          onPress={() => setActiveTab('explore')}
        >
          <Text style={[styles.tabText, activeTab === 'explore' && styles.activeTabText]}>
            Online Feed
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'playlist' && styles.activeTab]}
          onPress={() => setActiveTab('playlist')}
        >
          <Text style={[styles.tabText, activeTab === 'playlist' && styles.activeTabText]}>
            Playlist ({playlist.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'downloads' && styles.activeTab]}
          onPress={() => setActiveTab('downloads')}
        >
          <Text style={[styles.tabText, activeTab === 'downloads' && styles.activeTabText]}>
            Offline ({downloads.length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1DB954" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={getDisplayedData()}
          keyExtractor={(item) => item.id}
          renderItem={renderSongItem}
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {activeTab === 'explore'
                ? 'Kono gan paoa jayni.'
                : activeTab === 'playlist'
                ? 'Apnar playlist ekhono khali. Heart icon-e click kore gan add korun.'
                : 'Kono gan offline download kora nei.'}
            </Text>
          }
        />
      )}

      {currentSong && (
        <View style={styles.miniPlayer}>
          <Image source={{ uri: currentSong.image }} style={styles.miniArt} />
          <View style={{ flex: 1, marginHorizontal: 10 }}>
            <Text style={styles.miniTitle} numberOfLines={1}>
              {currentSong.title}
            </Text>
            <Text style={styles.miniArtist} numberOfLines={1}>
              {currentSong.artist}
            </Text>
          </View>
          <TouchableOpacity onPress={togglePlayPause} style={styles.playPauseBtn}>
            <Ionicons name={status.playing ? 'pause' : 'play'} size={26} color="#000" />
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 6 : 0,
  },
  header: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 8 },
  headerTitle: { color: '#1DB954', fontSize: 26, fontWeight: 'bold' },
  headerSub: { color: '#B3B3B3', fontSize: 12 },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#242424',
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    height: 44,
  },
  searchInput: { flex: 1, color: '#FFF', fontSize: 15 },
  searchBtnText: { color: '#1DB954', fontWeight: 'bold', paddingLeft: 8 },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#282828',
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  activeTab: { borderBottomWidth: 2, borderBottomColor: '#1DB954' },
  tabText: { color: '#888', fontWeight: '600', fontSize: 14 },
  activeTabText: { color: '#FFF' },
  songCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#222',
  },
  activeSongCard: { backgroundColor: '#1E2A22' },
  albumArt: { width: 52, height: 52, borderRadius: 6, backgroundColor: '#333' },
  songInfo: { flex: 1, marginLeft: 12 },
  songTitle: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  songArtist: { color: '#B3B3B3', fontSize: 13, marginTop: 2 },
  actionButtons: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { padding: 6, marginLeft: 4 },
  emptyText: { color: '#888', textAlign: 'center', marginTop: 40, paddingHorizontal: 20 },
  miniPlayer: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: '#282828',
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 8,
  },
  miniArt: { width: 44, height: 44, borderRadius: 6 },
  miniTitle: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
  miniArtist: { color: '#B3B3B3', fontSize: 12 },
  playPauseBtn: {
    backgroundColor: '#1DB954',
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
        
