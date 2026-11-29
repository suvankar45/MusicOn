import React, { useState } from 'react';
import {
  Text, View, TextInput, FlatList, TouchableOpacity,
  Image, ActivityIndicator, SafeAreaView, Modal, Switch, Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './styles';

export function AppModals({
  showFullPlayer, setShowFullPlayer, currentSong, status,
  likedSongs, toggleLike, isShuffle, setIsShuffle,
  isRepeat, setIsRepeat, playPrevious, togglePlayPause, playNext,
  seekToPosition, skipBy,
  selectedPlaylist, setSelectedPlaylist, playSong, renderSongRow,
  showSpotifyModal, setShowSpotifyModal, spotifyUrl, setSpotifyUrl,
  importingSpotify, importProgress, importSpotifyPlaylist,
  showEqualizer, setShowEqualizer, eqEnabled, setEqEnabled,
  eqPreset, setEqPreset, eqBands, setEqBands, formatTime,
}: any) {
  const [barWidth, setBarWidth] = useState(300);

  const totalDuration = status.duration || currentSong?.duration || 210;
  const progressPercent = totalDuration > 0 ? Math.min(100, Math.max(0, ((status.currentTime || 0) / totalDuration) * 100)) : 0;

  const handleSeekTouch = (evt: any) => {
    const touchX = evt.nativeEvent.locationX;
    if (barWidth > 0 && totalDuration > 0) {
      const ratio = Math.max(0, Math.min(1, touchX / barWidth));
      seekToPosition(ratio * totalDuration);
    }
  };

  return (
    <>
      <Modal visible={showFullPlayer} animationType="slide">
        <SafeAreaView style={styles.fullPlayerContainer}>
          <View style={styles.fullPlayerHeader}>
            <TouchableOpacity onPress={() => setShowFullPlayer(false)}>
              <Ionicons name="chevron-down" size={28} color="#FFF" />
            </TouchableOpacity>
            <Text style={styles.nowPlayingLabel}>Now Playing</Text>
            <TouchableOpacity onPress={() => setShowEqualizer(true)}>
              <Ionicons name="options-outline" size={24} color="#C084FC" />
            </TouchableOpacity>
          </View>
          {currentSong && (
            <View style={styles.fullPlayerBody}>
              <Image source={{ uri: currentSong.image }} style={styles.fullAlbumArt} />
              <View style={styles.fullTitleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fullSongTitle} numberOfLines={1}>{currentSong.title}</Text>
                  <Text style={styles.fullSongArtist} numberOfLines={1}>{currentSong.artist}</Text>
                </View>
                <TouchableOpacity onPress={() => toggleLike(currentSong)}>
                  <Ionicons name={likedSongs.some((s: any) => s.id === currentSong.id) ? 'heart' : 'heart-outline'} size={28} color="#EC4899" />
                </TouchableOpacity>
              </View>

              {/* Interactive Touch & Drag Seekbar */}
              <View style={styles.progressContainer}>
                <Pressable
                  onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
                  onPress={handleSeekTouch}
                  onTouchMove={handleSeekTouch}
                  style={{ paddingVertical: 12 }}
                >
                  <View style={styles.progressBg}>
                    <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
                  </View>
                  <View style={{ position: 'absolute', top: 7, left: `${progressPercent}%`, marginLeft: -7, width: 15, height: 15, borderRadius: 8, backgroundColor: '#FFF' }} />
                </Pressable>
                <View style={styles.timeRow}>
                  <Text style={styles.timeText}>{formatTime(status.currentTime)}</Text>
                  <Text style={styles.timeText}>{formatTime(totalDuration)}</Text>
                </View>
              </View>

              {/* Quick Seek Buttons: -10s | Restart | +10s */}
              <View style={{ flexDirection: 'row', justifyContent: 'space-around', width: '80%', marginBottom: 20 }}>
                <TouchableOpacity onPress={() => skipBy(-10)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1136', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 }}>
                  <Ionicons name="play-back" size={16} color="#C084FC" />
                  <Text style={{ color: '#E9D5FF', fontSize: 12, fontWeight: 'bold', marginLeft: 5 }}>-10s</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => seekToPosition(0)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1136', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 }}>
                  <Ionicons name="refresh" size={16} color="#EC4899" />
                  <Text style={{ color: '#E9D5FF', fontSize: 12, fontWeight: 'bold', marginLeft: 5 }}>Start</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => skipBy(10)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1136', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 }}>
                  <Text style={{ color: '#E9D5FF', fontSize: 12, fontWeight: 'bold', marginRight: 5 }}>+10s</Text>
                  <Ionicons name="play-forward" size={16} color="#C084FC" />
                </TouchableOpacity>
              </View>

              <View style={styles.controlsRow}>
                <TouchableOpacity onPress={() => setIsShuffle(!isShuffle)}>
                  <Ionicons name="shuffle" size={24} color={isShuffle ? '#C084FC' : '#9CA3AF'} />
                </TouchableOpacity>
                <TouchableOpacity onPress={playPrevious}>
                  <Ionicons name="play-skip-back" size={32} color="#FFF" />
                </TouchableOpacity>
                <TouchableOpacity onPress={togglePlayPause} style={styles.bigPlayBtn}>
                  <Ionicons name={status.playing ? 'pause' : 'play'} size={36} color="#0B0714" />
                </TouchableOpacity>
                <TouchableOpacity onPress={playNext}>
                  <Ionicons name="play-skip-forward" size={32} color="#FFF" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setIsRepeat(!isRepeat)}>
                  <Ionicons name="repeat" size={24} color={isRepeat ? '#C084FC' : '#9CA3AF'} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </SafeAreaView>
      </Modal>

      <Modal visible={!!selectedPlaylist} animationType="slide">
        <SafeAreaView style={styles.container}>
          {selectedPlaylist && (
            <View style={{ flex: 1 }}>
              <View style={styles.topHeader}>
                <TouchableOpacity onPress={() => setSelectedPlaylist(null)}>
                  <Ionicons name="arrow-back" size={26} color="#FFF" />
                </TouchableOpacity>
                <Text style={styles.pageTitle}>{selectedPlaylist.name}</Text>
                <TouchableOpacity style={styles.greenPlayAll} onPress={() => selectedPlaylist.songs.length > 0 && playSong(selectedPlaylist.songs[0], selectedPlaylist.songs)}>
                  <Ionicons name="play" size={22} color="#000" />
                </TouchableOpacity>
              </View>
              <FlatList data={selectedPlaylist.songs} keyExtractor={(item: any) => item.id} renderItem={({ item }) => renderSongRow(item, selectedPlaylist.songs)} contentContainerStyle={{ paddingBottom: 100 }} />
            </View>
          )}
        </SafeAreaView>
      </Modal>

      <Modal visible={showSpotifyModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Import Spotify Playlist</Text>
            <Text style={styles.modalDesc}>Spotify app theke public playlist link copy kore niche paste korun:</Text>
            <TextInput style={styles.modalInput} placeholder="https://open.spotify.com/playlist/..." placeholderTextColor="#6B7280" value={spotifyUrl} onChangeText={setSpotifyUrl} autoCapitalize="none" />
            {importingSpotify ? (
              <View style={{ alignItems: 'center', marginVertical: 12 }}>
                <ActivityIndicator size="large" color="#22C55E" />
                <Text style={{ color: '#D1D5DB', marginTop: 8, fontSize: 12 }}>{importProgress}</Text>
              </View>
            ) : (
              <View style={styles.modalBtnRow}>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#374151' }]} onPress={() => setShowSpotifyModal(false)}>
                  <Text style={{ color: '#FFF', fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#22C55E' }]} onPress={importSpotifyPlaylist}>
                  <Text style={{ color: '#000', fontWeight: 'bold' }}>Import Songs</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={showEqualizer} animationType="slide">
        <SafeAreaView style={styles.container}>
          <View style={styles.topHeader}>
            <TouchableOpacity onPress={() => setShowEqualizer(false)}>
              <Ionicons name="arrow-back" size={26} color="#FFF" />
            </TouchableOpacity>
            <Text style={styles.pageTitle}>Equalizer</Text>
            <Switch value={eqEnabled} onValueChange={setEqEnabled} trackColor={{ false: '#374151', true: '#9333EA' }} thumbColor="#FFF" />
          </View>
          <View style={{ padding: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 30 }}>
              {['Custom', 'Bass Boost', 'Pop', 'Rock'].map((p) => (
                <TouchableOpacity key={p} style={[styles.eqChip, eqPreset === p && { backgroundColor: '#9333EA' }]} onPress={() => {
                  setEqPreset(p);
                  if (p === 'Bass Boost') setEqBands([90, 80, 50, 45, 55]);
                  if (p === 'Pop') setEqBands([50, 65, 80, 70, 60]);
                  if (p === 'Rock') setEqBands([80, 60, 45, 70, 85]);
                }}>
                  <Text style={{ color: '#FFF', fontSize: 12 }}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.eqBarsContainer}>
              {['60Hz', '230Hz', '910Hz', '3.6kHz', '14kHz'].map((freq, idx) => (
                <TouchableOpacity key={freq} style={styles.eqCol} onPress={() => {
                  const next = [...eqBands];
                  next[idx] = next[idx] >= 90 ? 30 : next[idx] + 20;
                  setEqBands(next);
                }}>
                  <View style={styles.eqTrack}><View style={[styles.eqFill, { height: `${eqBands[idx]}%` }]} /></View>
                  <Text style={styles.eqLabel}>{freq}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
                  }
