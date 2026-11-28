import React, { useMemo, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, ScrollView, Pressable, StyleSheet, StatusBar } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { Search, Home, Compass, Library, Download, Heart, Play, Pause, SkipBack, SkipForward, ListMusic, Plus } from 'lucide-react-native';
import { TRACKS, Track } from './src/data/tracks';

const C = { bg:'#090A0F', panel:'#141620', panel2:'#1B1E2B', text:'#F6F7FB', muted:'#9297A8', accent:'#A78BFA', line:'#262A38' };

export default function App() {
  const [tab, setTab] = useState('Home');
  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState<Track>(TRACKS[0]);
  const [playing, setPlaying] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [playlist, setPlaylist] = useState<string[]>([]);
  const filtered = useMemo(() => TRACKS.filter(t => `${t.title} ${t.artist} ${t.genre}`.toLowerCase().includes(query.toLowerCase())), [query]);

  const choose = (track: Track) => { setCurrent(track); setPlaying(true); };
  const toggleSave = (id: string) => setSaved(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]);
  const addToPlaylist = (id: string) => setPlaylist(old => old.includes(id) ? old : [...old, id]);

  const sectionTitle = tab === 'Home' ? 'Made for your mood' : tab === 'Discover' ? 'Discover music' : tab === 'Library' ? 'Your library' : tab;
  const shown = tab === 'Library' ? TRACKS.filter(t => saved.includes(t.id) || playlist.includes(t.id)) : filtered;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      <ExpoStatusBar style="light" />
      <View style={s.header}>
        <View><Text style={s.brand}>Music<Text style={{color:C.accent}}>On</Text></Text><Text style={s.tag}>YOUR MUSIC. YOUR FREEDOM.</Text></View>
        <View style={s.avatar}><Text style={s.avatarText}>M</Text></View>
      </View>

      <View style={s.search}><Search color={C.muted} size={19}/><TextInput value={query} onChangeText={setQuery} placeholder="Search songs, artists, genres" placeholderTextColor={C.muted} style={s.searchInput}/></View>

      <ScrollView contentContainerStyle={s.content}>
        {tab === 'Home' && <View style={s.hero}>
          <Text style={s.eyebrow}>WELCOME TO MUSICON</Text>
          <Text style={s.heroTitle}>Music without{'\n'}boundaries.</Text>
          <Text style={s.heroSub}>Discover independent music you can enjoy freely.</Text>
          <Pressable style={s.heroButton} onPress={() => setTab('Discover')}><Text style={s.heroButtonText}>Explore music  →</Text></Pressable>
        </View>}
        <View style={s.rowBetween}><Text style={s.section}>{sectionTitle}</Text><Text style={s.count}>{shown.length} TRACKS</Text></View>
        {shown.map(track => <View key={track.id} style={s.track}>
          <Pressable style={[s.art,{backgroundColor:track.color}]} onPress={() => choose(track)}><Text style={s.artLetter}>{track.title.slice(0,1)}</Text></Pressable>
          <Pressable style={s.trackInfo} onPress={() => choose(track)}><Text style={s.trackTitle} numberOfLines={1}>{track.title}</Text><Text style={s.trackArtist}>{track.artist} · {track.genre}</Text></Pressable>
          <Pressable onPress={() => toggleSave(track.id)} style={s.iconButton}><Heart size={18} color={saved.includes(track.id) ? C.accent : C.muted} fill={saved.includes(track.id) ? C.accent : 'transparent'}/></Pressable>
          <Pressable onPress={() => addToPlaylist(track.id)} style={s.iconButton}><Plus size={19} color={C.muted}/></Pressable>
          <Pressable onPress={() => choose(track)} style={s.playSmall}><Play size={15} color={C.text} fill={C.text}/></Pressable>
        </View>)}
        <View style={s.notice}><Text style={s.noticeTitle}>Music licensing matters</Text><Text style={s.noticeText}>This starter includes sample catalogue entries only. Real tracks will appear after we connect licensed music sources and verify each track's streaming and download permissions.</Text></View>
      </ScrollView>

      <View style={s.player}>
        <View style={[s.miniArt,{backgroundColor:current.color}]}><Text style={s.artLetter}>{current.title.slice(0,1)}</Text></View>
        <View style={{flex:1}}><Text style={s.nowTitle} numberOfLines={1}>{current.title}</Text><Text style={s.nowArtist}>{current.artist}</Text></View>
        <Pressable onPress={() => setPlaying(!playing)} style={s.mainPlay}>{playing ? <Pause size={19} color={C.bg} fill={C.bg}/> : <Play size={19} color={C.bg} fill={C.bg}/>}</Pressable>
        <Pressable onPress={() => choose(TRACKS[(TRACKS.findIndex(t=>t.id===current.id)+1)%TRACKS.length])} style={s.iconButton}><SkipForward color={C.text}/></Pressable>
      </View>

      <View style={s.nav}>
        {[['Home',Home],['Discover',Compass],['Library',Library],['Downloads',Download]].map(([label,Icon]: any) => <Pressable key={label} onPress={() => setTab(label)} style={s.navItem}><Icon size={20} color={tab===label?C.accent:C.muted}/><Text style={[s.navText,{color:tab===label?C.accent:C.muted}]}>{label}</Text></Pressable>)}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
 safe:{flex:1,backgroundColor:C.bg}, header:{paddingHorizontal:20,paddingTop:12,paddingBottom:16,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
 brand:{color:C.text,fontSize:29,fontWeight:'900',letterSpacing:-1},tag:{color:C.muted,fontSize:9,letterSpacing:2,marginTop:2},avatar:{width:38,height:38,borderRadius:19,backgroundColor:C.panel2,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:C.line},avatarText:{color:C.accent,fontWeight:'800'},
 search:{marginHorizontal:18,marginBottom:14,backgroundColor:C.panel,borderRadius:14,paddingHorizontal:14,height:48,flexDirection:'row',alignItems:'center',gap:10,borderWidth:1,borderColor:C.line},searchInput:{flex:1,color:C.text,fontSize:14},
 content:{paddingHorizontal:18,paddingBottom:18},hero:{backgroundColor:'#211B35',borderRadius:22,padding:20,marginBottom:24,borderWidth:1,borderColor:'#3B3156'},eyebrow:{color:'#C4B5FD',fontSize:10,fontWeight:'800',letterSpacing:2},heroTitle:{color:C.text,fontSize:34,fontWeight:'900',lineHeight:39,marginTop:12},heroSub:{color:'#C5C0D2',fontSize:13,marginTop:8,lineHeight:19},heroButton:{alignSelf:'flex-start',backgroundColor:C.accent,borderRadius:20,paddingHorizontal:16,paddingVertical:10,marginTop:16},heroButtonText:{color:C.bg,fontWeight:'800',fontSize:12},
 rowBetween:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12},section:{color:C.text,fontSize:19,fontWeight:'800'},count:{color:C.muted,fontSize:9,letterSpacing:1.2},
 track:{flexDirection:'row',alignItems:'center',paddingVertical:9,gap:10},art:{width:48,height:48,borderRadius:12,alignItems:'center',justifyContent:'center'},artLetter:{fontSize:21,fontWeight:'900',color:'#FFFFFF'},trackInfo:{flex:1},trackTitle:{color:C.text,fontSize:13,fontWeight:'700'},trackArtist:{color:C.muted,fontSize:11,marginTop:4},iconButton:{padding:7},playSmall:{width:30,height:30,borderRadius:15,backgroundColor:C.panel2,alignItems:'center',justifyContent:'center'},
 notice:{backgroundColor:C.panel,borderRadius:14,padding:14,marginTop:22,borderWidth:1,borderColor:C.line},noticeTitle:{color:C.accent,fontSize:12,fontWeight:'800'},noticeText:{color:C.muted,fontSize:11,lineHeight:17,marginTop:5},
 player:{height:66,backgroundColor:'#1B1D2A',borderTopWidth:1,borderTopColor:C.line,paddingHorizontal:14,flexDirection:'row',alignItems:'center',gap:10},miniArt:{width:40,height:40,borderRadius:9,alignItems:'center',justifyContent:'center'},nowTitle:{color:C.text,fontWeight:'700',fontSize:12},nowArtist:{color:C.muted,fontSize:10,marginTop:3},mainPlay:{width:34,height:34,borderRadius:17,backgroundColor:C.accent,alignItems:'center',justifyContent:'center'},
 nav:{height:62,backgroundColor:C.bg,borderTopWidth:1,borderTopColor:C.line,flexDirection:'row',justifyContent:'space-around',alignItems:'center'},navItem:{alignItems:'center',gap:4,flex:1},navText:{fontSize:9,fontWeight:'600'}
});
