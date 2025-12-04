
import React, { useState, useRef, useEffect } from 'react';
import { 
  playPCMChunk,
  resetAudioState, 
  blobToBase64,
  isAudioPlaying,
  setOnAllAudioEnded
} from './services/audioUtils';
import { 
  generateAvatarImage, 
  generateTTSStream, 
  translateText,
  analyzePronunciation 
} from './services/geminiService';
import { 
  Sentence, 
  EvaluationResponse, 
  Gender, 
  DEFAULT_SENTENCES 
} from './types';
import SetupPage, { UserConfig } from './SetupPage';

// Default Avatars from GitHub
const AVATARS = {
  [Gender.Female]: "https://raw.githubusercontent.com/sadikcantuluk/publicAvatar/master/woman.jpeg",
  [Gender.Male]: "https://raw.githubusercontent.com/sadikcantuluk/publicAvatar/master/man.jpeg"
};

// Avatar Videos for speaking animation from GitHub
const AVATAR_VIDEOS = {
  [Gender.Female]: "https://raw.githubusercontent.com/sadikcantuluk/publicAvatar/master/womanVideo.mp4",
  [Gender.Male]: "https://raw.githubusercontent.com/sadikcantuluk/publicAvatar/master/manVideo.mp4"
};

export default function App() {
  // Setup/Config State
  const [isSetupComplete, setIsSetupComplete] = useState(false);
  const [userConfig, setUserConfig] = useState<UserConfig | null>(null);
  
  // State
  const [nativeLang, setNativeLang] = useState('English');
  const [learningLang, setLearningLang] = useState('Spanish');
  const [gender, setGender] = useState<Gender>(Gender.Male);
  const [voice, setVoice] = useState('Puck');
  const [avatarUrl, setAvatarUrl] = useState<string>(AVATARS[Gender.Male]);
  const [avatarGifUrl, setAvatarGifUrl] = useState<string>(AVATAR_VIDEOS[Gender.Male]); // Note: variable name kept for compatibility
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Helper for language display names
  const getLanguageFlag = (lang: string) => {
    const flags: Record<string, string> = {
      'English': '🇬🇧',
      'Spanish': '🇪🇸',
      'French': '🇫🇷',
      'Turkish': '🇹🇷'
    };
    return flags[lang] || '🌍';
  };
  
  const [sentences, setSentences] = useState<Sentence[]>(DEFAULT_SENTENCES['Spanish']);
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // Translation State
  const [showTranslation, setShowTranslation] = useState(false);
  const [translatedText, setTranslatedText] = useState<string>("");
  const [isLoadingTranslation, setIsLoadingTranslation] = useState(false);
  
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPlayingTTS, setIsPlayingTTS] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false); // Ses gerçekten çalıyor mu?
  const [gifsLoaded, setGifsLoaded] = useState(false); // GIF'ler yüklendi mi?
  
  const [feedback, setFeedback] = useState<EvaluationResponse | null>(null);

  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null); // Track stream for cleanup
  const audioChunksRef = useRef<Blob[]>([]);

  // Effects
  useEffect(() => {
    // Initialize theme based on system preference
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

  useEffect(() => {
    // Reset sentences when learning language changes
    setSentences(DEFAULT_SENTENCES[learningLang] || DEFAULT_SENTENCES['Spanish']);
    setCurrentIndex(0);
    setFeedback(null);
    setShowTranslation(false);
    setTranslatedText("");
  }, [learningLang]);

  // When current sentence changes, reset translation
  useEffect(() => {
    setShowTranslation(false);
    setTranslatedText("");
  }, [currentIndex, sentences]);

  // Preload GIFs and static images for smoother animation
  useEffect(() => {
    const preloadImages = async () => {
      console.log("Starting image preload...");
      
      const allAssets = [
        { type: 'image', url: AVATARS[Gender.Male] },
        { type: 'image', url: AVATARS[Gender.Female] },
        { type: 'video', url: AVATAR_VIDEOS[Gender.Male] },
        { type: 'video', url: AVATAR_VIDEOS[Gender.Female] }
      ];
      
      // Preload all assets in parallel
      const loadPromises = allAssets.map(asset => {
        return new Promise<void>((resolve) => {
          if (asset.type === 'image') {
            const img = new Image();
            img.onload = () => {
              console.log(`✓ Loaded image: ${asset.url.substring(asset.url.lastIndexOf('/') + 1)}`);
              resolve();
            };
            img.onerror = () => {
              console.warn(`✗ Failed image: ${asset.url.substring(asset.url.lastIndexOf('/') + 1)}`);
              resolve(); // Don't reject, continue loading others
            };
            img.src = asset.url;
          } else {
            const video = document.createElement('video');
            video.preload = 'auto';
            video.onloadeddata = () => {
              console.log(`✓ Loaded video: ${asset.url.substring(asset.url.lastIndexOf('/') + 1)}`);
              resolve();
            };
            video.onerror = () => {
              console.warn(`✗ Failed video: ${asset.url.substring(asset.url.lastIndexOf('/') + 1)}`);
              resolve(); // Don't reject, continue loading others
            };
            video.src = asset.url;
          }
        });
      });
      
      await Promise.all(loadPromises);
      setGifsLoaded(true);
      console.log("Assets preload complete!");
    };
    
    preloadImages();
  }, []);
  
  // Preload selected gender's video when config is received
  useEffect(() => {
    if (isSetupComplete && avatarGifUrl) {
      console.log("[App] Preloading selected video:", avatarGifUrl);
      const startTime = Date.now();
      setGifsLoaded(false);
      
      // Preload the specific video
      const video = document.createElement('video');
      video.preload = 'auto';
      video.onloadeddata = () => {
        const elapsed = Date.now() - startTime;
        console.log(`[App] ✓ Selected video ready in ${elapsed}ms`);
        setGifsLoaded(true);
      };
      video.onerror = () => {
        console.error("[App] ✗ Failed to load video:", avatarGifUrl);
        setGifsLoaded(true); // Continue anyway
      };
      video.src = avatarGifUrl;
    }
  }, [isSetupComplete, avatarGifUrl]);

  // Control video playback based on isAudioPlaying state
  useEffect(() => {
    if (videoRef.current) {
      if (isAudioPlaying) {
        videoRef.current.currentTime = 0; // Reset to start
        videoRef.current.play().catch(e => console.error("[Video] Play error:", e));
      } else {
        videoRef.current.pause();
        videoRef.current.currentTime = 0; // Reset to start
      }
    }
  }, [isAudioPlaying]);

  // Handlers
  const handleSetupComplete = (config: UserConfig) => {
    setUserConfig(config);
    setNativeLang(config.nativeLang);
    setLearningLang(config.learningLang);
    setGender(config.gender);
    setVoice(config.voice);
    setAvatarUrl(config.avatarUrl);
    setAvatarGifUrl(config.avatarGifUrl);
    setIsSetupComplete(true);
  };

  const handleBackToSetup = () => {
    setIsSetupComplete(false);
    setFeedback(null);
    setCurrentIndex(0);
    resetAudioState();
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleGenerateAvatar = async () => {
    setIsProcessing(true);
    const newAvatar = await generateAvatarImage(gender);
    if (newAvatar) {
      setAvatarUrl(newAvatar);
    }
    setIsProcessing(false);
  };

  const handleGenderChange = (selectedGender: Gender) => {
    setGender(selectedGender);
    if (!avatarUrl.startsWith('data:')) {
        setAvatarUrl(AVATARS[selectedGender]);
    } else {
        setAvatarUrl(AVATARS[selectedGender]);
    }
  };

  const handleToggleTranslation = async () => {
    if (showTranslation) {
        setShowTranslation(false);
        return;
    }
    
    // If we already have the translation, just show it
    if (translatedText) {
        setShowTranslation(true);
        return;
    }

    // Otherwise fetch it
    setIsLoadingTranslation(true);
    const currentSentence = sentences[currentIndex].text;
    const translation = await translateText(currentSentence, learningLang, nativeLang);
    setTranslatedText(translation);
    setShowTranslation(true);
    setIsLoadingTranslation(false);
  };

  const handleListen = async () => {
    if (isPlayingTTS) {
      console.log("[TTS] Already playing, ignoring click");
      return;
    }
    
    // Check if video is loaded before starting
    if (!gifsLoaded) {
      console.log("[TTS] Waiting for video to load...");
      alert('⚠️ Please wait\n\nAvatar video is still loading. Please try again in a moment.');
      return;
    }
    
    // UI'yi hazırla ve butonu hemen devre dışı bırak
    setIsPlayingTTS(true);
    setIsAudioPlaying(false); // GIF henüz başlamasın
    
    // Önce mevcut sesi tamamen durdur (AWAIT ile bekle)
    await resetAudioState();
    
    // Tüm sesler bittiğinde animasyonu durdur
    setOnAllAudioEnded(() => {
      console.log("[TTS] All audio ended, stopping video");
      setIsAudioPlaying(false);
      setIsPlayingTTS(false);
      // Pause video
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0; // Reset to start
      }
    });

    try {
        const currentSentence = sentences[currentIndex].text;
        console.log(`[TTS] Starting for: "${currentSentence}"`);
        const startTime = Date.now();
        
        const stream = generateTTSStream(currentSentence, gender, learningLang, voice);
        
        // Timeout mechanism (30 seconds max)
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('TTS_TIMEOUT')), 30000);
        });
        
        const streamPromise = (async () => {
          let isFirstChunk = true;
          let chunkCount = 0;
          let firstChunkTime = 0;
          
          for await (const chunk of stream) {
              chunkCount++;
              
              if (isFirstChunk) {
                  isFirstChunk = false;
                  firstChunkTime = Date.now() - startTime;
                  console.log(`[TTS] First chunk in ${firstChunkTime}ms, starting playback`);
                  
                  // İlk chunk'ı çalmaya başla ve SONRA video'yu başlat
                  await playPCMChunk(chunk, 24000);
                  setIsAudioPlaying(true); // Ses çalmaya başladıktan sonra video başlasın
                  // Play video
                  if (videoRef.current) {
                    videoRef.current.currentTime = 0; // Reset to start
                    videoRef.current.play().catch(e => console.error("[Video] Play error:", e));
                  }
              } else {
                  // Diğer chunk'ları sıraya ekle (non-blocking)
                  playPCMChunk(chunk, 24000).catch(e => console.error("Playback error:", e));
              }
          }
          
          console.log(`[TTS] Complete: ${chunkCount} chunks, first in ${firstChunkTime}ms, total ${Date.now() - startTime}ms`);
        })();
        
        await Promise.race([streamPromise, timeoutPromise]);
        
    } catch (e: any) {
        console.error("[TTS] Error:", e);
        setIsAudioPlaying(false);
        setIsPlayingTTS(false);
        
        // Check for quota exceeded error
        if (e?.message === 'QUOTA_EXCEEDED' || e?.message?.includes('429') || e?.message?.includes('quota')) {
          alert('⚠️ Daily TTS Quota Exceeded\n\nYour daily limit (100 requests) has been reached.\n\nSolutions:\n• Wait until tomorrow (quota resets)\n• Upgrade billing for higher limits\n• Visit: https://ai.dev/usage?tab=rate-limit');
        } else if (e?.message === 'TTS_TIMEOUT') {
          alert('⚠️ TTS Timeout\n\nThe speech generation took too long (>30s).\n\nThis may be due to:\n• API rate limits\n• Network issues\n• High server load\n\nPlease try again.');
        }
    }
  };

  const startRecording = async () => {
    setFeedback(null);
    // Stop any playing audio before recording
    await resetAudioState();
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000
        } 
      });
      streamRef.current = stream;

      // Use webm format for better compatibility
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/wav';
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
        audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        console.log("Recording complete, blob size:", audioBlob.size, "type:", mimeType);
        await handleAnalysis(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Microphone access denied.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      setIsRecording(false);
    }
  };

  const handleAnalysis = async (audioBlob: Blob) => {
    setIsProcessing(true);
    console.log("=== Starting Analysis ===");
    console.log("Audio blob size:", audioBlob.size, "type:", audioBlob.type);
    
    // Check if audio is too small
    if (audioBlob.size < 1000) {
      console.error("Audio blob is too small:", audioBlob.size);
      alert("⚠️ Recording too short\n\nPlease record for at least 1-2 seconds.");
      setIsProcessing(false);
      return;
    }
    
    try {
    const base64Audio = await blobToBase64(audioBlob);
      console.log("Base64 audio length:", base64Audio.length);
      
    const currentSentence = sentences[currentIndex].text;
      console.log("Analyzing sentence:", currentSentence);
    
    const result = await analyzePronunciation(
      nativeLang, 
      learningLang, 
      currentSentence, 
      base64Audio, 
      gender
    );

      console.log("Analysis result:", result);

    if (result) {
      setFeedback(result);
      } else {
        // Fallback if null returned
        setFeedback({
          evaluation: {
            score: 0,
            issues: [],
            examples: [],
            tips: "Could not analyze your recording.",
            repetition_suggestions: [],
            message: "Please try recording again."
          }
        });
      }
    } catch (error: any) {
      console.error("Analysis error:", error);
      
      // Check for quota errors
      const errorMsg = error?.message || '';
      if (errorMsg.includes('429') || 
          errorMsg.includes('quota') || 
          errorMsg.includes('RESOURCE_EXHAUSTED')) {
        alert('⚠️ Daily Analysis Quota Exceeded\n\nYour daily limit has been reached.\n\nSolutions:\n• Wait until tomorrow (quota resets)\n• Upgrade billing for higher limits');
      }
      
      setFeedback({
        evaluation: {
          score: 0,
          issues: [],
          examples: [],
          tips: "An error occurred during analysis. This may be due to:\n1. Audio quality issues\n2. API quota limits\n3. Network problems",
          repetition_suggestions: [],
          message: errorMsg.substring(0, 100) || "Please try again."
        }
      });
    }
    
    setIsProcessing(false);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return { text: 'text-green-600', bg: 'bg-green-100', border: 'border-green-200' };
    if (score >= 50) return { text: 'text-yellow-600', bg: 'bg-yellow-100', border: 'border-yellow-200' };
    return { text: 'text-red-600', bg: 'bg-red-100', border: 'border-red-200' };
  };

  // Show setup page if not completed
  if (!isSetupComplete) {
    return <SetupPage onComplete={handleSetupComplete} />;
  }

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden antialiased bg-background-light dark:bg-background-dark text-text-primary-light dark:text-text-primary-dark font-display transition-colors duration-300">
      <div className="w-full max-w-md mx-auto p-4 space-y-6 relative">
        
        {/* Back to Setup Button */}
        <button
            onClick={handleBackToSetup}
            className="absolute top-4 left-4 p-2 rounded-full text-text-secondary-light dark:text-text-secondary-dark hover:bg-black/5 dark:hover:bg-white/10 transition-colors z-10"
            aria-label="Back to Setup"
            title="Back to Setup"
        >
             <span className="material-symbols-outlined">arrow_back</span>
        </button>
        
        {/* Theme Toggle */}
        <button
            onClick={toggleTheme}
            className="absolute top-4 right-4 p-2 rounded-full text-text-secondary-light dark:text-text-secondary-dark hover:bg-black/5 dark:hover:bg-white/10 transition-colors z-10"
            aria-label="Toggle Dark Mode"
            title={theme === 'light' ? "Switch to Dark Mode" : "Switch to Light Mode"}
        >
             <span className="material-symbols-outlined">
                {theme === 'light' ? 'dark_mode' : 'light_mode'}
            </span>
        </button>

        {/* Header */}
        <header className="text-center pt-6 pb-2">
          <h1 className="text-3xl font-bold leading-tight text-primary">Sualingo</h1>
          <div className="flex items-center justify-center gap-3 mt-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-card-light dark:bg-card-dark rounded-lg border border-border-light dark:border-border-dark">
              <span className="text-lg">{getLanguageFlag(nativeLang)}</span>
              <span className="font-medium text-sm">{nativeLang}</span>
            </div>
            <span className="material-symbols-outlined text-text-secondary-light dark:text-text-secondary-dark text-xl">arrow_forward</span>
            <div className="flex items-center gap-2 px-4 py-2 bg-card-light dark:bg-card-dark rounded-lg border border-border-light dark:border-border-dark">
              <span className="text-lg">{getLanguageFlag(learningLang)}</span>
              <span className="font-medium text-sm">{learningLang}</span>
            </div>
          </div>
        </header>

        {/* Avatar Section */}
        <section className="flex flex-col items-center space-y-4 py-4">
          <div className="relative group">
            {/* Loading indicator while video loads */}
            {!gifsLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-primary/10 rounded-full z-10">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                  <p className="text-xs text-text-secondary-light dark:text-text-secondary-dark">Loading...</p>
                </div>
              </div>
            )}
            <div className={`w-48 h-48 rounded-full border-4 border-white dark:border-card-dark overflow-hidden shadow-xl bg-primary/20 transition-all duration-200 ${
              isAudioPlaying ? 'scale-105 ring-4 ring-primary/30' : ''
            }`}>
              {/* Statik resim - ses çalmıyorken */}
              {!isAudioPlaying && (
                <img 
                  src={avatarUrl}
                  alt="Avatar"
                  className="w-full h-full object-cover rounded-full"
                  loading="eager"
                />
              )}
              {/* Video - sadece ses çalarken */}
              {isAudioPlaying && gifsLoaded && (
                <video
                  ref={videoRef}
                  src={avatarGifUrl}
                  className="w-full h-full object-cover rounded-full"
                  loop
                  muted
                  playsInline
                  onError={(e) => {
                    console.error("[App] Video failed to load, falling back to static");
                    // Fallback to static image on error
                    const videoElement = e.currentTarget as HTMLVideoElement;
                    const img = document.createElement('img');
                    img.src = avatarUrl;
                    img.className = "w-full h-full object-cover rounded-full";
                    videoElement.parentElement?.replaceChild(img, videoElement);
                  }}
                />
              )}
            </div>
          </div>
        </section>

        {/* Sentence Practice Card */}
        <div className="bg-card-light dark:bg-card-dark rounded-xl shadow-sm border border-border-light dark:border-border-dark p-6 space-y-4">
          <div className="flex justify-between items-center">
             <p className="text-sm font-medium text-text-secondary-light dark:text-text-secondary-dark">Sentence Practice</p>
          </div>
         
          <div className="relative flex items-center justify-between gap-2">
            <button 
                onClick={() => {
                    setCurrentIndex(prev => Math.max(0, prev - 1));
                    setFeedback(null);
                }}
                disabled={currentIndex === 0}
                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 transition-colors"
            >
              <span className="material-symbols-outlined">chevron_left</span>
            </button>
            
            <div className="flex-1 text-center min-h-[4rem] flex flex-col justify-center">
              <p className="text-xl font-medium leading-tight">{sentences[currentIndex]?.text}</p>
              
              <div className="min-h-[1.5rem] mt-2 flex items-center justify-center">
                {isLoadingTranslation ? (
                    <span className="text-xs text-primary animate-pulse">Translating...</span>
                ) : showTranslation ? (
                    <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark animate-fadeIn">
                      {translatedText}
                    </p>
                ) : null}
              </div>
            </div>

            <button 
                 onClick={() => {
                    setCurrentIndex(prev => Math.min(sentences.length - 1, prev + 1));
                    setFeedback(null);
                 }}
                 disabled={currentIndex === sentences.length - 1}
                 className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 transition-colors"
            >
              <span className="material-symbols-outlined">chevron_right</span>
            </button>
          </div>

          <div className="flex justify-center">
            <button 
                onClick={handleToggleTranslation}
                className="text-primary text-sm font-medium hover:underline"
                disabled={isLoadingTranslation}
            >
              {showTranslation ? 'Hide Translation' : 'Show Translation'}
            </button>
          </div>
        </div>

        {/* Controls */}
        <section className="flex justify-center items-center gap-6 py-2">
          {/* Listen (TTS) */}
          <button 
            onClick={handleListen}
            disabled={isPlayingTTS || isRecording || isProcessing}
            className={`flex h-16 w-16 items-center justify-center rounded-full transition-all ${
                isPlayingTTS ? 'bg-primary text-white scale-110' : 'bg-primary/20 text-primary hover:scale-105 active:scale-95'
            }`}
          >
            <span className="material-symbols-outlined text-3xl">
                {isPlayingTTS ? 'graphic_eq' : 'volume_up'}
            </span>
          </button>

          {/* Record (Mic) */}
          <button 
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isPlayingTTS || isProcessing}
            className={`flex h-20 w-20 items-center justify-center rounded-full shadow-lg transition-all ${
                isRecording 
                ? 'bg-red-500 text-white scale-110 animate-pulse' 
                : 'bg-accent text-white hover:scale-105 active:scale-95'
            }`}
          >
            <span className="material-symbols-outlined text-4xl">
                {isRecording ? 'stop' : 'mic'}
            </span>
          </button>
        </section>

        {/* New Colorful & Simple Feedback Card */}
        {feedback && (() => {
           const colors = getScoreColor(feedback.evaluation.score);
           return (
            <div className={`rounded-xl shadow-lg border-2 p-6 space-y-4 animate-slideUp bg-card-light dark:bg-card-dark ${colors.border}`}>
                
                {/* Score & Message Header */}
                <div className="flex flex-col items-center text-center space-y-2">
                    <div className={`flex items-center justify-center w-20 h-20 rounded-full border-4 ${colors.border} ${colors.bg}`}>
                        <span className={`text-3xl font-bold ${colors.text}`}>
                            {feedback.evaluation.score}
                        </span>
                    </div>
                    <p className={`text-lg font-medium ${colors.text}`}>
                        {feedback.evaluation.message}
                    </p>
                </div>

                {/* Issues as Tags */}
                {feedback.evaluation.issues.length > 0 && (
                     <div className="flex flex-wrap gap-2 justify-center">
                        {feedback.evaluation.issues.map((issue, idx) => (
                            <span key={idx} className="px-3 py-1 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-300 rounded-full text-sm font-medium border border-red-100 dark:border-red-800">
                                {issue}
                            </span>
                        ))}
                     </div>
                )}

                {/* Simple Tips */}
                {feedback.evaluation.tips && (
                    <div className="bg-primary/5 dark:bg-primary/10 p-4 rounded-xl text-center">
                        <p className="text-primary text-sm font-medium">
                            💡 {feedback.evaluation.tips}
                        </p>
                    </div>
                )}
            </div>
           );
        })()}
        
        {/* Loading State Overlay */}
        {isProcessing && !isRecording && (
            <div className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center">
                 <div className="bg-white dark:bg-card-dark p-4 rounded-xl shadow-lg flex items-center gap-3">
                    <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
                    <span className="text-sm font-medium">Consulting Gemini...</span>
                 </div>
            </div>
        )}

        {/* Footer */}
        <footer className="text-center py-6">
          <p className="text-xs text-text-secondary-light dark:text-text-secondary-dark">Powered by Google Gemini 2.5 & 3.0</p>
        </footer>
      </div>
    </div>
  );
}
