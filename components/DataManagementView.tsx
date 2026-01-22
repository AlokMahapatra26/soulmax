import React, { useState } from 'react';
import { Download, Upload, Trash2, AlertTriangle, Check, FileJson, Database } from 'lucide-react';
import { storageService } from '../services/storageService';

interface DataManagementViewProps {
    onImportComplete: () => void;
}

export const DataManagementView: React.FC<DataManagementViewProps> = ({ onImportComplete }) => {
    const [importStatus, setImportStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [statusMessage, setStatusMessage] = useState('');

    const handleExport = () => {
        try {
            const data = localStorage.getItem('spofreefy_data_v1');
            if (!data) {
                setStatusMessage('No data found to export.');
                setImportStatus('error');
                return;
            }

            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `soulmatonair-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            setStatusMessage('Data exported successfully!');
            setImportStatus('success');
            setTimeout(() => setImportStatus('idle'), 3000);
        } catch (err) {
            console.error(err);
            setStatusMessage('Failed to export data.');
            setImportStatus('error');
        }
    };

    const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const content = e.target?.result as string;
                const parsed = JSON.parse(content);

                // Basic validation
                if (!parsed || typeof parsed !== 'object') {
                    throw new Error('Invalid JSON format');
                }

                // Restore to localStorage
                localStorage.setItem('spofreefy_data_v1', JSON.stringify(parsed));

                setStatusMessage('Data imported successfully! Reloading...');
                setImportStatus('success');

                // Trigger app refresh
                setTimeout(() => {
                    onImportComplete();
                    window.location.reload();
                }, 1500);
            } catch (err) {
                console.error(err);
                setStatusMessage('Failed to import data. Invalid file format.');
                setImportStatus('error');
            }
        };
        reader.readAsText(file);
        // Reset input
        event.target.value = '';
    };

    const handleClearData = () => {
        if (window.confirm('Are you sure you want to delete ALL data? This includes your liked songs, playlists, and settings. This action cannot be undone.')) {
            localStorage.removeItem('spofreefy_data_v1');
            setStatusMessage('All data cleared. Reloading...');
            setImportStatus('success');
            setTimeout(() => {
                window.location.reload();
            }, 1500);
        }
    };

    return (
        <div className="p-8 max-w-4xl mx-auto animate-fade-in">
            <div className="flex items-center gap-4 mb-8">
                <Database size={40} className="text-red-500" />
                <div>
                    <h1 className="text-3xl font-bold">Data Management</h1>
                    <p className="text-[#b3b3b3]">Manage your local data, create backups, or restore from a file.</p>
                </div>
            </div>

            {importStatus !== 'idle' && (
                <div className={`mb-8 p-4 rounded-lg flex items-center gap-3 ${importStatus === 'success' ? 'bg-green-500/20 text-green-200' : 'bg-red-500/20 text-red-200'}`}>
                    {importStatus === 'success' ? <Check size={20} /> : <AlertTriangle size={20} />}
                    <span>{statusMessage}</span>
                </div>
            )}

            <div className="grid gap-6 md:grid-cols-3">
                {/* Export Card */}
                <div className="bg-[#181818] p-6 rounded-lg border border-[#282828] hover:border-[#3e3e3e] transition-colors group">
                    <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Download size={24} className="text-blue-400" />
                    </div>
                    <h2 className="text-xl font-bold mb-2">Export Data</h2>
                    <p className="text-[#b3b3b3] text-sm mb-6">
                        Download a JSON file containing all your playlists, liked songs, history, and settings.
                    </p>
                    <button
                        onClick={handleExport}
                        className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-full font-bold transition-colors flex items-center justify-center gap-2"
                    >
                        <Download size={18} />
                        Export JSON
                    </button>
                </div>

                {/* Import Card */}
                <div className="bg-[#181818] p-6 rounded-lg border border-[#282828] hover:border-[#3e3e3e] transition-colors group">
                    <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Upload size={24} className="text-green-400" />
                    </div>
                    <h2 className="text-xl font-bold mb-2">Import Data</h2>
                    <p className="text-[#b3b3b3] text-sm mb-6">
                        Restore your data from a previously exported JSON backup file.
                    </p>
                    <label className="w-full py-2 px-4 bg-green-600 hover:bg-green-500 text-white rounded-full font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer">
                        <Upload size={18} />
                        Import JSON
                        <input
                            type="file"
                            accept=".json"
                            onChange={handleImport}
                            className="hidden"
                        />
                    </label>
                </div>

                {/* Clear Data Card */}
                <div className="bg-[#181818] p-6 rounded-lg border border-[#282828] hover:border-red-900/50 transition-colors group">
                    <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Trash2 size={24} className="text-red-400" />
                    </div>
                    <h2 className="text-xl font-bold mb-2">Clear Data</h2>
                    <p className="text-[#b3b3b3] text-sm mb-6">
                        Permanently delete all your local data. This action cannot be undone.
                    </p>
                    <button
                        onClick={handleClearData}
                        className="w-full py-2 px-4 bg-red-600 hover:bg-red-500 text-white rounded-full font-bold transition-colors flex items-center justify-center gap-2"
                    >
                        <Trash2 size={18} />
                        Clear All
                    </button>
                </div>
            </div>

            <div className="mt-12 p-6 bg-[#181818] rounded-lg border border-[#282828]">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                    <FileJson size={20} className="text-yellow-500" />
                    About Your Data
                </h3>
                <ul className="space-y-2 text-[#b3b3b3] text-sm list-disc pl-5">
                    <li>All data is stored locally in your browser's Local Storage.</li>
                    <li>We do not upload your data to any cloud servers.</li>
                    <li>Clearing your browser cache may delete your data if you haven't backed it up.</li>
                    <li>Exporting creates a <code>.json</code> file that you can keep as a backup or transfer to another device.</li>
                </ul>
            </div>
        </div>
    );
};
