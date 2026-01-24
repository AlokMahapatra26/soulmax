
import React, { useState } from 'react';
import { Check, Wifi, Palette, Sliders, Timer, ListCollapse, EyeOff, Square, Monitor, Gauge, Droplets, Type, Keyboard, Activity, Code, Github, Coffee, ExternalLink, Database, HardDriveDownload, HardDriveUpload } from 'lucide-react';
import { Button } from './Button';
import { AudioQuality } from '../types';
import { ShortcutsModal } from './ShortcutsModal';

export type SettingsTab = 'QUALITY' | 'APPEARANCE' | 'PLAYBACK' | 'TWEAKS' | 'DEVELOPER';

interface SettingsViewProps {
    quality: AudioQuality;
    setQuality: (q: AudioQuality) => void;

    accentColor: string;
    setAccentColor: (c: string) => void;

    showStats: boolean;
    setShowStats: (v: boolean) => void;

    compactMode: boolean;
    setCompactMode: (v: boolean) => void;

    reducedMotion: boolean;
    setReducedMotion: (v: boolean) => void;

    grayscaleMode: boolean;
    setGrayscaleMode: (v: boolean) => void;

    squareAvatars: boolean;
    setSquareAvatars: (v: boolean) => void;

    sleepTimer: number | null;
    setSleepTimer: (m: number | null) => void;

    highPerformanceMode: boolean;
    setHighPerformanceMode: (v: boolean) => void;

    disableGlow: boolean;
    setDisableGlow: (v: boolean) => void;

    updateTitle: boolean;
    setUpdateTitle: (v: boolean) => void;

