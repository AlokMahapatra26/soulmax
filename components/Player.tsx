
import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Repeat, Shuffle, Volume2, Volume1, VolumeX, Download, Heart, Repeat1, ChevronDown, Timer, Loader2, Mic2, ListMusic, Maximize2, Minimize2, ListPlus } from 'lucide-react';
import { Track, RepeatMode } from '../types';
import { storageService } from '../services/storageService';
import { TrackList } from './TrackList';
import { Visualizer } from './Visualizer';
import {
    fetchLyricsWithCache,
    parseSyncedLyrics,
    getCurrentLyricIndex,
    LyricsResult,
    ParsedLyricLine
} from '../services/lyricsService';

interface PlayerProps {
    currentTrack: Track | null;
    isPlaying: boolean;
    onPlayPause: () => void;
    onNext: () => void;
    onPrev: () => void;
    isShuffling: boolean;
    repeatMode: RepeatMode;
    onToggleShuffle: () => void;
    onToggleRepeat: () => void;

    onArtistClick: (artistId: string | number) => void;
    onQualityClick: () => void;
    onDownload: () => void;

    // Settings Props
    accentColor: string;
    showVisualizer: boolean;
    showStats: boolean;
    sleepTimer: number | null;
    setSleepTimer: (m: number | null) => void;
    highPerformanceMode: boolean;
    disableGlow: boolean;

    // Sidebar Toggles
    showQueue: boolean;
    toggleQueue: () => void;
    showLyrics: boolean;
    toggleLyrics: () => void;

    // Queue Data
    queue: Track[];
    onPlayTrack: (track: Track) => void;
    onProgressChange?: (progress: number) => void;
    onAddToPlaylist?: () => void;
    onToggleNav?: () => void;
    showMobileNav?: boolean;
}

