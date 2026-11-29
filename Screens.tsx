import React from 'react';
import { Text, View, TextInput, FlatList, ScrollView, TouchableOpacity, Image, ActivityIndicator, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './styles';
import { Song, AlbumItem, CustomPlaylist } from './api';

const CATS = ['All', 'Old Classics', 'Hindi', 'Bengali', 'English', 'Punjabi', 'South', 'Bihari', 'Phonk'];
const MOODS = [
  { label: 'Romance', color: '#EC4899', q: 'Romantic Love Hits Hindi Bengali' },
  { label: 'Chill Lo-Fi', color: '#3B82F6', q: 'Chill Lofi Beats Study' },
  { label: 'Sad Hits', color: '#6366F1', q: 'Sad Soulful Songs Arijit' },
  { label: 'Party Dance', color: '#F59E0B', q: 'Bollywood Punjabi Party Hits' },
  { label: 'Gym Phonk', color: '#EF4444', q: 'Brazilian Phonk Workout' },
];
const FILTERS: { key: 'all' | 'song' | 'artist' | 'album' | 'lyricist'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'song', label: 'Songs' },
  { key: 'artist', label: 'Singer' },
  { key: 'album', label: 'Movie/Album' },
  { key: 'lyricist', label: 'Lyricist' },
];
const DISCOVER = [
  { name: 'New & Upcoming Releases', q: 'New Release Songs Hindi Bengali' },
  { name: 'Golden Era Hindi (Kishore, Lata, Rafi)', q: 'Kishore Kumar Lata Old Hits' },
  { name: 'Bengali Swarnajug (Hemanta, Manna Dey)', q: 'Hemanta Mukherjee Manna Dey Old Hits' },
  { name: 'Top 50 India & Global Hits', q: 'Top 50 India Global Hits' },
  { name: 'Trending Phonk & Drift', q: 'Trending Phonk Bass' },
];

