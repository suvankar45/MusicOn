import React, { useState } from 'react';
import { Text, View, TextInput, FlatList, ScrollView, TouchableOpacity, Image, ActivityIndicator, SafeAreaView, Modal, Switch, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './styles';

export function AppModals({
  showFullPlayer, setShowFullPlayer, showQueueModal, setShowQueueModal, queue,
  currentSong, status, likedSongs, toggleLike,
  isShuffle, setIsShuffle, isRepeat, setIsRepeat, playPrevious, togglePlayPause, playNext,
  seekToPosition, skipBy, openLyrics, lyricsText, setLyricsText, startSimilarRadio,
  selectedPlaylist, setSelectedPlaylist, playSong, renderSongRow,
  showSpotifyModal, setShowSpotifyModal, spotifyUrl, setSpotifyUrl,
  importingSpotify, importProgress, importSpotifyPlaylist,
  showEqualizer, setShowEqualizer, eqEnabled, setEqEnabled,
  eqPreset, setEqPreset, eqBands, setEqBands, formatTime,
  customPlaylists, songToAdd, setSongToAdd, addSongToPlaylist,
  showCreatePlaylist, setShowCreatePlaylist, newPlaylistName, setNewPlaylistName, createNewPlaylist,
}: any) {
  const [barWidth, setBarWidth] = useState(300);
  const totalDuration = status.duration || currentSong?.duration || 210;
  const progressPercent = totalDuration > 0 ? Math.min(100, Math.max(0, ((status.currentTime || 0) / totalDuration) * 100)) : 0;

  const handleSeekTouch = (evt: any) => {
    const touchX = evt.nativeEvent.locationX;
    if (barWidth > 0 && totalDuration > 0) seekToPosition(Math.max(0, Math.min(1, touchX / barWidth)) * totalDuration);
  };

  return (
    <>
      <Modal visible={showFullPlayer} animationType="slide">
        <SafeAreaView style={styles.fullPlayerContainer}>
          <View style={styles.fullPlayerHeader}>
            <TouchableOpacity onPress={() => setShowFullPlayer(false)}><Ionicons name="chevron-down" size={28} color="#FFF" /></TouchableOpacity>
            <Text style={styles.nowPlayingLabel}>Now Playing</Text>
            <TouchableOpacity onPress={() => setShowQueueModal(true)}><Ionicons name="list" size={26} color="#C084FC" /></TouchableOpacity>
          </View>
          {currentSong && (
            <View style={styles.fullPlayerBody}>
              <Image source={{ uri: currentSong.image }} style={styles.fullAlbumArt} />
              <View style={styles.fullTitleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fullSongTitle} numberOfLines={1}>{currentSong.title}</Text>
                  <Text style={styles.fullSongArtist} numberOfLines={1}>{currentSong.artist}</Text>
                </View>
                <TouchableOpacity onPress={() => openLyrics(currentSong)} style={{ marginRight: 12 }}><Ionicons name="document-text-outline" size={26} color="#3B82F6" /></TouchableOpacity>
                <TouchableOpacity onPress={() => startSimilarRadio(currentSong)} style={{ marginRight: 12 }}><Ionicons name="radio-outline" size={26} color="#22C55E" /></TouchableOpacity>
                <TouchableOpacity onPress={() => setSongToAdd(currentSong)} style={{ marginRight: 12 }}><Ionicons name="add-circle-outline" size={26} color="#C084FC" /></TouchableOpacity>
                <TouchableOpacity onPress={() => toggleLike(currentSong)}><Ionicons name={likedSongs.some((s: any) => s.id === currentSong.id) ? 'heart' : 'heart-outline'} size={26} color="#EC4899" /></TouchableOpacity>
              </View>
              <View style={styles.progressContainer}>
                <Pressable onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)} onPress={handleSeekTouch} onTouchMove={handleSeekTouch} style={{ paddingVertical: 12 }}>
                  <View style={styles.progressBg}><View style={[styles.progressFill, { width: `${progressPercent}%` }]} /></View>
                  <View style={{ position: 'absolute', top: 7, left: `${progressPercent}%`, marginLeft: -7, width: 15, height: 15, borderRadius: 8, backgroundColor: '#FFF' }} />
                </Pressable>
                <View style={styles.timeRow}><Text style={styles.timeText}>{formatTime(status.currentTime)}</Text><Text style={styles.timeText}>{formatTime(totalDuration)}</Text></View>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-around', width: '80%', marginBottom: 20 }}>
                <TouchableOpacity onPress={() => skipBy(-10)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1136', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 }}>
                  <Ionicons name="play-back" size={16} color="#C084FC" /><Text style={{ color: '#E9D5FF', fontSize: 12, fontWeight: 'bold', marginLeft: 5 }}>-10s</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => seekToPosition(0)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1136', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 }}>
                  <Ionicons name="refresh" size={16} color="#EC4899" /><Text style={{ color: '#E9D5FF', fontSize: 12, fontWeight: 'bold', marginLeft: 5 }}>Start</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => skipBy(10)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1136', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 }}>
                  <Text style={{ color: '#E9D5FF', fontSize: 12, fontWeight: 'bold', marginRight: 5 }}>+10s</Text><Ionicons name="play-forward" size={16} color="#C084FC" />
                </TouchableOpacity>
              </View>
              <View style={styles.controlsRow}>
                <TouchableOpacity onPress={() => setIsShuffle(!isShuffle)}><Ionicons name="shuffle" size={24} color={isShuffle ? '#C084FC' : '#9CA3AF'} /></TouchableOpacity>
                <TouchableOpacity onPress={playPrevious}><Ionicons name="play-skip-back" size={32} color="#FFF" /></TouchableOpacity>
                <TouchableOpacity onPress={togglePlayPause} style={styles.bigPlayBtn}><Ionicons name={status.playing ? 'pause' : 'play'} size={36} color="#0B0714" /></TouchableOpacity>
                <TouchableOpacity onPress={playNext}><Ionicons name="play-skip-forward" size={32} color="#FFF" /></TouchableOpacity>
                <TouchableOpacity onPress={() => setIsRepeat(!isRepeat)}><Ionicons name="repeat" size={24} color={isRepeat ? '#C084FC' : '#9CA3AF'} /></TouchableOpacity>
              </View>
            </View>
          )}
        </SafeAreaView>
      </Modal>

      <Modal visible={showQueueModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: '75%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={styles.modalTitle}>Up Next Queue ({queue?.length || 0})</Text>
              <TouchableOpacity onPress={() => setShowQueueModal(false)}><Ionicons name="close-circle" size={26} color="#C084FC" /></TouchableOpacity>
            </View>
            <FlatList
              data={queue || []}
              keyExtractor={(item: any) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#2D1B4E' }} onPress={() => { playSong(item, queue); setShowQueueModal(false); }}>
                  <Image source={{ uri: item.image }} style={{ width: 42, height: 42, borderRadius: 8 }} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={{ color: currentSong?.id === item.id ? '#C084FC' : '#FFF', fontWeight: '600' }} numberOfLines={1}>{item.title}</Text>
                    <Text style={{ color: '#9CA3AF', fontSize: 12 }} numberOfLines={1}>{item.artist}</Text>
                  </View>
                  <Ionicons name={currentSong?.id === item.id ? 'volume-high' : 'play-outline'} size={20} color="#C084FC" />
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={!!lyricsText} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: '75%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={styles.modalTitle}>Live Lyrics</Text>
              <TouchableOpacity onPress={() => setLyricsText(null)}><Ionicons name="close-circle" size={26} color="#C084FC" /></TouchableOpacity>
            </View>
            <ScrollView><Text style={{ color: '#F3F4F6', fontSize: 15, lineHeight: 24 }}>{lyricsText}</Text></ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={!!selectedPlaylist} animationType="slide">
        <SafeAreaView style={styles.container}>
          {selectedPlaylist && (
            <View style={{ flex: 1 }}>
              <View style={styles.topHeader}>
                <TouchableOpacity onPress={() => setSelectedPlaylist(null)}><Ionicons name="arrow-back" size={26} color="#FFF" /></TouchableOpacity>
                <Text style={[styles.pageTitle, { flex: 1, marginHorizontal: 10 }]} numberOfLines={1}>{selectedPlaylist.name}</Text>
                <TouchableOpacity style={styles.greenPlayAll} onPress={() => selectedPlaylist.songs.length > 0 && playSong(selectedPlaylist.songs[0], selectedPlaylist.songs)}><Ionicons name="play" size={22} color="#000" /></TouchableOpacity>
              </View>
              <FlatList data={selectedPlaylist.songs} keyExtractor={(item: any) => item.id} renderItem={({ item }) => renderSongRow(item, selectedPlaylist.songs)} contentContainerStyle={{ paddingBottom: 100 }} />
            </View>
          )}
        </SafeAreaView>
      </Modal>

      <Modal visible={!!songToAdd} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add to Playlist</Text>
            <Text style={styles.modalDesc} numberOfLines={1}>{songToAdd?.title}</Text>
            <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#9333EA', padding: 12, borderRadius: 10, marginBottom: 12 }} onPress={() => setShowCreatePlaylist(true)}>
              <Ionicons name="add-circle" size={22} color="#FFF" /><Text style={{ color: '#FFF', fontWeight: 'bold', marginLeft: 8 }}>Create New Playlist</Text>
            </TouchableOpacity>
            <ScrollView style={{ maxHeight: 220 }}>
              {customPlaylists.map((pl: any) => (
                <TouchableOpacity key={pl.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: '#2D1B4E' }} onPress={() => addSongToPlaylist(pl.id)}>
                  <Image source={{ uri: pl.cover }} style={{ width: 40, height: 40, borderRadius: 8 }} />
                  <View style={{ flex: 1, marginLeft: 10 }}><Text style={{ color: '#FFF', fontWeight: '600' }}>{pl.name}</Text><Text style={{ color: '#9CA3AF', fontSize: 11 }}>{pl.songs.length} songs</Text></View>
                  <Ionicons name="add" size={22} color="#C084FC" />
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#374151', alignSelf: 'flex-end', marginTop: 12 }]} onPress={() => setSongToAdd(null)}><Text style={{ color: '#FFF', fontWeight: '600' }}>Close</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showCreatePlaylist} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Create Playlist</Text>
            <TextInput style={styles.modalInput} placeholder="Playlist name..." placeholderTextColor="#6B7280" value={newPlaylistName} onChangeText={setNewPlaylistName} />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#374151' }]} onPress={() => setShowCreatePlaylist(false)}><Text style={{ color: '#FFF' }}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#9333EA' }]} onPress={createNewPlaylist}><Text style={{ color: '#FFF', fontWeight: 'bold' }}>Create</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showSpotifyModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Auto-Sync Spotify Playlist</Text>
            <Text style={styles.modalDesc}>Public playlist link ekbar paste korlei auto-sync on hoye jabe:</Text>
            <TextInput style={styles.modalInput} placeholder="https://open.spotify.com/playlist/..." placeholderTextColor="#6B7280" value={spotifyUrl} onChangeText={setSpotifyUrl} autoCapitalize="none" />
            {importingSpotify ? (
              <View style={{ alignItems: 'center', marginVertical: 12 }}><ActivityIndicator size="large" color="#22C55E" /><Text style={{ color: '#D1D5DB', marginTop: 8, fontSize: 12 }}>{importProgress}</Text></View>
            ) : (
              <View style={styles.modalBtnRow}>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#374151' }]} onPress={() => setShowSpotifyModal(false)}><Text style={{ color: '#FFF', fontWeight: '600' }}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#22C55E' }]} onPress={importSpotifyPlaylist}><Text style={{ color: '#000', fontWeight: 'bold' }}>Sync Now</Text></TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={showEqualizer} animationType="slide">
        <SafeAreaView style={styles.container}>
          <View style={styles.topHeader}>
            <TouchableOpacity onPress={() => setShowEqualizer(false)}><Ionicons name="arrow-back" size={26} color="#FFF" /></TouchableOpacity>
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
                }}><Text style={{ color: '#FFF', fontSize: 12 }}>{p}</Text></TouchableOpacity>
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
