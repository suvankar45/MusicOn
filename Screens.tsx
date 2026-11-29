import React from 'react';
import { Text, View, TextInput, FlatList, ScrollView, TouchableOpacity, Image, ActivityIndicator, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './styles';
import { Song, CustomPlaylist } from './api';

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

export function HomeTab({ setActiveTab, setShowSpotifyModal, trendingSongs, playSong, loading, handleSearch, renderSongRow }: any) {
  return (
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
          {trendingSongs.slice(0, 8).map((song: Song) => (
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
      {trendingSongs.map((s: Song) => renderSongRow(s, trendingSongs))}
    </ScrollView>
  );
}

export function SearchTab({ searchQuery, setSearchQuery, handleSearch, loading, searchResults, renderSongRow }: any) {
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topHeader}><Text style={styles.pageTitle}>Search</Text></View>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={20} color="#9CA3AF" />
        <TextInput style={styles.searchInput} placeholder="Search songs, artists, albums..." placeholderTextColor="#9CA3AF" value={searchQuery} onChangeText={setSearchQuery} onSubmitEditing={() => handleSearch(searchQuery)} returnKeyType="search" />
        {searchQuery.length > 0 && <TouchableOpacity onPress={() => handleSearch(searchQuery)}><Text style={styles.goText}>Go</Text></TouchableOpacity>}
      </View>
      {loading ? <ActivityIndicator size="large" color="#A855F7" style={{ marginTop: 30 }} /> : searchResults.length > 0 ? (
        <FlatList data={searchResults} keyExtractor={(item: Song) => item.id} renderItem={({ item }) => renderSongRow(item, searchResults)} contentContainerStyle={{ paddingBottom: 140 }} />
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
  );
}

export function LibraryTab({ setShowSpotifyModal, setShowCreatePlaylist, setSelectedPlaylist, likedSongs, customPlaylists }: any) {
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
      <View style={styles.topHeader}>
        <Text style={styles.pageTitle}>Your Library</Text>
        <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity style={[styles.spotifyBtn, { backgroundColor: '#9333EA', marginRight: 8 }]} onPress={() => setShowCreatePlaylist(true)}>
            <Ionicons name="add" size={18} color="#FFF" /><Text style={[styles.spotifyBtnText, { color: '#FFF' }]}>New</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.spotifyBtn} onPress={() => setShowSpotifyModal(true)}>
            <Ionicons name="cloud-download" size={16} color="#000" /><Text style={styles.spotifyBtnText}>Spotify</Text>
          </TouchableOpacity>
        </View>
      </View>
      <TouchableOpacity style={styles.libraryCard} onPress={() => setSelectedPlaylist({ id: 'liked', name: 'Liked Songs', cover: '', songs: likedSongs })}>
        <View style={styles.likedIconBox}><Ionicons name="heart" size={28} color="#FFF" /></View>
        <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.libTitle}>Liked Songs</Text><Text style={styles.libSub}>{likedSongs.length} songs</Text></View>
        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
      </TouchableOpacity>
      {customPlaylists.map((pl: CustomPlaylist) => (
        <TouchableOpacity key={pl.id} style={styles.libraryCard} onPress={() => setSelectedPlaylist(pl)}>
          <Image source={{ uri: pl.cover }} style={styles.libCover} />
          <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.libTitle}>{pl.name}</Text><Text style={styles.libSub}>{pl.songs.length} songs</Text></View>
          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

export function DownloadsTab({ downloads, renderSongRow }: any) {
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topHeader}><Text style={styles.pageTitle}>Downloads</Text></View>
      <View style={styles.downloadBanner}>
        <View style={styles.dlBadge}><Ionicons name="arrow-down" size={26} color="#FFF" /></View>
        <Text style={styles.dlHeading}>Your downloads (Offline)</Text><Text style={styles.dlSub}>{downloads.length} songs saved without internet</Text>
      </View>
      <FlatList data={downloads} keyExtractor={(item: Song) => item.id} renderItem={({ item }) => renderSongRow(item, downloads, true)} contentContainerStyle={{ paddingBottom: 140 }} ListEmptyComponent={<Text style={styles.emptyCenter}>Kono gan offline download kora nei.</Text>} />
    </View>
  );
}

export function ProfileTab({ setShowEqualizer, eqPreset, setShowSpotifyModal }: any) {
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
      <View style={styles.profileHero}>
        <View style={styles.logoCircle}><Ionicons name="headset" size={44} color="#EC4899" /></View>
        <Text style={styles.brandTextLarge}>Music<Text style={{ color: '#EC4899' }}>On</Text></Text>
        <Text style={styles.tagline}>Your Music. Your Playlist. Your Freedom.</Text><Text style={styles.versionTag}>Version 2.1.0 - Ad-Free</Text>
      </View>
      <TouchableOpacity style={styles.settingItem} onPress={() => setShowEqualizer(true)}>
        <Ionicons name="options" size={22} color="#A855F7" />
        <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.settingTitle}>Equalizer & Playback</Text><Text style={styles.settingSub}>5-Band Audio Equalizer ({eqPreset})</Text></View>
        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
      </TouchableOpacity>
      <TouchableOpacity style={styles.settingItem} onPress={() => setShowSpotifyModal(true)}>
        <Ionicons name="cloud-download" size={22} color="#22C55E" />
        <View style={{ flex: 1, marginLeft: 14 }}><Text style={styles.settingTitle}>Spotify Library Sync</Text><Text style={styles.settingSub}>Import 200+ songs from Spotify</Text></View>
        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
      </TouchableOpacity>
      <TouchableOpacity style={styles.githubBtn} onPress={() => Linking.openURL('https://github.com/suvankar45/MusicOn')}>
        <Ionicons name="logo-github" size={22} color="#FFF" /><Text style={styles.githubBtnText}>Open Source on GitHub</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
