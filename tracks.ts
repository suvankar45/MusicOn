export type Track = {
  id: string; title: string; artist: string; genre: string; color: string;
  streamUrl?: string; downloadUrl?: string; license?: string;
  canStream: boolean; canDownload: boolean; source: string;
};

// Catalogue placeholders only. No copyrighted audio is bundled with this project.
// Real records must include verified source URLs and per-track license permissions.
export const TRACKS: Track[] = [
  { id:'sample-01', title:'Midnight Bloom', artist:'MusicOn Demo Artist', genre:'Chill', color:'#60458A', canStream:false, canDownload:false, source:'Demo catalogue' },
  { id:'sample-02', title:'Golden Horizon', artist:'MusicOn Demo Artist', genre:'Electronic', color:'#A66B42', canStream:false, canDownload:false, source:'Demo catalogue' },
  { id:'sample-03', title:'Quiet Streets', artist:'MusicOn Demo Artist', genre:'Ambient', color:'#3C7775', canStream:false, canDownload:false, source:'Demo catalogue' },
  { id:'sample-04', title:'After the Rain', artist:'MusicOn Demo Artist', genre:'Acoustic', color:'#49658E', canStream:false, canDownload:false, source:'Demo catalogue' },
  { id:'sample-05', title:'Neon Skies', artist:'MusicOn Demo Artist', genre:'Synthwave', color:'#8C477A', canStream:false, canDownload:false, source:'Demo catalogue' },
];
