import React, { useState, useEffect, useRef } from 'react';
import { Track } from '../types';

import { Music, Mic2, ListMusic, Loader2, Cat, Download, Heart } from 'lucide-react';
import { fetchLyricsWithCache, parseSyncedLyrics, getCurrentLyricIndex, LyricsResult, ParsedLyricLine } from '../services/lyricsService';
import { storageService } from '../services/storageService';

interface HomeViewProps {
    currentTrack: Track | null;
    queue: Track[];
    onPlay: (track: Track) => void;
    accentColor: string;
    playbackProgress: number;
    onDownload: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
    currentTrack,
    queue, onPlay, accentColor, playbackProgress, onDownload
}) => {
    // Lyrics State
    const [lyrics, setLyrics] = useState<LyricsResult | null>(null);
    const [parsedLyrics, setParsedLyrics] = useState<ParsedLyricLine[]>([]);
    const [isLoadingLyrics, setIsLoadingLyrics] = useState(false);
    const [currentLyricIndex, setCurrentLyricIndex] = useState(-1);
    const [isQueueMinimized, setIsQueueMinimized] = useState(false);
    const [isLiked, setIsLiked] = useState(false);
    const prevLyricIndexRef = useRef(-1);
    const lyricsContainerRef = useRef<HTMLDivElement>(null);
    const lyricRefs = useRef<(HTMLParagraphElement | null)[]>([]);

    useEffect(() => {
        if (currentTrack) {
            setIsLiked(storageService.isLiked(currentTrack.id));
        }
    }, [currentTrack?.id]);

    // Fetch lyrics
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
                console.error("Failed to fetch lyrics", err);
            } finally {
                setIsLoadingLyrics(false);
            }
        };
        loadLyrics();
    }, [currentTrack?.id]);

    // Sync Lyrics
    useEffect(() => {
        if (parsedLyrics.length > 0) {
            const index = getCurrentLyricIndex(parsedLyrics, playbackProgress);
            setCurrentLyricIndex(index);
        }
    }, [playbackProgress, parsedLyrics]);

    // Auto-scroll Lyrics
    useEffect(() => {
        if (currentLyricIndex >= 0 && currentLyricIndex !== prevLyricIndexRef.current) {
            prevLyricIndexRef.current = currentLyricIndex;
            const element = lyricRefs.current[currentLyricIndex];
            if (element && lyricsContainerRef.current) {
                const container = lyricsContainerRef.current;
                const elementTop = element.offsetTop - container.offsetTop;
                const scrollPosition = elementTop - container.clientHeight / 2 + element.clientHeight / 2;
                container.scrollTo({ top: scrollPosition, behavior: 'smooth' });
            }
        }
    }, [currentLyricIndex]);

    const renderLyrics = () => {
        if (!currentTrack) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-[#b3b3b3] gap-4">
                    <div className="w-20 h-20 bg-[#121212] rounded-full flex items-center justify-center mb-2 ">
                        <Music size={40} style={{ color: accentColor }} />
                    </div>
                    <p className="text-xl font-bold">Please play something</p>
                    <p className="text-sm opacity-70">Pick a song to see lyrics here!</p>
                </div>
            );
        }

        if (isLoadingLyrics) {
            return (
                <div className="flex flex-col items-center justify-center h-full gap-4">
                    <Loader2 size={32} className="animate-spin" style={{ color: accentColor }} />
                    <span className="text-[#b3b3b3]">Fetching lyrics...</span>
                </div>
            );
        }

        if (!lyrics) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-[#b3b3b3] gap-4">
                    <Mic2 size={40} className="opacity-50" />
                    <p className="text-lg">Lyrics not available</p>
                </div>
            );
        }

        if (parsedLyrics.length > 0) {
            return (
                <div ref={lyricsContainerRef} className="h-full overflow-y-auto overflow-x-hidden px-4 py-20 no-scrollbar space-y-6 text-center">
                    {parsedLyrics.map((line, index) => (
                        <p
                            key={index}
                            ref={el => lyricRefs.current[index] = el}
                            className={`transition-all duration-300 cursor-pointer hover:opacity-100 break-words ${index === currentLyricIndex
                                ? 'text-white text-2xl font-bold scale-105'
                                : 'text-white/40 text-lg'
                                }`}
                            style={index === currentLyricIndex ? { textShadow: `0 0 20px ${accentColor}40`, color: accentColor } : undefined}
                        >
                            {line.text}
                        </p>
                    ))}
                </div>
            );
        }

        if (lyrics.plainLyrics) {
            return (
                <div className="h-full overflow-y-auto overflow-x-hidden px-4 py-20 no-scrollbar whitespace-pre-wrap break-words text-center text-lg text-white/80 leading-relaxed">
                    {lyrics.plainLyrics}
                </div>
            );
        }

        return (
            <div className="flex flex-col items-center justify-center h-full text-[#b3b3b3]">
                <Music size={40} className="mb-4 opacity-50" />
                <p>{lyrics.instrumental ? 'Instrumental Track' : 'No lyrics text found'}</p>
            </div>
        );
    };

    if (!currentTrack) {
        return (
            <div className="flex flex-col items-center justify-center h-[calc(100vh-160px)] text-[#b3b3b3] gap-6 animate-fade-in">
                <Cat size={80} className="opacity-80" />
                <p className="text-2xl font-bold tracking-tight">please play something meow</p>
            </div>
        );
    }

    const nextTracks = currentTrack ? queue.slice(queue.findIndex(t => t.id === currentTrack.id) + 1) : [];

    return (
        <div className="flex flex-col lg:flex-row h-[calc(100vh-160px)] overflow-hidden relative">

            {/* Left Box: Album Art & Queue */}
            <div className="flex-shrink-0 lg:flex-1 p-6 flex flex-col gap-6 overflow-hidden transition-all duration-300">
                {currentTrack ? (
                    <>
                        {/* Album Art Section */}
                        <div className={`flex flex-col gap-4 items-center transition-all duration-300 ${isQueueMinimized ? 'flex-1 justify-center' : 'flex-shrink-0'}`}>
                            <img
                                src={currentTrack.album.cover}
                                className={`rounded-lg object-cover transition-all duration-300 w-auto max-h-[35vh] aspect-square shadow-2xl ${isQueueMinimized ? 'lg:w-full lg:max-w-md lg:aspect-square' : 'lg:w-48 lg:h-48'}`}
                                alt={currentTrack.album.title}
                            />
                            <div className={`flex flex-row items-center justify-center gap-4 w-full ${isQueueMinimized ? 'max-w-md' : ''}`}>
                                <div className="flex flex-col gap-1 items-center text-center min-w-0">
                                    <h2 className="text-2xl font-bold truncate max-w-xs mx-auto text-white">{currentTrack.title}</h2>
                                    <p className="text-[#b3b3b3] text-lg truncate max-w-xs mx-auto">{currentTrack.artist.name}</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button onClick={onDownload} className="p-2 text-[#b3b3b3] hover:text-white transition-colors">
                                        <Download size={24} />
                                    </button>
                                    <button onClick={() => {
                                        if (currentTrack) {
                                            storageService.toggleLikeSong(currentTrack);
                                            setIsLiked(!isLiked);
                                        }
                                    }} className={`p-2 transition-colors ${isLiked ? 'text-green-500' : 'text-[#b3b3b3] hover:text-white'}`}>
                                        <Heart size={24} fill={isLiked ? "currentColor" : "none"} />
                                    </button>
                                </div>
                            </div>

                            {/* Show Queue Button - visible when minimized */}
                            {isQueueMinimized && (
                                <button
                                    onClick={() => setIsQueueMinimized(false)}
                                    className="hidden lg:flex items-center gap-2 px-4 py-2 bg-[#282828] hover:bg-[#3e3e3e] rounded-full text-sm font-medium transition-colors mt-4"
                                >
                                    <ListMusic size={16} /> Show Queue
                                </button>
                            )}
                        </div>

                        {/* Queue Section */}
                        <div className={`hidden lg:flex flex-col min-h-0 mt-4 transition-all duration-300 ${isQueueMinimized ? 'h-0 opacity-0 overflow-hidden mt-0' : 'flex-1 opacity-100'}`}>
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-sm font-bold text-[#b3b3b3] uppercase tracking-wider flex items-center gap-2">
                                    <ListMusic size={16} /> Next Up
                                </h3>
                                <button
                                    onClick={() => setIsQueueMinimized(true)}
                                    className="text-xs text-[#b3b3b3] hover:text-white hover:underline"
                                >
                                    Minimize
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto overflow-x-hidden pr-2 no-scrollbar">
                                {nextTracks.length > 0 ? (
                                    <div className="flex flex-col gap-1">
                                        {nextTracks.map((track, i) => (
                                            <div
                                                key={`${track.id}-${i}`}
                                                onClick={() => onPlay(track)}
                                                className="flex items-center gap-3 p-2 hover:bg-white/10 rounded-md cursor-pointer group transition-colors"
                                            >
                                                <img src={track.album.cover} className="w-10 h-10 rounded object-cover opacity-70 group-hover:opacity-100" />
                                                <div className="flex-1 min-w-0">
                                                    <div className="font-medium text-white truncate">{track.title}</div>
                                                    <div className="text-xs text-[#b3b3b3] truncate">{track.artist.name}</div>
                                                </div>
                                                <span className="text-xs text-[#b3b3b3] flex-shrink-0">
                                                    {Math.floor(track.duration / 60)}:{(track.duration % 60).toString().padStart(2, '0')}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-[#b3b3b3] text-sm italic p-4 text-center">
                                        Queue is empty
                                    </div>
                                )}
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-[#b3b3b3] opacity-50">
                        <Music size={64} className="mb-4" />
                        <p>No track playing</p>
                    </div>
                )}
            </div>

            {/* Right Box: Lyrics */}
            <div className="flex-1 p-6 overflow-hidden relative min-h-0">
                {/* Top fade gradient - mobile only */}
                <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-[#121212] to-transparent pointer-events-none z-10 md:hidden"></div>
                {/* Bottom fade gradient - mobile only */}
                <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-[#121212] to-transparent pointer-events-none z-10 md:hidden"></div>
                {/* <div className="absolute top-4 right-4 z-10">
                    <div className="bg-white/10 backdrop-blur-sm p-2 rounded-full">
                        <Mic2 size={20} style={{ color: accentColor }} />
                    </div>
                </div> */}
                {renderLyrics()}
            </div>
        </div>
    );
};
