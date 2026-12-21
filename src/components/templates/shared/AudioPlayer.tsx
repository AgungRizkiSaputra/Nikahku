'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Music, X } from 'lucide-react';

interface AudioPlayerProps {
  musicUrl?: string;
  autoPlay?: boolean;
}

function getSpotifyEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist)\/([a-zA-Z0-9]+)/);
  if (!match) return null;
  return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&autoplay=1`;
}

export default function AudioPlayer({ musicUrl, autoPlay = false }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [spotifyOpen, setSpotifyOpen] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const spotifyEmbed = getSpotifyEmbedUrl(musicUrl);

  // Fallback romantic piano audio if musicUrl is empty
  const defaultAudio = 'https://cdn.pixabay.com/download/audio/2022/05/16/audio_c89b2db975.mp3';
  const audioSrc = musicUrl || defaultAudio;

  useEffect(() => {
    if (spotifyEmbed || !audioRef.current) return;
    const el = audioRef.current;
    el.load();
    if (!autoPlay) return;

    const tryPlay = () => {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
        });
    };

    tryPlay();

    const onFirstInteraction = () => {
      if (el.paused) {
        tryPlay();
      }
      window.removeEventListener('pointerdown', onFirstInteraction);
    };
    window.addEventListener('pointerdown', onFirstInteraction, { once: true });
    return () => window.removeEventListener('pointerdown', onFirstInteraction);
  }, [autoPlay, spotifyEmbed, audioSrc]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.log('Audio playback prevented:', err));
    }
  };

  if (spotifyEmbed) {
    return (
      <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
        {spotifyOpen ? (
          <div className="bg-[#1A1714] border border-[#2E2924] rounded-2xl p-2 shadow-2xl w-[280px] sm:w-[300px]">
            <div className="flex items-center justify-between px-2 pb-1.5 text-[10px] uppercase tracking-[0.16em] text-[#C49E65]">
              <span className="flex items-center gap-1.5 font-semibold">
                <Music className="w-3 h-3" />
                Spotify Audio
              </span>
              <button
                type="button"
                onClick={() => setSpotifyOpen(false)}
                aria-label="Sembunyikan pemutar Spotify"
                className="text-[#B8AFA3] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <iframe
              src={spotifyEmbed}
              width="100%"
              height="80"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-xl border-0"
              title="Spotify Wedding Music"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setSpotifyOpen(true)}
            aria-label="Buka Spotify Player"
            className="w-12 h-12 rounded-full bg-[#1A1714] border border-[#C49E65] text-[#C49E65] flex items-center justify-center shadow-xl hover:scale-105 transition cursor-pointer"
          >
            <Music className="w-5 h-5" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-40">
      <audio ref={audioRef} src={audioSrc} loop preload="auto" />
      <button
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause Musik' : 'Play Musik'}
        className={`w-12 h-12 rounded-full flex items-center justify-center text-white shadow-xl transition-all transform hover:scale-110 active:scale-95 cursor-pointer border ${
          isPlaying
            ? 'bg-amber-800 border-amber-600 animate-pulse-slow'
            : 'bg-stone-800 border-stone-600 opacity-80'
        }`}
      >
        {isPlaying ? (
          <div className="relative flex items-center justify-center">
            <Volume2 className="w-5 h-5 animate-bounce" />
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
            </span>
          </div>
        ) : (
          <VolumeX className="w-5 h-5 text-stone-300" />
        )}
      </button>
    </div>
  );
}
