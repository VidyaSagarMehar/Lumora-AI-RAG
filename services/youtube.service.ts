import { YoutubeTranscript } from "youtube-transcript";

export type YouTubeMetadata = {
  title: string;
  channelName: string;
  thumbnailUrl: string;
  videoId: string;
  videoUrl: string;
};

export async function getYouTubeVideoId(url: string): Promise<string> {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);

  if (match && match[2].length === 11) {
    return match[2];
  } else {
    throw new Error("Invalid YouTube URL.");
  }
}

export async function fetchYouTubeMetadata(url: string): Promise<YouTubeMetadata> {
  const videoId = await getYouTubeVideoId(url);
  const oEmbedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;

  try {
    const res = await fetch(oEmbedUrl);
    if (!res.ok) {
      throw new Error("Could not fetch YouTube metadata.");
    }
    const data = await res.json();

    return {
      title: data.title,
      channelName: data.author_name,
      thumbnailUrl: data.thumbnail_url,
      videoId,
      videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
    };
  } catch (error) {
    throw new Error("Failed to fetch YouTube metadata. Make sure the video is public.");
  }
}

function formatDuration(ms: number) {
  const seconds = Math.floor(ms / 1000);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export async function fetchYouTubeTranscriptText(url: string): Promise<string> {
  const videoId = await getYouTubeVideoId(url);

  let transcriptObj;
  try {
    // Try the native library first (works reliably locally)
    transcriptObj = await YoutubeTranscript.fetchTranscript(videoId);
  } catch (error) {
    console.log("Native transcript fetch failed (likely Vercel IP block), falling back to proxy...", error);
    try {
      // Fallback for Vercel/Serverless environments
      transcriptObj = await fetchTranscriptFallback(videoId);
    } catch (fallbackError) {
      console.error("Fallback transcript fetch error:", fallbackError);
      throw new Error("Failed to fetch transcript. The video might not have captions enabled.");
    }
  }

  if (!transcriptObj || transcriptObj.length === 0) {
    throw new Error("Failed to fetch transcript. The video might not have captions enabled.");
  }

  // Convert to a raw string format that includes timestamps
  // format: 0:01\nText here\n\n0:05\nNext text
  const rawText = transcriptObj.map((t: any) => {
    const startTime = formatDuration(t.offset);
    // Clean up encoded HTML entities like &amp; or &#39;
    const text = t.text.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
    return `${startTime}\n${text}`;
  }).join("\n\n");

  return rawText;
}

async function fetchTranscriptFallback(videoId: string) {
  const targetUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36';
  
  // 1. Try direct fetch with a spoofed Chrome User-Agent (often bypasses Vercel's default Node-fetch block)
  // 2. Try codetabs proxy
  // 3. Try allorigins proxy
  const fetchStrategies = [
    () => fetch(targetUrl, { headers: { 'User-Agent': userAgent, 'Accept-Language': 'en-US,en;q=0.9' } }),
    () => fetch(`https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(targetUrl)}`),
    () => fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`)
  ];

  let html = "";
  for (const strategy of fetchStrategies) {
    try {
      const res = await strategy();
      if (res.ok) {
        const text = await res.text();
        if (text.includes('ytInitialPlayerResponse')) {
          html = text;
          break; // Found a working strategy!
        }
      }
    } catch (e) {
      console.log("A transcript fetch strategy failed, trying next...");
    }
  }

  const match = html.match(/ytInitialPlayerResponse\s*=\s*({.+?})\s*;/);
  if (!match) throw new Error("No ytInitialPlayerResponse found using any strategy");

  const playerResponse = JSON.parse(match[1]);
  const tracks = playerResponse?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
  if (!tracks || tracks.length === 0) throw new Error("No captions found in player response");

  // Prefer English track if available, else first track
  const track = tracks.find((t: any) => t.languageCode === 'en') || tracks[0];

  const xmlRes = await fetch(track.baseUrl);
  if (!xmlRes.ok) throw new Error("Failed to fetch XML transcript data");
  const xmlText = await xmlRes.text();

  // Parse YouTube's XML format: <text start="1.5" dur="3.0">Hello</text>
  const textNodes = [...xmlText.matchAll(/<text[^>]*?(?:start="([^"]+)"|t="([^"]+)")(?:[^>]*?)>([\s\S]*?)<\/text>/g)];
  
  if (textNodes.length === 0) throw new Error("Failed to parse XML transcript");

  return textNodes.map(match => {
    const startStr = match[1] || match[2];
    const start = parseFloat(startStr) * 1000; // Convert to ms
    const text = match[3]
      .replace(/(<([^>]+)>)/gi, "") // remove any inner tags
      .replace(/&amp;/g, '&')
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"');
    return { offset: start, text };
  });
}
