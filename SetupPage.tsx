import React, { useState, useEffect } from 'react';
import { Gender } from './types';
import { generateTTSStream } from './services/geminiService';
import { playPCMChunk, resetAudioState, setOnAllAudioEnded } from './services/audioUtils';

interface SetupPageProps {
  onComplete: (config: UserConfig) => void;
}

export interface UserConfig {
  nativeLang: string;
  learningLang: string;
  gender: Gender;
  voice: string;
  avatarUrl: string;
  avatarGifUrl: string;
}

// Avatar images from GitHub
const AVATARS = {
  [Gender.Female]: "https://raw.githubusercontent.com/sadikcantuluk/publicAvatar/master/woman.jpeg",
  [Gender.Male]: "https://raw.githubusercontent.com/sadikcantuluk/publicAvatar/master/man.jpeg"
};

// Avatar videos from GitHub
const AVATAR_VIDEOS = {
  [Gender.Female]: "https://raw.githubusercontent.com/sadikcantuluk/publicAvatar/master/womanVideo.mp4",
  [Gender.Male]: "https://raw.githubusercontent.com/sadikcantuluk/publicAvatar/master/manVideo.mp4"
};

// Available voices for each gender (strictly separated)
const MALE_VOICES = ['Puck', 'Charon', 'Fenrir'];
const FEMALE_VOICES = ['Kore', 'Aoede', 'Puck'];

