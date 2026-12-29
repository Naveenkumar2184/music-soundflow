import { ChangeEvent, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Disc3,
  ImagePlus,
  Music,
  Pencil,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  deleteAdminSong,
  ExtractedMetadata,
  extractMp3Metadata,
  fetchAdminSongs,
  fetchHealth,
  getAdminToken,
  HealthResponse,
  loginAdminPasscode,
  resolveMediaUrl,
  setAdminToken,
  SongItem,
  updateAdminSong,
  uploadSong,
} from './services/api';

interface StagedUpload {
  localId: string;
  file: File;
  meta: ExtractedMetadata | null;
  extracting: boolean;
  extractError: string | null;
  title: string;
  artist: string;
  album: string;
  genre: string;
  language: string;
  releaseYear: string;
  customArtwork: File | null;
  customArtworkPreview: string | null;
  saving: boolean;
  saved: boolean;
  saveError: string | null;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [adminToken, setTokenState] = useState<string | null>(() => getAdminToken());
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [staged, setStaged] = useState<StagedUpload[]>([]);
  const [songs, setSongs] = useState<SongItem[]>([]);
  const [loadingSongs, setLoadingSongs] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState('');

  const [editingSong, setEditingSong] = useState<SongItem | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    artistName: '',
    albumTitle: '',
    genre: '',
    language: 'Tamil',
    releaseYear: '',
  });
  const [editArtwork, setEditArtwork] = useState<File | null>(null);
  const [editArtworkPreview, setEditArtworkPreview] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadSongs = async (query = searchQuery) => {
    setLoadingSongs(true);
    try {
      const page = await fetchAdminSongs(query, 0, 50);
      setSongs(page.content);
    } catch {
      // Keep UI responsive if backend is offline
    } finally {
      setLoadingSongs(false);
    }
  };

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch((err: unknown) => setHealthError(err instanceof Error ? err.message : 'Offline'));
    void loadSongs('');
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSongs(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const newItems: StagedUpload[] = files.map((file) => ({
      localId: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
      file,
      meta: null,
      extracting: true,
      extractError: null,
      title: file.name.replace(/\.mp3$/i, ''),
      artist: '',
      album: '',
      genre: '',
      language: 'Tamil',
      releaseYear: '',
      customArtwork: null,
      customArtworkPreview: null,
      saving: false,
      saved: false,
      saveError: null,
    }));

    setStaged((prev) => [...newItems, ...prev]);

    for (const item of newItems) {
      try {
        const meta = await extractMp3Metadata(item.file);
        setStaged((prev) =>
          prev.map((s) =>
            s.localId === item.localId
              ? {
                  ...s,
                  meta,
                  extracting: false,
                  title: meta.title,
                  artist: meta.artist,
                  album: meta.album ?? '',
                  genre: meta.genre ?? '',
                  releaseYear: meta.releaseYear ? String(meta.releaseYear) : '',
                }
              : s
          )
        );
      } catch (err: unknown) {
        setStaged((prev) =>
          prev.map((s) =>
            s.localId === item.localId
              ? {
                  ...s,
                  extracting: false,
                  extractError: err instanceof Error ? err.message : 'Extraction failed',
                }
              : s
          )
        );
      }
    }
    e.target.value = '';
  };

  const updateStaged = (localId: string, patch: Partial<StagedUpload>) => {
    setStaged((prev) => prev.map((s) => (s.localId === localId ? { ...s, ...patch } : s)));
  };

  const handleSaveOne = async (item: StagedUpload) => {
    updateStaged(item.localId, { saving: true, saveError: null });
    try {
      await uploadSong({
        file: item.file,
        artwork: item.customArtwork,
        title: item.title,
        artist: item.artist,
        album: item.album,
        genre: item.genre,
        language: item.language,
        releaseYear: item.releaseYear,
      });
      updateStaged(item.localId, { saving: false, saved: true });
      await loadSongs(searchQuery);
    } catch (err: unknown) {
      updateStaged(item.localId, {
        saving: false,
        saveError: err instanceof Error ? err.message : 'Upload failed',
      });
    }
  };

  const handleSaveAll = async () => {
    const pending = staged.filter((s) => !s.saved && !s.extractError && !s.meta?.duplicate);
    for (const item of pending) {
      await handleSaveOne(item);
    }
  };

  const handleDeleteSong = async (song: SongItem) => {
    if (!window.confirm(`Delete "${song.title}" by ${song.artistName}?`)) return;
    await deleteAdminSong(song.id);
    setSongs((prev) => prev.filter((s) => s.id !== song.id));
  };

  const openEditModal = (song: SongItem) => {
    setEditingSong(song);
    setEditForm({
      title: song.title,
      artistName: song.artistName,
      albumTitle: song.albumTitle ?? '',
      genre: song.genre ?? '',
      language: song.language,
      releaseYear: song.releaseYear ? String(song.releaseYear) : '',
    });
    setEditArtwork(null);
    setEditArtworkPreview(resolveMediaUrl(song.artworkUrl));
  };

  const handleSaveEdit = async () => {
    if (!editingSong) return;
    setSavingEdit(true);
    try {
      const updated = await updateAdminSong(editingSong.id, {
        title: editForm.title,
        artistName: editForm.artistName,
        albumTitle: editForm.albumTitle,
        genre: editForm.genre,
        language: editForm.language,
        releaseYear: editForm.releaseYear ? Number(editForm.releaseYear) : null,
        artwork: editArtwork,
      });
      setSongs((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setEditingSong(null);
      setEditArtwork(null);
      setEditArtworkPreview(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAdminUnlock = async () => {
    if (!passcode.trim()) return;
    setLoggingIn(true);
    setAuthError(null);
    try {
      const token = await loginAdminPasscode(passcode.trim());
      setTokenState(token);
      setPasscode('');
      await loadSongs('');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Invalid passcode');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setAdminToken(null);
    setTokenState(null);
  };

  const genres = Array.from(new Set(songs.map((s) => s.genre).filter(Boolean))) as string[];
  const visibleSongs = genreFilter ? songs.filter((s) => s.genre === genreFilter) : songs;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 28px',
          borderBottom: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #f97316, #ea580c)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Disc3 size={20} color="#fff" />
          </div>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>
              SoundFlow Studio
            </h1>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Tamil Music Catalogue &amp; MP3 Upload Admin
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {adminToken && (
            <button className="btn btn-secondary" onClick={handleLogout}>
              Sign Out
            </button>
          )}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 12px',
              borderRadius: 999,
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              fontSize: 12,
            }}
          >
            <Activity
              size={14}
              color={health ? 'var(--success)' : healthError ? 'var(--danger)' : 'var(--text-secondary)'}
            />
            <span>{health ? `API ${health.status}` : healthError ? 'API Offline' : 'Checking...'}</span>
          </div>
        </div>
      </header>

      <main style={{ flex: 1, padding: '28px', maxWidth: 1200, width: '100%', margin: '0 auto', display: 'grid', gap: 24 }}>
        {!adminToken && (
          <section
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 16,
              padding: 20,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 600 }}>Admin Studio Unlock</h2>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                Enter your `ADMIN_PASSCODE` to authorize MP3 uploads and catalogue edits.
              </p>
              {authError && (
                <p style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{authError}</p>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, minWidth: 280 }}>
              <input
                type="password"
                className="input"
                placeholder="Admin passcode"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleAdminUnlock();
                }}
              />
              <button
                className="btn btn-primary"
                disabled={loggingIn || !passcode.trim()}
                onClick={() => void handleAdminUnlock()}
              >
                {loggingIn ? 'Unlocking...' : 'Unlock'}
              </button>
            </div>
          </section>
        )}
        {/* Upload Dropzone */}
        <section
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px dashed var(--border-subtle)',
            borderRadius: 16,
            padding: 24,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                backgroundColor: 'rgba(249, 115, 22, 0.14)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <UploadCloud size={24} color="var(--accent)" />
            </div>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 600 }}>Upload MP3 Tracks</h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
                Select one or multiple MP3 files. ID3 tags and embedded artwork are extracted automatically.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <label className="btn btn-primary">
              <UploadCloud size={16} />
              Select MP3 Files
              <input
                type="file"
                accept=".mp3,audio/mpeg"
                multiple
                hidden
                onChange={handleFilesSelected}
              />
            </label>
            {staged.some((s) => !s.saved && !s.extractError && !s.meta?.duplicate) && (
              <button className="btn btn-secondary" onClick={handleSaveAll}>
                Save All Valid
              </button>
            )}
          </div>
        </section>

        {/* Staged Metadata Editor Queue */}
        {staged.length > 0 && (
          <section style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 15, fontWeight: 600 }}>Upload Queue ({staged.length})</h3>
              <button
                className="btn btn-secondary"
                onClick={() => setStaged((prev) => prev.filter((s) => !s.saved))}
              >
                Clear Saved
              </button>
            </div>

            {staged.map((item) => {
              const artworkSrc = item.customArtworkPreview ?? item.meta?.artworkDataUrl ?? null;
              return (
                <div
                  key={item.localId}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 14,
                    padding: 18,
                    display: 'grid',
                    gridTemplateColumns: '110px 1fr',
                    gap: 18,
                  }}
                >
                  <div>
                    <div
                      style={{
                        width: 110,
                        height: 110,
                        borderRadius: 10,
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-subtle)',
                        overflow: 'hidden',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      {artworkSrc ? (
                        <img
                          src={artworkSrc}
                          alt={item.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <Music size={28} color="var(--text-secondary)" />
                      )}
                    </div>
                    <label
                      className="btn btn-secondary"
                      style={{ width: '100%', marginTop: 8, padding: '6px 8px', fontSize: 11 }}
                    >
                      <ImagePlus size={12} />
                      Cover
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          if (!file) return;
                          updateStaged(item.localId, {
                            customArtwork: file,
                            customArtworkPreview: URL.createObjectURL(file),
                          });
                        }}
                      />
                    </label>
                  </div>

                  <div style={{ display: 'grid', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        <strong>{item.file.name}</strong>
                        {item.meta && (
                          <>
                            {' '}• {formatDuration(item.meta.duration)} •{' '}
                            {item.meta.bitrate ? `${item.meta.bitrate} kbps` : 'MP3'} •{' '}
                            {formatBytes(item.meta.fileSize)} • {item.meta.mimeType}
                          </>
                        )}
                      </div>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: 6 }}
                        onClick={() => setStaged((prev) => prev.filter((s) => s.localId !== item.localId))}
                      >
                        <X size={14} />
                      </button>
                    </div>

                    {item.extracting && (
                      <p style={{ fontSize: 13, color: 'var(--accent)' }}>Extracting ID3 metadata...</p>
                    )}
                    {item.extractError && (
                      <p style={{ fontSize: 13, color: 'var(--danger)' }}>{item.extractError}</p>
                    )}
                    {item.meta?.duplicate && (
                      <p style={{ fontSize: 13, color: 'var(--warning)' }}>
                        Duplicate detected: this exact MP3 already exists in the catalogue.
                      </p>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                      <input
                        className="input"
                        placeholder="Song Title"
                        value={item.title}
                        onChange={(e) => updateStaged(item.localId, { title: e.target.value })}
                      />
                      <input
                        className="input"
                        placeholder="Artist"
                        value={item.artist}
                        onChange={(e) => updateStaged(item.localId, { artist: e.target.value })}
                      />
                      <input
                        className="input"
                        placeholder="Album"
                        value={item.album}
                        onChange={(e) => updateStaged(item.localId, { album: e.target.value })}
                      />
                      <input
                        className="input"
                        placeholder="Genre (e.g. Tamil Melody)"
                        value={item.genre}
                        onChange={(e) => updateStaged(item.localId, { genre: e.target.value })}
                      />
                      <input
                        className="input"
                        placeholder="Year"
                        value={item.releaseYear}
                        onChange={(e) => updateStaged(item.localId, { releaseYear: e.target.value })}
                      />
                      <input
                        className="input"
                        placeholder="Language"
                        value={item.language}
                        onChange={(e) => updateStaged(item.localId, { language: e.target.value })}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      {item.saveError ? (
                        <span style={{ fontSize: 12, color: 'var(--danger)' }}>{item.saveError}</span>
                      ) : item.saved ? (
                        <span style={{ fontSize: 12, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <CheckCircle2 size={14} /> Saved to SoundFlow
                        </span>
                      ) : (
                        <span />
                      )}

                      {!item.saved && (
                        <button
                          className="btn btn-primary"
                          disabled={item.extracting || item.saving || Boolean(item.extractError) || Boolean(item.meta?.duplicate)}
                          onClick={() => handleSaveOne(item)}
                        >
                          {item.saving ? 'Uploading...' : 'Save Song'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Catalogue Section */}
        <section
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 16,
            padding: 20,
            display: 'grid',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: 16, fontWeight: 600 }}>Music Catalogue ({visibleSongs.length})</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', minWidth: 240 }}>
                <Search
                  size={15}
                  color="var(--text-secondary)"
                  style={{ position: 'absolute', left: 10, top: 10 }}
                />
                <input
                  className="input"
                  style={{ paddingLeft: 32 }}
                  placeholder="Search title, artist, album..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <select
                className="input"
                style={{ width: 160 }}
                value={genreFilter}
                onChange={(e) => setGenreFilter(e.target.value)}
              >
                <option value="">All Genres</option>
                {genres.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingSongs ? (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Loading catalogue...</p>
          ) : visibleSongs.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              No songs uploaded yet. Select MP3 files above to populate SoundFlow.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-subtle)' }}>
                    <th style={{ padding: '10px 8px' }}>Track</th>
                    <th style={{ padding: '10px 8px' }}>Album</th>
                    <th style={{ padding: '10px 8px' }}>Genre</th>
                    <th style={{ padding: '10px 8px' }}>Year</th>
                    <th style={{ padding: '10px 8px' }}>Duration</th>
                    <th style={{ padding: '10px 8px' }}>Audio</th>
                    <th style={{ padding: '10px 8px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleSongs.map((song) => {
                    const artUrl = resolveMediaUrl(song.artworkUrl);
                    return (
                      <tr key={song.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '10px 8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div
                              style={{
                                width: 38,
                                height: 38,
                                borderRadius: 8,
                                backgroundColor: 'var(--bg-elevated)',
                                overflow: 'hidden',
                                display: 'grid',
                                placeItems: 'center',
                                flexShrink: 0,
                              }}
                            >
                              {artUrl ? (
                                <img src={artUrl} alt={song.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              ) : (
                                <Music size={16} color="var(--text-secondary)" />
                              )}
                            </div>
                            <div>
                              <div style={{ fontWeight: 600 }}>{song.title}</div>
                              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{song.artistName}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>{song.albumTitle ?? '—'}</td>
                        <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>{song.genre ?? '—'}</td>
                        <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>{song.releaseYear ?? '—'}</td>
                        <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>{formatDuration(song.duration)}</td>
                        <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>
                          {song.bitrate ? `${song.bitrate} kbps` : 'MP3'} • {formatBytes(song.fileSize)}
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button className="btn btn-secondary" style={{ padding: '6px 10px' }} onClick={() => openEditModal(song)}>
                              <Pencil size={13} />
                            </button>
                            <button className="btn btn-danger" style={{ padding: '6px 10px' }} onClick={() => handleDeleteSong(song)}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <footer
        style={{
          padding: '16px 28px',
          borderTop: '1px solid var(--border-subtle)',
          textAlign: 'center',
          fontSize: 12,
          color: 'var(--text-secondary)',
        }}
      >
        SoundFlow Studio • Developed by Naveenkumar
      </footer>

      {/* Edit Metadata Modal */}
      {editingSong && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.7)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 50,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 460,
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 16,
              padding: 22,
              display: 'grid',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 600 }}>Edit Song Metadata</h3>
              <button className="btn btn-secondary" style={{ padding: 6 }} onClick={() => setEditingSong(null)}>
                <X size={14} />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 10,
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  overflow: 'hidden',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                {editArtworkPreview ? (
                  <img
                    src={editArtworkPreview}
                    alt={editForm.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <Music size={22} color="var(--text-secondary)" />
                )}
              </div>
              <label className="btn btn-secondary" style={{ fontSize: 12 }}>
                <ImagePlus size={14} />
                Change Cover Artwork
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    if (!file) return;
                    setEditArtwork(file);
                    setEditArtworkPreview(URL.createObjectURL(file));
                  }}
                />
              </label>
            </div>
            <input
              className="input"
              placeholder="Title"
              value={editForm.title}
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
            />
            <input
              className="input"
              placeholder="Artist"
              value={editForm.artistName}
              onChange={(e) => setEditForm({ ...editForm, artistName: e.target.value })}
            />
            <input
              className="input"
              placeholder="Album"
              value={editForm.albumTitle}
              onChange={(e) => setEditForm({ ...editForm, albumTitle: e.target.value })}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input
                className="input"
                placeholder="Genre"
                value={editForm.genre}
                onChange={(e) => setEditForm({ ...editForm, genre: e.target.value })}
              />
              <input
                className="input"
                placeholder="Year"
                value={editForm.releaseYear}
                onChange={(e) => setEditForm({ ...editForm, releaseYear: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
              <button className="btn btn-secondary" onClick={() => setEditingSong(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" disabled={savingEdit} onClick={handleSaveEdit}>
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
