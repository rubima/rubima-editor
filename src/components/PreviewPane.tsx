import { useEffect, useMemo, useRef, useState } from 'react';
import type { ArticleDraft, CssSource, ImageAsset, PreviewTheme, PreviewWidth } from '../types';
import { getImageDir } from '../lib/markdown';
import { buildPreviewHtml } from '../lib/renderer';

interface PreviewPaneProps {
  draft: ArticleDraft;
  images: ImageAsset[];
  theme: PreviewTheme;
  widthMode: PreviewWidth;
  cssSource: CssSource;
}

const TARGET_WIDTHS: Record<PreviewWidth, number> = {
  desktop: 1180,
  tablet: 820,
  mobile: 390,
};

export function PreviewPane({ draft, images, theme, widthMode, cssSource }: PreviewPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const savedScrollY = useRef(0);
  const [containerWidth, setContainerWidth] = useState(800);
  const [containerHeight, setContainerHeight] = useState(700);
  const [debouncedDraft, setDebouncedDraft] = useState(draft);

  // 入力中の再描画ガタつきを抑えるため 180ms だけデバウンス
  useEffect(() => {
    const t = setTimeout(() => setDebouncedDraft(draft), 180);
    return () => clearTimeout(t);
  }, [draft]);

  // 添付画像 Blob 用の ObjectURL を管理
  const imageUrlMap = useMemo(() => {
    const map = new Map<string, string>();
    const dir = getImageDir(debouncedDraft);
    for (const img of images) {
      const url = URL.createObjectURL(img.blob);
      map.set(img.filename, url);
      map.set(`${dir}/${img.filename}`, url);
    }
    return map;
  }, [images, debouncedDraft.volume, debouncedDraft.slug]);

  useEffect(() => {
    return () => {
      const seen = new Set<string>();
      for (const url of imageUrlMap.values()) {
        if (!seen.has(url)) {
          seen.add(url);
          URL.revokeObjectURL(url);
        }
      }
    };
  }, [imageUrlMap]);

  // 右ペインの実際の幅・高さを計測し、PC 広幅（1180px）でもはみ出さず表示
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) {
        setContainerWidth(Math.max(240, rect.width));
        setContainerHeight(Math.max(300, rect.height));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const srcDoc = useMemo(() => {
    const baseUrl = new URL(import.meta.env.BASE_URL, window.location.origin).href;
    return buildPreviewHtml({
      draft: debouncedDraft,
      theme,
      cssSource,
      baseUrl,
      imageUrlsByFilename: imageUrlMap,
      imageDir: getImageDir(debouncedDraft),
    });
  }, [debouncedDraft, theme, cssSource, imageUrlMap]);

  // 再描画前にスクロール位置を記憶し、ロード後に復元
  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      try {
        savedScrollY.current = win.scrollY;
      } catch {
        // ignore
      }
    }
  }, [srcDoc]);

  const handleLoad = () => {
    const win = iframeRef.current?.contentWindow;
    if (win && savedScrollY.current > 0) {
      try {
        win.scrollTo(0, savedScrollY.current);
      } catch {
        // ignore
      }
    }
  };

  const targetWidth = TARGET_WIDTHS[widthMode];
  const padding = widthMode === 'mobile' ? 32 : 20;
  const availableW = Math.max(240, containerWidth - padding);
  const scale = targetWidth > availableW ? availableW / targetWidth : 1;
  const iframeHeight = Math.round((containerHeight - (widthMode === 'mobile' ? 24 : 0)) / scale);

  return (
    <div className="preview-stage" ref={containerRef} data-theme-preview={theme}>
      <div
        className={`preview-frame-wrap is-${widthMode}`}
        style={{
          width: `${Math.round(targetWidth * scale)}px`,
          height: `${Math.round(iframeHeight * scale)}px`,
        }}
      >
        <iframe
          ref={iframeRef}
          className="preview-iframe"
          title="るびま記事プレビュー"
          srcDoc={srcDoc}
          onLoad={handleLoad}
          style={{
            width: `${targetWidth}px`,
            height: `${iframeHeight}px`,
            transform: scale < 1 ? `scale(${scale})` : undefined,
            transformOrigin: 'top left',
          }}
        />
      </div>
      {scale < 0.99 && (
        <div className="preview-scale-badge" aria-live="polite">
          {targetWidth}px 相当（{Math.round(scale * 100)}% 表示）
        </div>
      )}
    </div>
  );
}