const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs} `;
};

export const Player: React.FC<PlayerProps> = ({
    currentTrack, isPlaying, onPlayPause, onNext, onPrev,
    isShuffling, repeatMode, onToggleShuffle, onToggleRepeat,
    onArtistClick, onQualityClick, onDownload,
    accentColor, showVisualizer, showStats, sleepTimer, setSleepTimer, highPerformanceMode, disableGlow,
    showQueue, toggleQueue, showLyrics, toggleLyrics,
    queue, onPlayTrack, onProgressChange, onAddToPlaylist, onToggleNav, showMobileNav = true
}) => {
    const [progress, setProgress] = useState(0);
    const [volume, setVolume] = useState(0.5);
    const [duration, setDuration] = useState(0);
    const [isLiked, setIsLiked] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);
    const [isBuffering, setIsBuffering] = useState(false);

    // Lyrics State (for expanded view)
    const [lyrics, setLyrics] = useState<LyricsResult | null>(null);
    const [parsedLyrics, setParsedLyrics] = useState<ParsedLyricLine[]>([]);
    const [isLoadingLyrics, setIsLoadingLyrics] = useState(false);
    const [currentLyricIndex, setCurrentLyricIndex] = useState(-1);
    const prevLyricIndexRef = useRef(-1);
    const lyricsContainerRef = useRef<HTMLDivElement>(null);
    const lyricRefs = useRef<(HTMLParagraphElement | null)[]>([]);

    // Audio Ref
    const audioRef = useRef<HTMLAudioElement>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);

    // Sleep Timer Ref
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Fetch lyrics when track changes
    useEffect(() => {
        if (!currentTrack) {
            setLyrics(null);
            setParsedLyrics([]);
            return;
        }

        const loadLyrics = async () => {
            setIsLoadingLyrics(true);
            setLyrics(null);
            setParsedLyrics([]);

            try {
                const result = await fetchLyricsWithCache(
                    currentTrack.title,
                    currentTrack.artist.name,
                    currentTrack.album.title,
                    currentTrack.duration
                );

                if (result) {
                    setLyrics(result);
                    if (result.syncedLyrics) {
                        setParsedLyrics(parseSyncedLyrics(result.syncedLyrics));
                    }
                }
            } catch (err) {
                console.error('Failed to fetch lyrics:', err);
            } finally {
                setIsLoadingLyrics(false);
            }
        };

        loadLyrics();
    }, [currentTrack?.id]);

    // Update current lyric index based on playback time
    useEffect(() => {
        if (parsedLyrics.length > 0) {
            const index = getCurrentLyricIndex(parsedLyrics, progress);
            setCurrentLyricIndex(index);
        }
    }, [progress, parsedLyrics]);

    // Auto-scroll to current lyric in expanded view (only when index changes)
    useEffect(() => {
        if (isExpanded && showLyrics && currentLyricIndex >= 0 && currentLyricIndex !== prevLyricIndexRef.current) {
            prevLyricIndexRef.current = currentLyricIndex;
            const element = lyricRefs.current[currentLyricIndex];
            if (element && lyricsContainerRef.current) {
                // Use the container's scrollTop instead of scrollIntoView to prevent parent scroll
                const container = lyricsContainerRef.current;
                const elementTop = element.offsetTop - container.offsetTop;
                const scrollPosition = elementTop - container.clientHeight / 2 + element.clientHeight / 2;

                container.scrollTo({
                    top: scrollPosition,
                    behavior: 'smooth'
                });
            }
        }
    }, [currentLyricIndex, isExpanded, showLyrics]);

    useEffect(() => {
        if (currentTrack) {
            setIsLiked(storageService.isLiked(currentTrack.id));
        }
    }, [currentTrack]);

    // Handle Play/Pause from props
    useEffect(() => {
        if (audioRef.current) {
            if (isPlaying) {
                const playPromise = audioRef.current.play();
                if (playPromise !== undefined) {
                    playPromise.catch(error => {
                        console.error("Autoplay prevented or failed", error);
                    });
                }
            } else {
                audioRef.current.pause();
            }
        }
    }, [isPlaying, currentTrack]);

    // Initialize Audio Context for Visualizer
    useEffect(() => {
        // iOS detection to bypass Visualizer (AudioContext on iOS can be tricky with background audio)
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;

        if (!showVisualizer || !audioRef.current || audioContextRef.current || isIOS) return;

        try {
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
            const ctx = new AudioContext();
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;

            const source = ctx.createMediaElementSource(audioRef.current);
            source.connect(analyser);
            analyser.connect(ctx.destination);

            audioContextRef.current = ctx;
            analyserRef.current = analyser;
            sourceRef.current = source;
        } catch (e) {
            console.error("Audio Context Setup Failed", e);
        }

    }, [showVisualizer]);

    // Sleep Timer Logic
    useEffect(() => {
        if (timerRef.current) clearTimeout(timerRef.current);
        if (sleepTimer) {
            timerRef.current = setTimeout(() => {
                onPlayPause(); // Pause
                setSleepTimer(null); // Reset
            }, sleepTimer * 60 * 1000);
        }
    }, [sleepTimer]);

    // Media Session API Support
    useEffect(() => {
        if ('mediaSession' in navigator && currentTrack) {
            navigator.mediaSession.metadata = new MediaMetadata({
                title: currentTrack.title,
                artist: currentTrack.artist.name,
                album: currentTrack.album.title,
                artwork: [
                    { src: currentTrack.album.cover, sizes: '512x512', type: 'image/jpeg' }
                ]
            });

            navigator.mediaSession.setActionHandler('play', onPlayPause);
            navigator.mediaSession.setActionHandler('pause', onPlayPause);
            navigator.mediaSession.setActionHandler('previoustrack', onPrev);
            navigator.mediaSession.setActionHandler('nexttrack', onNext);
        }
    }, [currentTrack, onPlayPause, onPrev, onNext]);

    const handleTimeUpdate = () => {
        if (audioRef.current) {
            const currentTime = audioRef.current.currentTime;
            setProgress(currentTime);
            setDuration(audioRef.current.duration || 0);
            // Report progress to parent for synced lyrics
            onProgressChange?.(currentTime);
        }
    };

    const handleEnded = () => {
        onNext();
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const time = parseFloat(e.target.value);
        if (audioRef.current) {
            audioRef.current.currentTime = time;
            setProgress(time);
        }
    };

    const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const vol = parseFloat(e.target.value);
        setVolume(vol);
        if (audioRef.current) {
            audioRef.current.volume = vol;
        }
    };

    const toggleLike = () => {
        if (!currentTrack) return;
        storageService.toggleLikeSong(currentTrack);
        setIsLiked(!isLiked);
    };

    if (!currentTrack) return null;

    return (
        <>
            <audio
                ref={audioRef}
                src={currentTrack.streamUrl}
                onTimeUpdate={handleTimeUpdate}
                onEnded={handleEnded}
                onWaiting={() => setIsBuffering(true)}
                onPlaying={() => setIsBuffering(false)}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            />

            {/* Expanded Full Screen Player */}
            {isExpanded && (
                <div className="fixed inset-0 z-[60] bg-[#121212] overflow-y-auto animate-slide-up no-scrollbar">
                    {/* Background Glow */}
                    {!disableGlow && (
                        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden fixed">
                            <img src={currentTrack.album.cover} className="w-full h-full object-cover blur-3xl opacity-30 scale-110" />
                        </div>
                    )}

                    {/* Header */}
                    <div className="sticky top-0 z-30 flex justify-between items-center p-6 bg-gradient-to-b from-black/50 to-transparent">
                        <button onClick={() => setIsExpanded(false)} className="text-white p-2 rounded-full hover:bg-white/10"><ChevronDown /></button>
                        <div className="flex flex-col items-center">
                            <span className="text-xs font-bold tracking-widest uppercase text-white/60">Now Playing</span>
                            <span className="font-bold">{currentTrack.album.title}</span>
                        </div>
                        <button onClick={toggleLyrics} className={`p - 2 rounded - full hover: bg - white / 10 ${showLyrics ? 'text-green-500' : 'text-white/60'} `}><Mic2 /></button>
                    </div>

                    {showLyrics ? (
                        /* Full Screen Lyrics View */
                        <div className="relative z-10 flex flex-col items-center min-h-[calc(100vh-100px)]">
                            <div className="flex flex-col gap-2 py-8 text-center flex-shrink-0">
                                <h1 className="text-3xl font-bold">{currentTrack.title}</h1>
                                <h2 className="text-xl text-white/70">{currentTrack.artist.name}</h2>
                            </div>

                            {/* Lyrics Content - Scrollable Container */}
                            {isLoadingLyrics ? (
                                <div className="flex flex-col items-center gap-4 py-20 flex-1">
                                    <Loader2 size={40} className="animate-spin" style={{ color: accentColor }} />
                                    <span className="text-white/60">Fetching lyrics...</span>
                                </div>
                            ) : parsedLyrics.length > 0 ? (
                                // Synced Lyrics - Scrollable container
                                <div
                                    ref={lyricsContainerRef}
                                    className="flex-1 w-full max-w-xl overflow-y-auto px-8 pb-40 no-scrollbar"
                                    style={{ maxHeight: 'calc(100vh - 250px)' }}
                                >
                                    {parsedLyrics.map((line, index) => (
                                        <p
                                            key={index}
                                            ref={el => lyricRefs.current[index] = el}
                                            className={`transition - all duration - 300 text - 2xl md: text - 3xl font - bold cursor - pointer hover: opacity - 100 ${index === currentLyricIndex
                                                ? 'text-white scale-110'
                                                : index < currentLyricIndex
                                                    ? 'text-white/30'
                                                    : 'text-white/50'
                                                } `}
                                            style={index === currentLyricIndex ? {
                                                textShadow: `0 0 40px ${accentColor} 80`,
                                                color: accentColor
                                            } : undefined}
                                        >
                                            {line.text}
                                        </p>
                                    ))}
                                </div>
                            ) : lyrics?.plainLyrics ? (
                                // Plain Lyrics
                                <div className="space-y-4 text-xl font-medium text-white/80 leading-relaxed text-center">
                                    {lyrics.plainLyrics.split('\n').map((line, index) => (
                                        <p key={index} className={line.trim() ? '' : 'h-4'}>
                                            {line}
                                        </p>
                                    ))}
                                </div>
                            ) : (
                                // No Lyrics Available
                                <div className="space-y-8 text-2xl md:text-4xl font-bold text-white/50 leading-relaxed text-center py-10">
                                    <p className="text-white scale-105 transition-transform" style={{ textShadow: `0 0 30px ${accentColor} 60` }}>
                                        {lyrics?.instrumental ? '♪ Instrumental ♪' : 'Lyrics not available'}
                                    </p>
                                    <p>Just enjoy the vibe<br />for now.</p>
                                    <p>♫ ♫ ♫</p>
                                </div>
                            )}
                        </div>
                    ) : (
                        /* Standard Controls View */
                        <div className="flex flex-col min-h-[calc(100vh-80px)]">
                            <div className="relative z-10 flex-1 flex flex-col md:flex-row items-center justify-center gap-8 md:gap-20 p-4 md:p-8">
                                {/* Visualizer / Artwork */}
                                <div className="w-full max-w-md aspect-square relative group">
                                    <img src={currentTrack.album.cover} className={`w - full h - full object - cover shadow - 2xl rounded - lg ${isPlaying && !highPerformanceMode ? 'animate-pulse-slow' : ''} `} />
                                    {showVisualizer && analyserRef.current && (
                                        <div className="absolute inset-0 z-20 opacity-80 pointer-events-none mix-blend-screen rounded-lg overflow-hidden">
                                            <Visualizer analyser={analyserRef.current} isPlaying={isPlaying} accentColor={accentColor} />
                                        </div>
                                    )}
                                </div>

                                {/* Info & Controls */}
                                <div className="w-full max-w-md flex flex-col gap-6">
                                    <div className="flex justify-between items-end">
                                        <div>
                                            <h1 className="text-3xl font-bold mb-2 cursor-pointer hover:underline" onClick={() => { setIsExpanded(false); onArtistClick(currentTrack.artist.id); }}>{currentTrack.title}</h1>
                                            <h2 className="text-xl text-white/70 cursor-pointer hover:underline" onClick={() => { setIsExpanded(false); onArtistClick(currentTrack.artist.id); }}>{currentTrack.artist.name}</h2>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <button onClick={onDownload} className="text-white/50 hover:text-white transition-transform active:scale-90" title="Download">
                                                <Download size={32} />
                                            </button>
                                            <button onClick={toggleLike} className={`transition - transform active: scale - 90 ${isLiked ? 'text-green-500' : 'text-white/50 hover:text-white'} `}>
                                                <Heart size={32} fill={isLiked ? "currentColor" : "none"} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Progress */}
                                    <div className="flex flex-col gap-2 group">
                                        <input
                                            type="range"
                                            min="0"
                                            max={duration || 100}
                                            value={progress}
                                            onChange={handleSeek}
                                            className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white group-hover:[&::-webkit-slider-thumb]:scale-125 transition-all"
                                            style={{ backgroundImage: `linear - gradient(${accentColor}, ${accentColor})`, backgroundSize: `${(progress / duration) * 100}% 100 % `, backgroundRepeat: 'no-repeat' }}
                                        />
                                        <div className="flex justify-between text-xs font-medium text-white/50">
                                            <span>{formatTime(progress)}</span>
                                            <span>{formatTime(duration)}</span>
                                        </div>
                                    </div>

                                    {/* Main Controls */}
                                    <div className="flex items-center justify-between">
                                        <button onClick={onToggleShuffle} className={`p - 2 rounded - full transition - colors ${isShuffling ? 'text-green-500' : 'text-white/50 hover:text-white'} `}>
                                            <Shuffle size={24} />
                                        </button>
                                        <button onClick={onPrev} className="p-2 text-white/70 hover:text-white transition-colors"><SkipBack size={32} /></button>
                                        <button
                                            onClick={onPlayPause}
                                            className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-lg"
                                        >
                                            {isBuffering ? <Loader2 className="animate-spin" /> : (isPlaying ? <Pause size={32} fill="black" /> : <Play size={32} fill="black" className="ml-1" />)}
                                        </button>
                                        <button onClick={onNext} className="p-2 text-white/70 hover:text-white transition-colors"><SkipForward size={32} /></button>
                                        <button onClick={onToggleRepeat} className={`p - 2 rounded - full transition - colors ${repeatMode !== 'OFF' ? 'text-green-500' : 'text-white/50 hover:text-white'} `}>
                                            {repeatMode === 'ONE' ? <Repeat1 size={24} /> : <Repeat size={24} />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div >
            )}

            {/* Bottom Bar Player */}
            {/* Only show if NOT expanded to avoid duplicate controls and z-index issues */}
            {
                !isExpanded && (
                    <div className={`fixed ${showMobileNav ? 'bottom-[calc(56px+env(safe-area-inset-bottom))]' : 'bottom-[env(safe-area-inset-bottom)]'} md:bottom-0 left-0 right-0 bg-black md:bg-[#181818] md:border-t md:border-[#282828] h-28 md:h-20 flex flex-col md:flex-row items-center justify-center md:justify-between z-50 transition-all duration-300`}>
                        {/* Mobile Layout: Stacked */}
                        <div className="flex md:hidden flex-col w-full h-full">
                            {/* Top Row: Seek Bar */}
                            <div className="flex items-center gap-3 px-5 pt-3 pb-2">
                                <span className="text-[10px] text-white/50 tabular-nums font-medium w-8 text-right">{formatTime(progress)}</span>
                                <div className="flex-1 h-1 bg-white/20 rounded-full relative group">
                                    <input
                                        type="range"
                                        min="0"
                                        max={duration || 100}
                                        value={progress}
                                        onChange={handleSeek}
                                        className="absolute inset-0 w-full h-full appearance-none cursor-pointer bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white transition-all"
                                        style={{ backgroundImage: `linear-gradient(${accentColor}, ${accentColor})`, backgroundSize: `${duration ? (progress / duration) * 100 : 0}% 100%`, backgroundRepeat: 'no-repeat' }}
                                    />
                                </div>
                                <span className="text-[10px] text-white/50 tabular-nums font-medium w-8">{formatTime(duration)}</span>
                            </div>

                            {/* Bottom Row: Controls */}
                            <div className="flex items-center justify-between px-5 pb-3 flex-1">
                                {/* Left: Secondary Controls */}
                                <div className="flex-1 flex justify-start gap-1">
                                    <button onClick={onToggleShuffle} className={`p-2 transition-colors ${isShuffling ? 'text-green-400' : 'text-white/40 hover:text-white/70'}`}>
                                        <Shuffle size={20} />
                                    </button>
                                    <button onClick={onToggleRepeat} className={`p-2 transition-colors ${repeatMode !== 'OFF' ? 'text-green-400' : 'text-white/40 hover:text-white/70'}`}>
                                        {repeatMode === 'ONE' ? <Repeat1 size={20} /> : <Repeat size={20} />}
                                    </button>
                                </div>

                                {/* Center: Main Controls */}
                                <div className="flex items-center gap-8">
                                    <button onClick={onPrev} className="text-white/80 hover:text-white transition-colors"><SkipBack size={28} fill="currentColor" /></button>
                                    <button onClick={onPlayPause} className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform shadow-2xl">
                                        {isBuffering ? <Loader2 size={28} className="animate-spin" /> : (isPlaying ? <Pause size={28} fill="black" /> : <Play size={28} fill="black" className="ml-1" />)}
                                    </button>
                                    <button onClick={onNext} className="text-white/80 hover:text-white transition-colors"><SkipForward size={28} fill="currentColor" /></button>
                                </div>

                                {/* Right: Secondary Controls */}
                                <div className="flex-1 flex justify-end gap-1">
                                    <button onClick={toggleQueue} className={`p-2 transition-colors ${showQueue ? 'text-green-400' : 'text-white/40 hover:text-white/70'}`} title="Queue">
                                        <ListMusic size={20} />
                                    </button>
                                    <button onClick={onToggleNav} className="p-2 text-white/40 hover:text-white/70 transition-colors">
                                        <Maximize2 size={20} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Desktop Layout: Horizontal (Hidden on Mobile) */}
                        <div className="hidden md:flex items-center justify-between w-full h-full">
                            {/* Left Side: Track Info */}
                            <div className="flex items-center justify-start gap-3 md:w-[30%] md:min-w-[180px]">
                                <img src={currentTrack.album.cover} className="w-14 h-14 rounded object-cover" />
                                <div className="flex flex-col min-w-0">
                                    <span className="text-sm font-bold text-white truncate cursor-pointer hover:underline" onClick={() => onArtistClick(currentTrack.artist.id)}>{currentTrack.title}</span>
                                    <span className="text-xs text-[#b3b3b3] truncate cursor-pointer hover:underline" onClick={() => onArtistClick(currentTrack.artist.id)}>{currentTrack.artist.name}</span>
                                </div>
                                <button onClick={toggleLike} className={`transition-transform active:scale-90 ${isLiked ? 'text-green-500' : 'text-[#b3b3b3] hover:text-white'}`}>
                                    <Heart size={18} fill={isLiked ? "currentColor" : "none"} />
                                </button>
                            </div>

                            {/* Center Controls */}
                            <div className="flex flex-col items-center flex-none md:flex-1 md:max-w-[40%] gap-1">
                                <div className="flex items-center gap-4 md:gap-4">
                                    <button onClick={onToggleShuffle} className={`p-2 ${isShuffling ? 'text-green-500' : 'text-[#b3b3b3] hover:text-white'}`}>
                                        <Shuffle size={18} />
                                    </button>
                                    <button onClick={onPrev} className="text-[#b3b3b3] hover:text-white"><SkipBack size={22} fill="currentColor" /></button>
                                    <button onClick={onPlayPause} className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform shadow-lg">
                                        {isBuffering ? <Loader2 size={20} className="animate-spin" /> : (isPlaying ? <Pause size={20} fill="black" /> : <Play size={20} fill="black" className="ml-0.5" />)}
                                    </button>
                                    <button onClick={onNext} className="text-[#b3b3b3] hover:text-white"><SkipForward size={22} fill="currentColor" /></button>
                                    <button onClick={onToggleRepeat} className={`p-2 ${repeatMode !== 'OFF' ? 'text-green-500' : 'text-[#b3b3b3] hover:text-white'}`}>
                                        {repeatMode === 'ONE' ? <Repeat1 size={18} /> : <Repeat size={18} />}
                                    </button>
                                </div>

                                <div className="hidden md:flex items-center gap-2 w-full max-w-md">
                                    <span className="text-[10px] text-[#b3b3b3] tabular-nums hidden sm:block">{formatTime(progress)}</span>
                                    <input
                                        type="range"
                                        min="0"
                                        max={duration || 100}
                                        value={progress}
                                        onChange={handleSeek}
                                        className="flex-1 h-1 bg-[#4d4d4d] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-0 [&::-webkit-slider-thumb]:h-0 hover:[&::-webkit-slider-thumb]:w-3 hover:[&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white transition-all"
                                        style={{ backgroundImage: `linear-gradient(${accentColor}, ${accentColor})`, backgroundSize: `${duration ? (progress / duration) * 100 : 0}% 100%`, backgroundRepeat: 'no-repeat' }}
                                    />
                                    <span className="text-[10px] text-[#b3b3b3] tabular-nums hidden sm:block">{formatTime(duration)}</span>
                                </div>
                            </div>

                            {/* Right Controls */}
                            <div className="flex items-center justify-end gap-2 md:w-[30%] md:min-w-[180px]">
                                {showStats && (
                                    <div className="hidden lg:flex flex-col text-[9px] text-green-500 mr-2 bg-black/50 p-1 rounded font-mono">
                                        <span>BUF: {isBuffering ? 'YES' : 'NO'}</span>
                                        <span>TIME: {Math.round(progress)}/{Math.round(duration)}</span>
                                    </div>
                                )}
                                <button onClick={onDownload} className="hidden md:block p-2 hover:text-white text-[#b3b3b3]" title="Download"><Download size={18} /></button>
                                <button onClick={toggleQueue} className={`md:hidden p-2 hover:text-white ${showQueue ? 'text-green-500' : 'text-[#b3b3b3]'}`} title="Queue"><ListMusic size={20} /></button>
                                <div className="hidden md:flex items-center gap-2 group w-24 md:w-32">
                                    <button onClick={() => setVolume(v => v === 0 ? 0.5 : 0)} className="text-[#b3b3b3] hover:text-white">
                                        {volume === 0 ? <VolumeX size={18} /> : volume < 0.5 ? <Volume1 size={18} /> : <Volume2 size={18} />}
                                    </button>
                                    <input
                                        type="range"
                                        min="0"
                                        max="1"
                                        step="0.01"
                                        value={volume}
                                        onChange={handleVolumeChange}
                                        className="w-full h-1 bg-[#4d4d4d] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-0 [&::-webkit-slider-thumb]:h-0 group-hover:[&::-webkit-slider-thumb]:w-3 group-hover:[&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white transition-all"
                                        style={{ backgroundImage: `linear-gradient(#fff, #fff)`, backgroundSize: `${volume * 100}% 100%`, backgroundRepeat: 'no-repeat' }}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }
        </>
    );
};

