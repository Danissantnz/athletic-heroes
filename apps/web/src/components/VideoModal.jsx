import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Loader2, AlertTriangle, Play } from 'lucide-react';
import { resolveYouTubeEmbedUrl } from '@/lib/youtube-videos';

const VideoModal = ({ isOpen, onClose, title, videoUrl, posterUrl }) => {
  const [videoState, setVideoState] = useState('loading');
  const [showPlayButton, setShowPlayButton] = useState(false);
  const [useFallback, setUseFallback] = useState(false);
  const videoRef = useRef(null);

  // YouTube is the preferred source when a mapping exists for this title (or
  // the videoUrl itself is a YouTube link). The hosted MP4 is used as a fallback
  // if the YouTube embed fails to load, or when no YouTube source is available.
  const youTubeEmbedUrl = resolveYouTubeEmbedUrl(title, videoUrl);
  const usingYouTube = !!youTubeEmbedUrl && !useFallback;

  useEffect(() => {
    if (isOpen) {
      setVideoState('loading');
      setShowPlayButton(false);
      setUseFallback(false);
    }
  }, [isOpen, videoUrl, title, youTubeEmbedUrl]);

  const playVideo = async () => {
    if (videoRef.current) {
      try {
        await videoRef.current.play();
        setShowPlayButton(false);
      } catch (error) {
        console.warn("Autoplay was prevented:", error);
        setShowPlayButton(true);
      }
    }
  };

  useEffect(() => {
    const videoElement = videoRef.current;
    if (isOpen && videoElement && !usingYouTube) {
      const handleCanPlay = async () => {
        setVideoState('ready');
        await playVideo();
      };
  
      videoElement.addEventListener('canplay', handleCanPlay);
  
      return () => {
        if (videoElement) {
          videoElement.removeEventListener('canplay', handleCanPlay);
        }
      };
    }
  }, [isOpen, videoUrl, usingYouTube]);


  useEffect(() => {
    const videoElement = videoRef.current;
    if (videoElement && !usingYouTube) {
      const lastVolume = localStorage.getItem('videoPlayerVolume');
      if (lastVolume) {
        videoElement.volume = parseFloat(lastVolume);
      }
      videoElement.muted = lastVolume === null || parseFloat(lastVolume) === 0;

      const handleVolumeChange = () => {
        const currentVolume = videoElement.volume;
        const isMuted = videoElement.muted;
        localStorage.setItem('videoPlayerVolume', currentVolume.toString());
        if (isMuted && currentVolume > 0) {
            videoElement.muted = false;
        }
      };

      videoElement.addEventListener('volumechange', handleVolumeChange);

      return () => {
        if (videoElement) {
          videoElement.removeEventListener('volumechange', handleVolumeChange);
        }
      };
    }
  }, [videoRef, isOpen, usingYouTube]);

  const modalVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1 },
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <AnimatePresence>
        {isOpen && (
          <DialogContent 
            className="max-w-3xl w-full p-0 bg-slate-900/90 backdrop-blur-sm text-white"
            onOpenAutoFocus={(e) => e.preventDefault()}
          >
            <motion.div
              initial="hidden"
              animate="visible"
              exit="hidden"
              variants={modalVariants}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
            >
              <DialogHeader className="px-6 pt-6 pb-4">
                <DialogTitle className="text-2xl font-bold text-sky-300">{title}</DialogTitle>
                <div className="flex flex-col gap-1">
                  <DialogDescription className="text-slate-400">
                    Watch this short demo to learn the exercise.
                  </DialogDescription>
                  <span className="text-xs text-slate-500 font-medium">
                    For better video experience please use WiFi or 5G network
                  </span>
                </div>
              </DialogHeader>
              <div className="px-6 pb-6">
                <div className="aspect-w-16 aspect-h-9 bg-black rounded-[var(--frame-radius)] overflow-hidden relative flex items-center justify-center">
                  {(videoState === 'loading' || videoState === 'error') && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-sky-400 z-20 pointer-events-none">
                      {videoState === 'loading' ? (
                        <>
                          <Loader2 className="h-12 w-12 animate-spin" />
                          <p className="mt-4">Loading video...</p>
                        </>
                      ) : (
                        <div className="text-red-400 text-center">
                          <AlertTriangle className="h-12 w-12 mx-auto" />
                          <p className="mt-4">Could not load video.</p>
                        </div>
                      )}
                    </div>
                  )}

                  {usingYouTube ? (
                    <div className="absolute inset-0 w-full h-full">
                      <iframe
                        key={youTubeEmbedUrl}
                        src={youTubeEmbedUrl}
                        title={title}
                        className={`w-full h-full transition-opacity duration-500 ${videoState === 'ready' ? 'opacity-100' : 'opacity-0'}`}
                        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        onLoad={() => setVideoState('ready')}
                        onError={() => {
                          // YouTube embed failed — fall back to hosted MP4.
                          setUseFallback(true);
                          setVideoState('loading');
                        }}
                      />
                      {/* Safety net: manual fallback to the hosted video */}
                      {videoUrl && (
                        <button
                          onClick={() => {
                            setUseFallback(true);
                            setVideoState('loading');
                          }}
                          className="absolute bottom-2 right-2 z-30 text-[11px] text-slate-300/80 hover:text-white bg-black/40 hover:bg-black/60 transition-colors px-2 py-1 rounded-md"
                        >
                          Trouble playing? Use hosted video
                        </button>
                      )}
                    </div>
                  ) : (
                    <video
                      key={videoUrl}
                      ref={videoRef}
                      src={videoUrl}
                      poster={posterUrl}
                      controls
                      autoPlay
                      playsInline
                      muted
                      preload="auto"
                      className={`w-full h-full transition-opacity duration-500 ${videoState === 'ready' ? 'opacity-100' : 'opacity-0'}`}
                      onCanPlay={() => setVideoState('ready')}
                      onError={() => setVideoState('error')}
                      onPlay={() => setShowPlayButton(false)}
                      onPause={() => setShowPlayButton(true && videoRef.current?.paused)}
                    />
                  )}

                  {!usingYouTube && showPlayButton && videoState === 'ready' && (
                     <button
                        onClick={playVideo}
                        className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 text-white z-10"
                        aria-label="Play video"
                      >
                        <Play className="h-20 w-20 drop-shadow-lg" />
                      </button>
                  )}
                </div>
              </div>
            </motion.div>
          </DialogContent>
        )}
      </AnimatePresence>
    </Dialog>
  );
};

export default VideoModal;
