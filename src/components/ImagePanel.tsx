import { useEffect, useMemo, useRef, useState } from 'react';
import { formatBytes } from '../lib/images';
import type { ImageAsset, ImageOptimizeOptions } from '../types';

interface ImagePanelProps {
  images: ImageAsset[];
  imageDir: string;
  options: ImageOptimizeOptions;
  onChangeOptions: (next: ImageOptimizeOptions) => void;
  onAddFiles: (files: FileList | File[]) => Promise<void>;
  onRename: (id: string, filename: string) => void;
  onRemove: (id: string) => void;
  onInsertMarkdown: (filename: string) => void;
}

export function ImagePanel({
  images,
  imageDir,
  options,
  onChangeOptions,
  onAddFiles,
  onRename,
  onRemove,
  onInsertMarkdown,
}: ImagePanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  const thumbUrls = useMemo(() => {
    const map = new Map<string, string>();
    for (const img of images) {
      map.set(img.id, URL.createObjectURL(img.blob));
    }
    return map;
  }, [images]);

  useEffect(() => {
    return () => {
      for (const u of thumbUrls.values()) URL.revokeObjectURL(u);
    };
  }, [thumbUrls]);

  const handleFiles = async (files: FileList | File[]) => {
    if (!files.length) return;
    setBusy(true);
    try {
      await onAddFiles(files);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="image-panel">
      <div className="image-settings-bar">
        <label className="inline-setting">
          <span>最大長辺</span>
          <select
            value={options.maxDimension}
            onChange={(e) => onChangeOptions({ ...options, maxDimension: Number(e.target.value) })}
          >
            <option value={1600}>1600px（推奨）</option>
            <option value={1200}>1200px（軽量）</option>
            <option value={2000}>2000px（高精細）</option>
            <option value={0}>原寸のまま</option>
          </select>
        </label>
        <label className="inline-setting">
          <span>形式</span>
          <select
            value={options.format}
            onChange={(e) =>
              onChangeOptions({ ...options, format: e.target.value as ImageOptimizeOptions['format'] })
            }
          >
            <option value="image/jpeg">JPEG</option>
            <option value="image/webp">WebP</option>
            <option value="image/png">PNG</option>
          </select>
        </label>
        <label className="inline-setting">
          <span>品質</span>
          <select
            value={options.quality}
            disabled={options.format === 'image/png'}
            onChange={(e) => onChangeOptions({ ...options, quality: Number(e.target.value) })}
          >
            <option value={0.9}>高（90%）</option>
            <option value={0.85}>標準（85%）</option>
            <option value={0.75}>軽め（75%）</option>
          </select>
        </label>
        <span className="exif-badge">EXIF 位置情報は自動で除去</span>
      </div>

      <div
        className={`image-dropzone ${dragging ? 'is-dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length) void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <strong>{busy ? '画像を最適化中…' : '画像をドラッグ＆ドロップ、またはクリックして追加'}</strong>
        <span>
          保存先: <code>{imageDir}/</code>（エディタ欄への直接ドロップ・貼り付けでも追加できます）
        </span>
      </div>

      {images.length === 0 ? (
        <p className="empty-note">まだ画像がありません。</p>
      ) : (
        <ul className="image-list">
          {images.map((img) => {
            const savedRatio =
              img.originalSize > 0
                ? Math.round((1 - img.optimizedSize / img.originalSize) * 100)
                : 0;
            return (
              <li className="image-item" key={img.id}>
                <img className="image-thumb" src={thumbUrls.get(img.id)} alt={img.filename} />
                <div className="image-meta">
                  <input
                    className="image-name-input"
                    type="text"
                    value={img.filename}
                    onChange={(e) => onRename(img.id, e.target.value)}
                  />
                  <div className="image-stats">
                    <span>
                      {img.width}×{img.height}
                    </span>
                    <span>
                      {formatBytes(img.originalSize)} → <strong>{formatBytes(img.optimizedSize)}</strong>
                      {savedRatio > 0 ? ` (-${savedRatio}%)` : ''}
                    </span>
                  </div>
                </div>
                <div className="image-actions">
                  <button
                    type="button"
                    className="btn-sub"
                    onClick={() => onInsertMarkdown(img.filename)}
                  >
                    本文へ挿入
                  </button>
                  <button
                    type="button"
                    className="btn-icon-danger"
                    title="削除"
                    onClick={() => onRemove(img.id)}
                  >
                    ×
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