export function HomeTab({ setActiveTab, setShowSpotifyModal, homeCategory, loadCategoryFeed, homeAlbums, openAlbum, homeSections, playSong, loading, renderSongRow, handleSearch }: any) {
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
      <View style={styles.topHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="headset" size={24} color="#C084FC" style={{ marginRight: 6 }} />
          <Text style={styles.brandText}>Music<Text style={{ color: '#EC4899' }}>On</Text></Text>
        </View>
        <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity onPress={() => setActiveTab('search')} style={styles.headerIconBtn}><Ionicons name="search" size={22} color="#FFF" /></TouchableOpacity>
          <TouchableOpacity onPress={() => setShowSpotifyModal(true)} style={styles.headerIconBtn}><Ionicons name="sync-circle-outline" size={24} color="#22C55E" /></TouchableOpacity>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, marginBottom: 12 }}>
        {CATS.map((cat) => (
          <TouchableOpacity key={cat} onPress={() => loadCategoryFeed(cat)} style={{ backgroundColor: homeCategory === cat ? '#9333EA' : '#1A132B', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: homeCategory === cat ? '#C084FC' : '#2D1B4E' }}>
            <Text style={{ color: '#FFF', fontWeight: homeCategory === cat ? 'bold' : '500', fontSize: 13 }}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.heroCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroGreet}>320kbps HD • Zero Ads</Text>
          <Text style={styles.heroTitle}>{homeCategory === 'All' ? 'All Languages' : homeCategory}{'\n'}Trending & Hits</Text>
          <TouchableOpacity style={styles.heroPlayBtn} onPress={() => homeSections[0]?.songs?.[0] && playSong(homeSections[0].songs[0], homeSections[0].songs)}>
            <Ionicons name="play" size={18} color="#FFF" /><Text style={styles.heroPlayText}>Play Now</Text>
          </TouchableOpacity>
        </View>
        <Image source={{ uri: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400' }} style={styles.heroImage} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 16, marginTop: 4 }}>
        {MOODS.map((m) => (
          <TouchableOpacity key={m.label} onPress={() => handleSearch(m.q)} style={{ backgroundColor: m.color, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, marginRight: 8 }}>
            <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 12 }}>{m.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading && homeSections.length === 0 ? <ActivityIndicator size="large" color="#A855F7" style={{ marginVertical: 40 }} /> : (
        <>
          {homeAlbums.map((g: any, i: number) => (
            <View key={`al_${i}`}>
              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{g.title}</Text></View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 16 }}>
                {g.albums.map((al: AlbumItem) => (
                  <TouchableOpacity key={al.id} style={styles.trendingCard} onPress={() => openAlbum(al)}>
                    <Image source={{ uri: al.image }} style={[styles.trendingImg, { borderWidth: 1, borderColor: '#7E22CE' }]} />
                    <Text style={styles.trendingTitle} numberOfLines={1}>{al.title}</Text>
                    <Text style={styles.trendingSub} numberOfLines={1}>{al.subtitle}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          ))}
          {homeSections.map((sec: any, idx: number) => (
            <View key={`sec_${idx}`}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{sec.title}</Text>
                <TouchableOpacity onPress={() => sec.songs[0] && playSong(sec.songs[0], sec.songs)}><Text style={styles.seeAll}>Play All</Text></TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 16 }}>
                {sec.songs.slice(0, 12).map((song: Song) => (
                  <TouchableOpacity key={song.id} style={styles.trendingCard} onPress={() => playSong(song, sec.songs)}>
                    <Image source={{ uri: song.image }} style={styles.trendingImg} />
                    <Text style={styles.trendingTitle} numberOfLines={1}>{song.title}</Text>
                    <Text style={styles.trendingSub} numberOfLines={1}>{song.artist}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              {idx === 0 && sec.songs.slice(0, 8).map((s: Song) => renderSongRow(s, sec.songs))}
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

export function SearchTab({ searchQuery, setSearchQuery, suggestions, playSong, searchFilter, setSearchFilter, handleSearch, loading, searchResults, renderSongRow }: any) {
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topHeader}><Text style={styles.pageTitle}>Search</Text></View>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={20} color="#9CA3AF" />
        <TextInput style={styles.searchInput} placeholder="Song, singer, movie, album, lyricist..." placeholderTextColor="#9CA3AF" value={searchQuery} onChangeText={setSearchQuery} onSubmitEditing={() => handleSearch(searchQuery, searchFilter)} returnKeyType="search" />
        {searchQuery.length > 0 && <TouchableOpacity onPress={() => handleSearch(searchQuery, searchFilter)}><Text style={styles.goText}>Go</Text></TouchableOpacity>}
      </View>

      <View style={{ height: 40 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
          {FILTERS.map((f) => (
            <TouchableOpacity key={f.key} onPress={() => { setSearchFilter(f.key); if (searchQuery.trim()) handleSearch(searchQuery, f.key); }} style={{ backgroundColor: searchFilter === f.key ? '#EC4899' : '#1A132B', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginRight: 8, height: 30 }}>
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: searchFilter === f.key ? 'bold' : '500' }}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {suggestions.length > 0 && (
        <View style={{ backgroundColor: '#160E26', marginHorizontal: 16, borderRadius: 12, padding: 8, borderWidth: 1, borderColor: '#3B2667', marginBottom: 8 }}>
          {suggestions.map((sg: any, i: number) => (
            <TouchableOpacity key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 6, borderBottomWidth: 0.5, borderBottomColor: '#23173D' }} onPress={() => (sg.song ? playSong(sg.song, [sg.song]) : handleSearch(sg.text, searchFilter))}>
              <Ionicons name="play-circle" size={18} color="#22C55E" />
              <Text style={{ color: '#FFF', flex: 1, marginLeft: 10, fontSize: 13 }} numberOfLines={1}>{sg.text}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {loading ? <ActivityIndicator size="large" color="#A855F7" style={{ marginTop: 30 }} /> : searchResults.length > 0 ? (
        <FlatList data={searchResults} keyExtractor={(it: Song) => it.id} renderItem={({ item }) => renderSongRow(item, searchResults)} contentContainerStyle={{ paddingBottom: 140 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Text style={styles.sectionTitle}>Discover New & Evergreen</Text>
          {DISCOVER.map((item, i) => (
            <TouchableOpacity key={i} style={styles.popularRow} onPress={() => handleSearch(item.q, 'all')}>
              <Ionicons name="musical-notes" size={22} color="#C084FC" /><Text style={styles.popularName}>{item.name}</Text><Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

export function LibraryTab({ setShowSpotifyModal, setShowCreatePlaylist, setSelectedPlaylist, likedSongs, historySongs, customPlaylists, isAutoSyncing, onSyncNow, syncedCount }: any) {
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
      <View style={styles.topHeader}>
        <Text style={styles.pageTitle}>Your Library</Text>
        <View style={{ flexDirection: 'row' }}>
          {syncedCount > 0 && <TouchableOpacity style={[styles.spotifyBtn, { backgroundColor: '#3B82F6', marginRight: 6 }]} onPress={onSyncNow}><Ionicons name="sync" size={16} color="#FFF" /><Text style={[styles.spotifyBtnText, { color: '#FFF' }]}>{isAutoSyncing ? '...' : 'Sync'}</Text></TouchableOpacity>}
          <TouchableOpacity style={[styles.spotifyBtn, { backgroundColor: '#9333EA', marginRight: 6 }]} onPress={() => setShowCreatePlaylist(true)}><Ionicons name="add" size={18} color="#FFF" /><Text style={[styles.spotifyBtnText, { color: '#FFF' }]}>New</Text></TouchableOpacity>
          <TouchableOpacity style={styles.spotifyBtn} onPress={() => setShowSpotifyModal(true)}><Ionicons name="cloud-download" size={16} color="#000" /><Text style={styles.spotifyBtnText}>Link</Text></TouchableOpacity>
        </View>
      </View>
      <TouchableOpacity style={styles.libraryCard} onPress={() => setSelectedPlaylist({ id: 'liked', name: 'Liked Songs', cover: '', songs: likedSongs })}>
        <View style={styles.likedIconBox}><Ionicons name="heart" size={28} color="#FFF" /></View>
        <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.libTitle}>Liked Songs</Text><Text style={styles.libSub}>{likedSongs.length} songs</Text></View>
      </TouchableOpacity>
      <TouchableOpacity style={styles.libraryCard} onPress={() => setSelectedPlaylist({ id: 'history', name: 'Recently Played', cover: '', songs: historySongs })}>
        <View style={[styles.likedIconBox, { backgroundColor: '#EC4899' }]}><Ionicons name="time" size={28} color="#FFF" /></View>
        <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.libTitle}>Listening History</Text><Text style={styles.libSub}>{historySongs.length} songs</Text></View>
      </TouchableOpacity>
      {customPlaylists.map((pl: CustomPlaylist) => (
        <TouchableOpacity key={pl.id} style={styles.libraryCard} onPress={() => setSelectedPlaylist(pl)}>
          <Image source={{ uri: pl.cover }} style={styles.libCover} />
          <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.libTitle}>{pl.name}</Text><Text style={styles.libSub}>{pl.songs.length} songs</Text></View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

export function DownloadsTab({ downloads, renderSongRow }: any) {
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topHeader}><Text style={styles.pageTitle}>Downloads</Text></View>
      <FlatList data={downloads} keyExtractor={(it: Song) => it.id} renderItem={({ item }) => renderSongRow(item, downloads, true)} contentContainerStyle={{ paddingBottom: 140 }} ListEmptyComponent={<Text style={styles.emptyCenter}>Kono gan offline download kora nei.</Text>} />
    </View>
  );
}

export function ProfileTab({ setShowEqualizer, eqPreset, setShowSpotifyModal, sleepMinutes, setSleepMinutes, audioQuality, setAudioQuality }: any) {
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
      <View style={styles.profileHero}>
        <View style={styles.logoCircle}><Ionicons name="headset" size={44} color="#EC4899" /></View>
        <Text style={styles.brandTextLarge}>Music<Text style={{ color: '#EC4899' }}>On</Text></Text>
        <Text style={styles.versionTag}>Version 3.3.0 - Clean Edition</Text>
      </View>
      <TouchableOpacity style={styles.settingItem} onPress={() => setAudioQuality(audioQuality === '320kbps' ? '160kbps' : audioQuality === '160kbps' ? '96kbps' : '320kbps')}>
        <Ionicons name="musical-notes" size={22} color="#EC4899" />
        <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.settingTitle}>Audio Quality</Text><Text style={styles.settingSub}>{audioQuality} (Tap to switch)</Text></View>
      </TouchableOpacity>
      <TouchableOpacity style={styles.settingItem} onPress={() => setShowEqualizer(true)}>
        <Ionicons name="options" size={22} color="#A855F7" />
        <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.settingTitle}>Equalizer ({eqPreset})</Text><Text style={styles.settingSub}>5-Band Sound Customizer</Text></View>
      </TouchableOpacity>
      <TouchableOpacity style={styles.settingItem} onPress={() => setSleepMinutes(!sleepMinutes ? 15 : sleepMinutes === 15 ? 30 : sleepMinutes === 30 ? 60 : null)}>
        <Ionicons name="moon" size={22} color="#3B82F6" />
        <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.settingTitle}>Sleep Timer</Text><Text style={styles.settingSub}>{sleepMinutes ? `Stops in ${sleepMinutes} mins` : 'Off (Tap for 15m / 30m / 60m)'}</Text></View>
      </TouchableOpacity>
      <TouchableOpacity style={styles.settingItem} onPress={() => setShowSpotifyModal(true)}>
        <Ionicons name="sync-circle" size={22} color="#22C55E" />
        <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.settingTitle}>Auto-Sync Playlist</Text><Text style={styles.settingSub}>Sync Spotify playlist automatically</Text></View>
      </TouchableOpacity>
      <TouchableOpacity style={styles.githubBtn} onPress={() => Linking.openURL('https://github.com/suvankar45/MusicOn')}>
        <Ionicons name="logo-github" size={22} color="#FFF" /><Text style={styles.githubBtnText}>Open Source on GitHub</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

export function PlayerBars({ currentSong, status, togglePlayPause, setShowFullPlayer, setShowQueueModal, activeTab, navigateTo }: any) {
  return (
    <>
      {currentSong && (
        <TouchableOpacity style={styles.miniPlayer} activeOpacity={0.9} onPress={() => setShowFullPlayer(true)}>
          <Image source={{ uri: currentSong.image }} style={styles.miniArt} />
          <View style={{ flex: 1, marginHorizontal: 10 }}>
            <Text style={styles.miniTitle} numberOfLines={1}>{currentSong.title}</Text>
            <Text style={styles.miniArtist} numberOfLines={1}>{currentSong.artist}</Text>
          </View>
          <TouchableOpacity onPress={() => setShowQueueModal(true)} style={{ padding: 6 }}><Ionicons name="list" size={22} color="#C084FC" /></TouchableOpacity>
          <TouchableOpacity onPress={togglePlayPause} style={styles.miniPlayBtn}><Ionicons name={status.playing ? 'pause' : 'play'} size={22} color="#FFF" /></TouchableOpacity>
        </TouchableOpacity>
      )}
      <View style={styles.bottomNav}>
        {[
          { key: 'home', label: 'Home', icon: 'home' },
          { key: 'search', label: 'Search', icon: 'search' },
          { key: 'library', label: 'Library', icon: 'library' },
          { key: 'downloads', label: 'Offline', icon: 'arrow-down-circle' },
          { key: 'profile', label: 'Profile', icon: 'person' },
        ].map((tab: any) => (
          <TouchableOpacity key={tab.key} style={styles.navItem} onPress={() => navigateTo(tab.key)}>
            <Ionicons name={activeTab === tab.key ? tab.icon : `${tab.icon}-outline`} size={22} color={activeTab === tab.key ? '#C084FC' : '#9CA3AF'} />
            <Text style={[styles.navText, activeTab === tab.key && { color: '#C084FC', fontWeight: '700' }]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </>
  );
}