    showVisualizer: boolean;
    setShowVisualizer: (v: boolean) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
    quality, setQuality,
    accentColor, setAccentColor,
    showStats, setShowStats,
    compactMode, setCompactMode,
    reducedMotion, setReducedMotion,
    grayscaleMode, setGrayscaleMode,
    squareAvatars, setSquareAvatars,
    sleepTimer, setSleepTimer,
    highPerformanceMode, setHighPerformanceMode,
    disableGlow, setDisableGlow,
    updateTitle, setUpdateTitle,
    showVisualizer, setShowVisualizer
}) => {
    const [activeTab, setActiveTab] = useState<SettingsTab>('QUALITY');
    const [customTimer, setCustomTimer] = useState('');
    const [showShortcuts, setShowShortcuts] = useState(false);

    const themes = [
        '#1db954', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#ef4444', '#10b981', '#ffffff',
        '#06b6d4', '#f97316', '#84cc16', '#a855f7', '#e11d48', '#0ea5e9', '#facc15', '#14b8a6', '#f472b6', '#6366f1'
    ];

    const tabs = [
        { id: 'QUALITY', label: 'Audio Quality', icon: Wifi },
        { id: 'PLAYBACK', label: 'Playback', icon: Timer },
        { id: 'TWEAKS', label: 'Tweaks', icon: Sliders },
        { id: 'DEVELOPER', label: 'Developer', icon: Code },
    ];

    const qualityOptions: { value: AudioQuality; label: string; desc: string }[] = [
        { value: 'HI_RES', label: 'Hi Res', desc: 'Up to 9216 kbit/s (Master Quality)' },
        { value: 'LOSSLESS', label: 'CD Lossless', desc: '1411 kbit/s FLAC' },
        { value: 'HIGH', label: '320kbs AAC', desc: 'High Quality' },
        { value: 'LOW', label: '94kbs AAC', desc: 'Data Saver' },
    ];

    const handleCustomTimer = () => {
        const val = parseInt(customTimer);
        if (!isNaN(val) && val > 0) {
            setSleepTimer(val);
        }
    };

    const ToggleItem = ({ label, desc, icon: Icon, active, onToggle, colorClass = 'text-gray-500' }: any) => (
        <div
            onClick={onToggle}
            className="flex items-center justify-between p-2 rounded-md cursor-pointer hover:bg-white/5"
        >
            <div className="flex items-center gap-2">
                <Icon size={16} className={active ? colorClass : 'text-gray-500'} />
                <div className="flex flex-col">
                    <span className="font-medium text-sm">{label}</span>
                    <span className="text-xs text-[#b3b3b3]">{desc}</span>
                </div>
            </div>
            <div className={`w-8 h-5 rounded-full relative transition-colors ${active ? 'bg-green-500' : 'bg-gray-600'}`}>
                <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${active ? 'left-3.5' : 'left-0.5'}`}></div>
            </div>
        </div>
    );

    const renderContent = () => {
        switch (activeTab) {
            case 'QUALITY':
                return (
                    <div className="flex flex-col gap-1 animate-slide-up">
                        {qualityOptions.map((opt) => (
                            <div
                                key={opt.value}
                                onClick={() => setQuality(opt.value)}
                                className={`flex items-center justify-between p-3 rounded-md cursor-pointer transition-colors ${quality === opt.value ? 'bg-white/10 border border-white/10' : 'hover:bg-white/5 border border-transparent'}`}
                            >
                                <div className="flex flex-col">
                                    <span className="font-medium text-sm">{opt.label}</span>
                                    <span className="text-xs text-[#b3b3b3]">{opt.desc}</span>
                                </div>
                                {quality === opt.value && <Check className="text-green-500" size={18} />}
                            </div>
                        ))}
                    </div>
                );
            case 'APPEARANCE':
                return (
                    <div className="animate-slide-up">
                        <div className="mb-3 text-xs text-[#b3b3b3]">Choose an accent color</div>
                        <div className="grid grid-cols-6 gap-2 mb-6">
                            {themes.map(color => (
                                <button
                                    key={color}
                                    onClick={() => setAccentColor(color)}
                                    className={`w-full aspect-square rounded-full flex items-center justify-center transition-transform hover:scale-105 ${accentColor === color ? 'ring-2 ring-white/30' : ''}`}
                                    style={{ backgroundColor: color }}
                                >
                                    {accentColor === color && <Check size={14} className="text-black/50" />}
                                </button>
                            ))}
                        </div>

                        <h4 className="font-medium text-sm mb-2">Style Options</h4>
                        <div className="flex flex-col gap-1">
                            <ToggleItem
                                label="Show Visualizer"
                                desc="Display audio visualization in player"
                                icon={Activity}
                                active={showVisualizer}
                                onToggle={() => setShowVisualizer(!showVisualizer)}
                                colorClass="text-green-400"
                            />
                            <ToggleItem
                                label="Square Avatars"
                                desc="Use square images for artists instead of circles"
                                icon={Square}
                                active={squareAvatars}
                                onToggle={() => setSquareAvatars(!squareAvatars)}
                                colorClass="text-blue-400"
                            />
                            <ToggleItem
                                label="Grayscale Mode"
                                desc="Remove all colors from the interface"
                                icon={Monitor}
                                active={grayscaleMode}
                                onToggle={() => setGrayscaleMode(!grayscaleMode)}
                                colorClass="text-white"
                            />
                        </div>
                    </div>
                );
            case 'PLAYBACK':
                return (
                    <div className="flex flex-col gap-6 animate-slide-up">
                        {/* Sleep Timer */}
                        <div>
                            <div className="flex items-center gap-2 font-bold mb-3">
                                <Timer size={18} /> <span>Sleep Timer</span>
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                                {[15, 30, 45, 60].map(min => (
                                    <button
                                        key={min}
                                        onClick={() => setSleepTimer(min)}
                                        className={`py-2 rounded font-medium text-sm transition-colors ${sleepTimer === min ? 'bg-white text-black' : 'bg-[#3e3e3e] hover:bg-[#4e4e4e]'}`}
                                    >
                                        {min} min
                                    </button>
                                ))}
                                <button
                                    onClick={() => setSleepTimer(null)}
                                    className={`col-span-2 py-2 rounded font-medium text-sm transition-colors ${sleepTimer === null ? 'bg-white text-black' : 'bg-[#3e3e3e] hover:bg-[#4e4e4e]'}`}
                                >
                                    Off
                                </button>
                            </div>

                            <div className="mt-4 flex gap-2">
                                <input
                                    type="number"
                                    placeholder="Custom (min)"
                                    className="bg-[#3e3e3e] rounded px-3 py-2 text-sm text-white focus:outline-none flex-1"
                                    value={customTimer}
                                    onChange={(e) => setCustomTimer(e.target.value)}
                                />
                                <Button size="sm" onClick={handleCustomTimer} disabled={!customTimer}>Set</Button>
                            </div>

                            {sleepTimer && <div className="mt-4 text-xs text-green-500 bg-green-500/10 p-2 rounded">Timer active. Player will stop in {sleepTimer} minutes.</div>}
                        </div>
                    </div>
                );
            case 'TWEAKS':
                return (
                    <div className="flex flex-col gap-2 animate-slide-up">
                        <button
                            onClick={() => setShowShortcuts(true)}
                            className="flex items-center justify-between p-4 rounded-md cursor-pointer hover:bg-white/5 bg-[#2a2a2a] mb-2"
                        >
                            <div className="flex items-center gap-3">
                                <Keyboard size={20} className="text-gray-400" />
                                <span className="font-bold">Keyboard Shortcuts</span>
                            </div>
                            <div className="bg-[#3e3e3e] px-2 py-1 rounded text-xs text-[#b3b3b3]">View All</div>
                        </button>

                        <ToggleItem
                            label="Stats for Nerds"
                            desc="Display technical info overlay"
                            icon={ListCollapse}
                            active={showStats}
                            onToggle={() => setShowStats(!showStats)}
                            colorClass="text-purple-400"
                        />
                        <ToggleItem
                            label="Compact Mode"
                            desc="Denser layout for lists"
                            icon={EyeOff}
                            active={compactMode}
                            onToggle={() => setCompactMode(!compactMode)}
                            colorClass="text-orange-400"
                        />
                        <ToggleItem
                            label="Reduced Motion"
                            desc="Disable animations and transitions"
                            icon={EyeOff}
                            active={reducedMotion}
                            onToggle={() => setReducedMotion(!reducedMotion)}
                            colorClass="text-teal-400"
                        />
                        <ToggleItem
                            label="High Performance"
                            desc="Disable blur effects (Improves FPS)"
                            icon={Gauge}
                            active={highPerformanceMode}
                            onToggle={() => setHighPerformanceMode(!highPerformanceMode)}
                            colorClass="text-red-400"
                        />
                        <ToggleItem
                            label="Disable Glow"
                            desc="Turn off the background player glow"
                            icon={Droplets}
                            active={disableGlow}
                            onToggle={() => setDisableGlow(!disableGlow)}
                            colorClass="text-indigo-400"
                        />
                        <ToggleItem
                            label="Dynamic Title"
                            desc="Update tab title with song info"
                            icon={Type}
                            active={updateTitle}
                            onToggle={() => setUpdateTitle(!updateTitle)}
                            colorClass="text-white"
                        />
                    </div>
                );
            case 'DEVELOPER':
                return (
                    <div className="flex flex-col gap-4 animate-slide-up">
                        <div className="text-xs text-[#b3b3b3] mb-2">About the developer and project</div>

                        <a
                            href="https://github.com/AlokMahapatra26"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-3 rounded-md bg-[#2a2a2a] hover:bg-[#3a3a3a] transition-colors cursor-pointer"
                        >
                            <div className="flex items-center gap-3">
                                <Github size={20} className="text-white" />
                                <div className="flex flex-col">
                                    <span className="font-medium text-sm">AlokMahapatra26</span>
                                    <span className="text-xs text-[#b3b3b3]">Developer's GitHub Profile</span>
                                </div>
                            </div>
                            <ExternalLink size={16} className="text-[#b3b3b3]" />
                        </a>

                        <a
                            href="https://github.com/AlokMahapatra26/soulmax"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-3 rounded-md bg-[#2a2a2a] hover:bg-[#3a3a3a] transition-colors cursor-pointer"
                        >
                            <div className="flex items-center gap-3">
                                <Code size={20} className="text-green-400" />
                                <div className="flex flex-col">
                                    <span className="font-medium text-sm">Soulmax Project</span>
                                    <span className="text-xs text-[#b3b3b3]">View source code on GitHub</span>
                                </div>
                            </div>
                            <ExternalLink size={16} className="text-[#b3b3b3]" />
                        </a>

                        <div className="border-t border-[#282828] my-2"></div>

                        <div className="p-3 rounded-md bg-gradient-to-r from-orange-500/20 to-yellow-500/20 border border-orange-500/30">
                            <div className="flex items-center gap-3 mb-2">
                                <Coffee size={20} className="text-orange-400" />
                                <span className="font-medium text-sm">Support the Developer</span>
                            </div>
                            <p className="text-xs text-[#b3b3b3] mb-3">If you enjoy using Soulmax, consider supporting via UPI!</p>
                            <div className="bg-black/30 p-2 rounded flex items-center justify-between">
                                <code className="text-sm text-orange-300">8849561649@upi</code>
                                <button
                                    onClick={() => navigator.clipboard.writeText('8849561649@upi')}
                                    className="text-xs bg-orange-500/20 hover:bg-orange-500/30 px-2 py-1 rounded text-orange-300 transition-colors"
                                >
                                    Copy
                                </button>
                            </div>
                        </div>
                    </div>
                );
        }
    };

    // Mobile: Render all sections stacked vertically
    const renderMobileLayout = () => (
        <div className="flex flex-col gap-6">
            {/* Audio Quality Section */}
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <Wifi size={20} className="text-[#b3b3b3]" />
                    <h2 className="font-bold text-lg">Audio Quality</h2>
                </div>
                <div className="flex flex-col gap-1">
                    {qualityOptions.map((opt) => (
                        <div
                            key={opt.value}
                            onClick={() => setQuality(opt.value)}
                            className={`flex items-center justify-between p-3 rounded-md cursor-pointer transition-colors ${quality === opt.value ? 'bg-white/10 border border-white/10' : 'hover:bg-white/5 border border-transparent'}`}
                        >
                            <div className="flex flex-col">
                                <span className="font-medium text-sm">{opt.label}</span>
                                <span className="text-xs text-[#b3b3b3]">{opt.desc}</span>
                            </div>
                            {quality === opt.value && <Check className="text-green-500" size={18} />}
                        </div>
                    ))}
                </div>
            </div>

            <div className="border-t border-[#282828]" />

            {/* Playback Section */}
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <Timer size={20} className="text-[#b3b3b3]" />
                    <h2 className="font-bold text-lg">Playback</h2>
                </div>
                <div className="flex items-center gap-2 font-bold mb-3">
                    <Timer size={18} /> <span>Sleep Timer</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                    {[15, 30, 45, 60].map(min => (
                        <button
                            key={min}
                            onClick={() => setSleepTimer(min)}
                            className={`py-2 rounded font-medium text-sm transition-colors ${sleepTimer === min ? 'bg-white text-black' : 'bg-[#3e3e3e] hover:bg-[#4e4e4e]'}`}
                        >
                            {min} min
                        </button>
                    ))}
                    <button
                        onClick={() => setSleepTimer(null)}
                        className={`col-span-2 py-2 rounded font-medium text-sm transition-colors ${sleepTimer === null ? 'bg-white text-black' : 'bg-[#3e3e3e] hover:bg-[#4e4e4e]'}`}
                    >
                        Off
                    </button>
                </div>
                <div className="mt-4 flex gap-2">
                    <input type="number" placeholder="Custom (min)" className="bg-[#3e3e3e] rounded px-3 py-2 text-sm text-white focus:outline-none flex-1" value={customTimer} onChange={(e) => setCustomTimer(e.target.value)} />
                    <Button size="sm" onClick={handleCustomTimer} disabled={!customTimer}>Set</Button>
                </div>
                {sleepTimer && <div className="mt-4 text-xs text-green-500 bg-green-500/10 p-2 rounded">Timer active. Player will stop in {sleepTimer} minutes.</div>}
            </div>

            <div className="border-t border-[#282828]" />

            {/* Tweaks Section */}
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <Sliders size={20} className="text-[#b3b3b3]" />
                    <h2 className="font-bold text-lg">Tweaks</h2>
                </div>
                <button onClick={() => setShowShortcuts(true)} className="flex items-center justify-between p-4 rounded-md cursor-pointer hover:bg-white/5 bg-[#2a2a2a] mb-2 w-full">
                    <div className="flex items-center gap-3">
                        <Keyboard size={20} className="text-gray-400" />
                        <span className="font-bold">Keyboard Shortcuts</span>
                    </div>
                    <div className="bg-[#3e3e3e] px-2 py-1 rounded text-xs text-[#b3b3b3]">View All</div>
                </button>
                <div className="flex flex-col gap-1">
                    <ToggleItem label="Stats for Nerds" desc="Display technical info overlay" icon={ListCollapse} active={showStats} onToggle={() => setShowStats(!showStats)} colorClass="text-purple-400" />
                    <ToggleItem label="Compact Mode" desc="Denser layout for lists" icon={EyeOff} active={compactMode} onToggle={() => setCompactMode(!compactMode)} colorClass="text-orange-400" />
                    <ToggleItem label="Reduced Motion" desc="Disable animations and transitions" icon={EyeOff} active={reducedMotion} onToggle={() => setReducedMotion(!reducedMotion)} colorClass="text-teal-400" />
                    <ToggleItem label="High Performance" desc="Disable blur effects (Improves FPS)" icon={Gauge} active={highPerformanceMode} onToggle={() => setHighPerformanceMode(!highPerformanceMode)} colorClass="text-red-400" />
                    <ToggleItem label="Disable Glow" desc="Turn off the background player glow" icon={Droplets} active={disableGlow} onToggle={() => setDisableGlow(!disableGlow)} colorClass="text-indigo-400" />
                    <ToggleItem label="Dynamic Title" desc="Update tab title with song info" icon={Type} active={updateTitle} onToggle={() => setUpdateTitle(!updateTitle)} colorClass="text-white" />
                </div>
            </div>

            <div className="border-t border-[#282828]" />

            {/* Database & Backup Section - Mobile Only */}
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <Database size={20} className="text-[#b3b3b3]" />
                    <h2 className="font-bold text-lg">Database & Backup</h2>
                </div>
                <div className="text-xs text-[#b3b3b3] mb-3">Export or import your playlists, liked songs, and settings</div>
                <div className="flex flex-col gap-2">
                    <button
                        onClick={() => {
                            const data = {
                                likedSongs: JSON.parse(localStorage.getItem('soulmax_liked') || '[]'),
                                playlists: JSON.parse(localStorage.getItem('soulmax_playlists') || '[]'),
                                settings: {
                                    quality: localStorage.getItem('soulmax_quality'),
                                    accentColor: localStorage.getItem('soulmax_accentColor'),
                                }
                            };
                            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `soulmax_backup_${new Date().toISOString().split('T')[0]}.json`;
                            a.click();
                            URL.revokeObjectURL(url);
                        }}
                        className="flex items-center justify-between p-4 rounded-md bg-[#2a2a2a] hover:bg-[#3a3a3a] transition-colors w-full"
                    >
                        <div className="flex items-center gap-3">
                            <HardDriveDownload size={20} className="text-green-400" />
                            <div className="flex flex-col text-left">
                                <span className="font-medium text-sm">Export Data</span>
                                <span className="text-xs text-[#b3b3b3]">Download your data as a backup file</span>
                            </div>
                        </div>
                    </button>
                    <label className="flex items-center justify-between p-4 rounded-md bg-[#2a2a2a] hover:bg-[#3a3a3a] transition-colors cursor-pointer w-full">
                        <div className="flex items-center gap-3">
                            <HardDriveUpload size={20} className="text-blue-400" />
                            <div className="flex flex-col text-left">
                                <span className="font-medium text-sm">Import Data</span>
                                <span className="text-xs text-[#b3b3b3]">Restore from a backup file</span>
                            </div>
                        </div>
                        <input
                            type="file"
                            accept=".json"
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    const reader = new FileReader();
                                    reader.onload = (event) => {
                                        try {
                                            const data = JSON.parse(event.target?.result as string);
                                            if (data.likedSongs) localStorage.setItem('soulmax_liked', JSON.stringify(data.likedSongs));
                                            if (data.playlists) localStorage.setItem('soulmax_playlists', JSON.stringify(data.playlists));
                                            if (data.settings?.quality) localStorage.setItem('soulmax_quality', data.settings.quality);
                                            if (data.settings?.accentColor) localStorage.setItem('soulmax_accentColor', data.settings.accentColor);
                                            alert('Data imported successfully! Refresh the page to see changes.');
                                        } catch (err) {
                                            alert('Failed to import data. Invalid file format.');
                                        }
                                    };
                                    reader.readAsText(file);
                                }
                            }}
                        />
                    </label>
                </div>
            </div>

            <div className="border-t border-[#282828]" />

            {/* Developer Section */}
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <Code size={20} className="text-[#b3b3b3]" />
                    <h2 className="font-bold text-lg">Developer</h2>
                </div>
                <div className="text-xs text-[#b3b3b3] mb-2">About the developer and project</div>
                <a href="https://github.com/AlokMahapatra26" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 rounded-md bg-[#2a2a2a] hover:bg-[#3a3a3a] transition-colors cursor-pointer mb-2">
                    <div className="flex items-center gap-3">
                        <Github size={20} className="text-white" />
                        <div className="flex flex-col">
                            <span className="font-medium text-sm">AlokMahapatra26</span>
                            <span className="text-xs text-[#b3b3b3]">Developer's GitHub Profile</span>
                        </div>
                    </div>
                    <ExternalLink size={16} className="text-[#b3b3b3]" />
                </a>
                <a href="https://github.com/AlokMahapatra26/soulmax" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 rounded-md bg-[#2a2a2a] hover:bg-[#3a3a3a] transition-colors cursor-pointer mb-4">
                    <div className="flex items-center gap-3">
                        <Code size={20} className="text-green-400" />
                        <div className="flex flex-col">
                            <span className="font-medium text-sm">Soulmax Project</span>
                            <span className="text-xs text-[#b3b3b3]">View source code on GitHub</span>
                        </div>
                    </div>
                    <ExternalLink size={16} className="text-[#b3b3b3]" />
                </a>
                <div className="p-3 rounded-md bg-gradient-to-r from-orange-500/20 to-yellow-500/20 border border-orange-500/30">
                    <div className="flex items-center gap-3 mb-2">
                        <Coffee size={20} className="text-orange-400" />
                        <span className="font-medium text-sm">Support the Developer</span>
                    </div>
                    <p className="text-xs text-[#b3b3b3] mb-3">If you enjoy using Soulmax, consider supporting via UPI!</p>
                    <div className="bg-black/30 p-2 rounded flex items-center justify-between">
                        <code className="text-sm text-orange-300">8849561649@upi</code>
                        <button onClick={() => navigator.clipboard.writeText('8849561649@upi')} className="text-xs bg-orange-500/20 hover:bg-orange-500/30 px-2 py-1 rounded text-orange-300 transition-colors">Copy</button>
                    </div>
                </div>
            </div>

            {/* Version info */}
            <div className="text-xs text-[#535353] text-center pt-4 pb-8">
                Soulmax 1.0 • Made by alokmahapatra
            </div>
        </div>
    );

    return (
        <div className="animate-fade-in">
            <h1 className="text-3xl font-bold mb-6">Settings</h1>

            {/* Mobile: Stacked vertical layout */}
            <div className="md:hidden">
                {renderMobileLayout()}
            </div>

            {/* Desktop: Tabbed sidebar layout */}
            <div className="hidden md:flex flex-row gap-6">
                {/* Tabs */}
                <div className="flex flex-col gap-2 w-48 flex-shrink-0">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as SettingsTab)}
                            className={`flex items-center gap-3 px-4 py-3 rounded-md transition-colors whitespace-nowrap ${activeTab === tab.id ? 'bg-[#282828] text-white font-bold' : 'text-[#b3b3b3] hover:text-white hover:bg-[#1f1f1f]'}`}
                        >
                            <tab.icon size={20} />
                            <span>{tab.label}</span>
                        </button>
                    ))}
                    <div className="mt-4 text-xs text-[#535353] px-4">
                        Soulmax 1.0
                        <br />
                        Made by alokmahapatra
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    {renderContent()}
                </div>
            </div>

            {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}
        </div>
    );
};
