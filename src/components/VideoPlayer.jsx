import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { embedUrl } from '../lib/format.js';
import { Play } from './Icons.jsx';

const VideoContext = createContext(() => {});
/** const play = useVideo(); play({ title, videoUrl, subtitle }) */
export const useVideo = () => useContext(VideoContext);

export function VideoProvider({ children }) {
  const [video, setVideo] = useState(null);
  const ref = useRef(null);
  const play = useCallback(v => setVideo(v), []);
  useEffect(() => {
    const d = ref.current;
    if (video && !d.open) d.showModal();
    if (!video && d.open) d.close();
  }, [video]);
  const src = video && embedUrl(video.videoUrl);
  return (
    <VideoContext.Provider value={play}>
      {children}
      <dialog ref={ref} className="app-dialog video-modal" id="videoModal" aria-label={video?.title || 'Video'}
        onClose={() => setVideo(null)} onClick={e => { if (e.target === ref.current) setVideo(null); }}>
        <div className="dialog-card video-card-wrapper">
          <button className="dialog-close-btn video-close-btn" onClick={() => setVideo(null)} aria-label="Close video player">✕</button>
          <div className="video-player-container">
            {video && src && (
              <iframe className="video-embed" src={src} title={video.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            )}
            {video && !src && (
              <div className="simulated-video-screen">
                <div className="video-overlay-banner">
                  <h3 id="videoModalTitle">{video.title}</h3>
                  <span className="video-speaker-tag">{video.subtitle || 'PVS Ravindra Varma'}</span>
                </div>
                <div className="video-center-indicator"><Play size={48} /></div>
                <p className="video-soon">The recording will be published here soon.</p>
              </div>
            )}
          </div>
        </div>
      </dialog>
    </VideoContext.Provider>
  );
}
