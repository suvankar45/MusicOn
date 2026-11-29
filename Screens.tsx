import React from 'react';
import { Text, View, TextInput, FlatList, ScrollView, TouchableOpacity, Image, ActivityIndicator, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './styles';
import { Song, CustomPlaylist } from './api';

const HOME_CATEGORIES = ['All', 'Old Classics', 'Hindi', 'Bengali', 'English', 'Punjabi', 'South', 'Bihari', 'Phonk'];

const SEARCH_FILTERS: { key: 'all' | 'song' | 'artist' | 'album' | 'lyricist'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'song', label: 'Songs' },
  { key: 'artist', label: 'Singer / Artist' },
  { key: 'album', label: 'Movie / Album' },
  { key: 'lyricist', label: 'Lyricist' },
];

const QUICK_DISCOVER = [
  { name: 'Golden Era Hindi (Kishore, Lata, Rafi)', q: 'Kishore Kumar Lata Mangeshkar Old Hits' },
  { name: 'Bengali Swarnajug (Hemanta, Manna Dey)', q: 'Hemanta Mukherjee Manna Dey Old Hits' },
  { name: 'Top 50 Global & India Hits', q: 'Top 50 India Global Hits' },
  { name: 'English 80s & 90s Retro Classics', q: '80s 90s English Classic Hits' },
  { name: 'Arijit Singh Hits', q: 'Arijit Singh Best Songs' },
  { name: 'Trending Phonk', q: 'Trending Phonk Bass' },
  { name: 'Punjabi & Pakistani Hits', q: 'Punjabi Coke Studio Hits' },
  { name: 'South Indian Blockbusters', q: 'Tamil Telugu Hit Songs' },
  { name: 'Bihari & Bhojpuri Hits', q: 'Bhojpuri Hit Songs' },
];

export function HomeTab({ setActiveTab, setShowSpotifyModal, homeCategory, loadCategoryFeed, homeSections, playSong, loading, renderSongRow }: any) {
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

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, marginBottom: 12 }}>
        {HOME_CATEGORIES.map((cat) => {
          const active = homeCategory === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => loadCategoryFeed(cat)}
              style={{
                backgroundColor: active ? '#9333EA' : '#1A132B',
                paddingHorizontal: 14,
                paddingVertical: 7,
                borderRadius: 20,
                marginRight: 8,
                borderWidth: 1,
                borderColor: active ? '#C084FC' : '#2D1B4E',
              }}
            >
              <Text style={{ color: '#FFF', fontWeight: active ? 'bold' : '500', fontSize: 13 }}>{cat}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.heroCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroGreet}>{homeCategory === 'Old Classics' ? 'Golden Era & Retro' : 'Top 50 & Latest Charts'}</Text>
          <Text style={styles.heroTitle}>Play {homeCategory === 'All' ? 'All Languages' : homeCategory}{'\n'}Evergreen & Hits</Text>
          <TouchableOpacity style={styles.heroPlayBtn} onPress={() => homeSections[0]?.songs?.length > 0 && playSong(homeSections[0].songs[0], homeSections[0].songs)}>
            <Ionicons name="play" size={18} color="#FFF" /><Text style={styles.heroPlayText}>Play Now</Text>
          </TouchableOpacity>
        </View>
        <Image source={{ uri: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400' }} style={styles.heroImage} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#A855F7" style={{ marginVertical: 40 }} />
      ) : (
        homeSections.map((section: { title: string; songs: Song[] }, idx: number) => (
          <View key={idx}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <TouchableOpacity onPress={() => section.songs.length > 0 && playSong(section.songs[0], section.songs)}>
                <Text style={styles.seeAll}>Play All</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 16 }}>
              {section.songs.slice(0, 12).map((song: Song) => (
                <TouchableOpacity key={song.id} style={styles.trendingCard} onPress={() => playSong(song, section.songs)}>
                  <Image source={{ uri: song.image }} style={styles.trendingImg} />
                  <Text style={styles.trendingTitle} numberOfLines={1}>{song.title}</Text>
                  <Text style={styles.trendingSub} numberOfLines={1}>{song.artist}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {(idx === 0 || section.title.includes('Old Classics')) && section.songs.slice(0, 8).map((s: Song) => renderSongRow(s, section.songs))}
          </View>
        ))
      )}
    </ScrollView>
  );
}

export function SearchTab({ searchQuery, setSearchQuery, searchFilter, setSearchFilter, handleSearch, loading, searchResults, renderSongRow }: any) {
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topHeader}><Text style={styles.pageTitle}>Search</Text></View>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={20} color="#9CA3AF" />
        <TextInput
          style={styles.searchInput}
          placeholder="Song, singer, movie, album, lyricist..."
          placeholderTextColor="#9CA3AF"
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={() => handleSearch(searchQuery, searchFilter)}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => handleSearch(searchQuery, searchFilter)}>
            <Text style={styles.goText}>Go</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={{ height: 42 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
          {SEARCH_FILTERS.map((f) => {
            const active = searchFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => {
                  setSearchFilter(f.key);
                  if (searchQuery.trim()) handleSearch(searchQuery, f.key);
                }}
                style={{
                  backgroundColor: active ? '#EC4899' : '#1A132B',
                  paddingHorizontal: 13,
                  paddingVertical: 6,
                  borderRadius: 16,
                  marginRight: 8,
                  height: 32,
                }}
              >
                <Text style={{ color: '#FFF', fontSize: 12, fontWeight: active ? 'bold' : '500' }}>{f.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#A855F7" style={{ marginTop: 30 }} />
      ) : searchResults.length > 0 ? (
        <FlatList data={searchResults} keyExtractor={(item: Song) => item.id} renderItem={({ item }) => renderSongRow(item, searchResults)} contentContainerStyle={{ paddingBottom: 140 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Text style={styles.sectionTitle}>Old Classics & Trending Charts</Text>
          {QUICK_DISCOVER.map((item, i) => (
            <TouchableOpacity key={i} style={styles.popularRow} onPress={() => handleSearch(item.q, 'all')}>
              <Ionicons name="musical-notes" size={22} color="#C084FC" />
              <Text style={styles.popularName}>{item.name}</Text>
              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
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
        <Text style={styles.tagline}>Your Music. Your Playlist. Your Freedom.</Text><Text style={styles.versionTag}>Version 2.2.0 - Ad-Free</Text>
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