export default function SetupPage({ onComplete }: SetupPageProps) {
  const [nativeLang, setNativeLang] = useState('English');
  const [learningLang, setLearningLang] = useState('Spanish');
  const [gender, setGender] = useState<Gender>(Gender.Male);
  const [selectedVoice, setSelectedVoice] = useState('Puck');
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [previewingVoice, setPreviewingVoice] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);

  // Preload all avatars and GIFs on mount
  useEffect(() => {
    const preloadAssets = async () => {
      console.log("[Setup] Preloading avatars and GIFs...");
      const startTime = Date.now();
      
      const assetsToLoad = [
        { type: 'image', src: AVATARS[Gender.Male] },
        { type: 'image', src: AVATARS[Gender.Female] },
        { type: 'video', src: AVATAR_VIDEOS[Gender.Male] },
        { type: 'video', src: AVATAR_VIDEOS[Gender.Female] }
      ];
      
      const loadPromises = assetsToLoad.map((asset, index) => {
        return new Promise<void>((resolve) => {
          if (asset.type === 'image') {
            const img = new Image();
            img.onload = () => {
              setLoadingProgress(((index + 1) / assetsToLoad.length) * 100);
              console.log(`[Setup] ✓ Loaded image: ${asset.src}`);
              resolve();
            };
            img.onerror = () => {
              console.error(`[Setup] ✗ Failed to load image: ${asset.src}`);
              resolve(); // Don't block on error
            };
            img.src = asset.src;
          } else {
            const video = document.createElement('video');
            video.preload = 'auto';
            video.onloadeddata = () => {
              setLoadingProgress(((index + 1) / assetsToLoad.length) * 100);
              console.log(`[Setup] ✓ Loaded video: ${asset.src}`);
              resolve();
            };
            video.onerror = () => {
              console.error(`[Setup] ✗ Failed to load video: ${asset.src}`);
              resolve(); // Don't block on error
            };
            video.src = asset.src;
          }
        });
      });
      
      await Promise.all(loadPromises);
      
      const elapsed = Date.now() - startTime;
      console.log(`[Setup] All assets loaded in ${elapsed}ms`);
      setAssetsLoaded(true);
    };
    
    preloadAssets();
  }, []);

  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Update default voice when gender changes
  useEffect(() => {
    setSelectedVoice(gender === Gender.Male ? 'Puck' : 'Kore');
  }, [gender]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handlePreviewVoice = async (voice: string) => {
    // Stop any currently playing audio immediately
    await resetAudioState();
    
    // If clicking the same voice that's playing, just stop it
    if (previewingVoice === voice && isPlayingPreview) {
      setIsPlayingPreview(false);
      setPreviewingVoice(null);
      return;
    }
    
    setIsPlayingPreview(true);
    setPreviewingVoice(voice);
    
    setOnAllAudioEnded(() => {
      setIsPlayingPreview(false);
      setPreviewingVoice(null);
    });

    try {
      // Ultra-short preview text for fastest response (2-3 words only)
      const previewText = 'Hello world!';
      
      console.log(`[Voice Preview] Starting for ${voice}...`);
      const startTime = Date.now();
      
      const stream = generateTTSStream(previewText, gender, 'English', voice);
      
      // Timeout mechanism (15 seconds max)
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('PREVIEW_TIMEOUT')), 15000);
      });
      
      const streamPromise = (async () => {
        let chunkCount = 0;
        for await (const chunk of stream) {
          chunkCount++;
          if (chunkCount === 1) {
            const elapsed = Date.now() - startTime;
            console.log(`[Voice Preview] First chunk in ${elapsed}ms`);
          }
          playPCMChunk(chunk, 24000).catch(e => console.error("Preview playback error:", e));
        }
        console.log(`[Voice Preview] Completed in ${Date.now() - startTime}ms, ${chunkCount} chunks`);
      })();
      
      await Promise.race([streamPromise, timeoutPromise]);
      
    } catch (e: any) {
      console.error("Preview error:", e);
      setIsPlayingPreview(false);
      setPreviewingVoice(null);
      
      if (e?.message === 'PREVIEW_TIMEOUT') {
        alert('⚠️ Voice Preview Timeout\n\nThe preview took too long to load.\n\nThis may be due to:\n• API rate limits\n• Network issues\n• High server load\n\nPlease try again in a moment.');
      } else if (e?.message === 'QUOTA_EXCEEDED' || e?.message?.includes('429')) {
        alert('⚠️ Daily Voice Quota Exceeded\n\nYour daily limit has been reached.\n\nPlease wait until tomorrow or upgrade billing.');
      }
    }
  };

  const handleStart = () => {
    if (!assetsLoaded) {
      alert('⚠️ Please wait\n\nAssets are still loading. Please wait a moment.');
      return;
    }
    
    const config: UserConfig = {
      nativeLang,
      learningLang,
      gender,
      voice: selectedVoice,
      avatarUrl: AVATARS[gender],
      avatarGifUrl: AVATAR_VIDEOS[gender] // Video URL'ini de gönder (eski isim korundu uyumluluk için)
    };
    onComplete(config);
  };

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden antialiased bg-background-light dark:bg-background-dark text-text-primary-light dark:text-text-primary-dark font-display transition-colors duration-300">
      {/* Loading overlay */}
      {!assetsLoaded && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-8 max-w-md w-full mx-4">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 text-center">
              Loading Assets...
            </h3>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mb-2">
              <div 
                className="bg-primary h-3 rounded-full transition-all duration-300"
                style={{ width: `${loadingProgress}%` }}
              />
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
              {Math.round(loadingProgress)}% - Preloading avatars and videos
            </p>
          </div>
        </div>
      )}
      
      <div className="w-full max-w-md mx-auto p-4 space-y-6 relative">
        
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="absolute top-4 right-4 p-2 rounded-full text-text-secondary-light dark:text-text-secondary-dark hover:bg-black/5 dark:hover:bg-white/10 transition-colors z-10"
          aria-label="Toggle Dark Mode"
        >
          <span className="material-symbols-outlined">
            {theme === 'light' ? 'dark_mode' : 'light_mode'}
          </span>
        </button>

        {/* Header */}
        <header className="text-center pt-12">
          <h1 className="text-4xl font-bold leading-tight text-primary mb-2">Welcome to Sualingo</h1>
          <p className="text-text-secondary-light dark:text-text-secondary-dark text-base">Let's personalize your learning experience</p>
        </header>

        {/* Avatar Preview */}
        <section className="flex flex-col items-center space-y-4 py-4">
          <div className="relative">
            <div className="w-40 h-40 rounded-full border-4 border-white dark:border-card-dark overflow-hidden shadow-xl bg-primary/20">
              <img 
                src={AVATARS[gender]}
                alt="Avatar" 
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Gender Selection */}
          <div className="flex bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-1 w-full max-w-xs">
            {(['Male', 'Female'] as const).map((g) => (
              <button
                key={g}
                onClick={() => setGender(g === 'Male' ? Gender.Male : Gender.Female)}
                className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all ${
                  gender === (g === 'Male' ? Gender.Male : Gender.Female)
                    ? 'bg-primary text-white shadow-md' 
                    : 'text-text-secondary-light dark:text-text-secondary-dark hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </section>

        {/* Language Selection */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-center">Select Languages</h2>
          
          <div className="flex flex-col gap-4">
            <label className="flex flex-col">
              <span className="text-sm font-medium pb-2">I speak</span>
              <div className="relative">
                <select 
                  value={nativeLang}
                  onChange={(e) => setNativeLang(e.target.value)}
                  className="appearance-none w-full rounded-xl bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark p-4 pr-10 focus:ring-2 focus:ring-primary/50 outline-none transition-all"
                >
                  <option>English</option>
                  <option>Spanish</option>
                  <option>French</option>
                  <option>Turkish</option>
                </select>
                <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-text-secondary-light">expand_more</span>
              </div>
            </label>

            <label className="flex flex-col">
              <span className="text-sm font-medium pb-2">I want to learn</span>
              <div className="relative">
                <select 
                  value={learningLang}
                  onChange={(e) => setLearningLang(e.target.value)}
                  className="appearance-none w-full rounded-xl bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark p-4 pr-10 focus:ring-2 focus:ring-primary/50 outline-none transition-all"
                >
                  <option>Spanish</option>
                  <option>English</option>
                  <option>French</option>
                  <option>Turkish</option>
                </select>
                <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-text-secondary-light">expand_more</span>
              </div>
            </label>
          </div>
        </section>

        {/* Voice Selection */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-center">
            Choose Your {gender === Gender.Male ? 'Male' : 'Female'} Voice
          </h2>
          
          {/* Grid Layout - 3 columns */}
          <div className="grid grid-cols-3 gap-3">
            {(gender === Gender.Male ? MALE_VOICES : FEMALE_VOICES).map((voice) => (
              <div 
                key={voice}
                onClick={() => setSelectedVoice(voice)}
                className={`p-3 rounded-xl border-2 transition-all cursor-pointer ${
                  selectedVoice === voice 
                    ? 'border-primary bg-primary/10 shadow-lg' 
                    : 'border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark hover:border-primary/50'
                }`}
              >
                <div className="flex flex-col items-center gap-2">
                  {/* Voice Icon */}
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    selectedVoice === voice ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800 text-primary'
                  }`}>
                    <span className="material-symbols-outlined text-xl">
                      {gender === Gender.Male ? 'man' : 'woman'}
                    </span>
                  </div>
                  
                  {/* Voice Name */}
                  <span className={`font-medium text-xs text-center ${
                    selectedVoice === voice ? 'text-primary' : ''
                  }`}>
                    {voice}
                  </span>
                  
                  {/* Preview Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePreviewVoice(voice);
                    }}
                    className={`w-full py-1.5 rounded-lg transition-all ${
                      previewingVoice === voice 
                        ? 'bg-primary text-white' 
                        : 'bg-gray-100 dark:bg-gray-800 text-primary hover:bg-primary/20'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">
                      {previewingVoice === voice ? 'graphic_eq' : 'play_arrow'}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
          
          <p className="text-xs text-center text-text-secondary-light dark:text-text-secondary-dark">
            Tap play to preview voice
          </p>
        </section>

        {/* Start Button */}
        <button
          onClick={handleStart}
          className="w-full bg-primary text-white py-4 rounded-xl font-semibold text-lg hover:bg-primary/90 transition-all shadow-lg hover:shadow-xl active:scale-95"
        >
          Start Learning
        </button>

        {/* Footer */}
        <footer className="text-center py-4">
          <p className="text-xs text-text-secondary-light dark:text-text-secondary-dark">Powered by Google Gemini 2.5 & 3.0</p>
        </footer>
      </div>
    </div>
  );
}

