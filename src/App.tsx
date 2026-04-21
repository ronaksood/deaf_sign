import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useMediaPipe } from './hooks/useMediaPipe';
import { detectSign, getHandCenter } from './lib/signDetection';
import { signLevels, type SignType } from './data/signLevels';
import { cn } from './lib/utils';

type GameState = 'MAP' | 'INVITATION' | 'SHADOW_GUIDE' | 'MAGIC_TRIGGER' | 'REVEAL' | 'DANCE_OFF';

const HEADING_FONT = '"Fredoka One", "Arial Rounded MT Bold", "Varela Round", "Comic Sans MS", sans-serif';
const BODY_FONT = '"Nunito", "Quicksand", "Segoe UI Rounded", "Comic Sans MS", sans-serif';

// --- DYNAMIC 2D SVG GUIDE HAND ---
const GuideHand = ({ sign, glowIntensity = 0 }: { sign: SignType, glowIntensity?: number }) => {
  const iUp = ['one', 'peace', 'water', 'highfive', 'love', 'spider'].includes(sign);
  const mUp = ['peace', 'water', 'highfive', 'fox', 'spider'].includes(sign);
  const rUp = ['water', 'highfive', 'fox'].includes(sign);
  const pUp = ['highfive', 'ice', 'love', 'fox', 'spider'].includes(sign);
  const tUp = ['highfive', 'love', 'super'].includes(sign);

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_20px_rgba(255,255,255,0.8)] overflow-visible">
      <motion.circle cx="50" cy="50" r="45" fill="none" stroke="#fbcfe8" strokeWidth="4" opacity={glowIntensity} style={{ scale: 1 + glowIntensity * 0.15 }} />
      <circle cx="50" cy="50" r="45" fill="rgba(255,255,255,0.2)" stroke="#fff" strokeWidth="4" />
      <rect x="32" y="45" width="36" height="35" rx="10" fill="#fbcfe8" />
      <rect x="34" y={iUp ? 15 : 45} width="8" height={iUp ? 35 : 15} rx="4" fill={iUp ? "#fbcfe8" : "#f472b6"} />
      <rect x="46" y={mUp ? 10 : 45} width="8" height={mUp ? 40 : 15} rx="4" fill={mUp ? "#fbcfe8" : "#f472b6"} />
      <rect x="58" y={rUp ? 15 : 45} width="8" height={rUp ? 35 : 15} rx="4" fill={rUp ? "#fbcfe8" : "#f472b6"} />
      <rect x="70" y={pUp ? 25 : 45} width="8" height={pUp ? 25 : 15} rx="4" fill={pUp ? "#fbcfe8" : "#f472b6"} />
      <path d={tUp ? "M 32 50 C 15 40, 10 30, 20 20" : "M 32 60 C 15 60, 20 75, 50 70"} fill="none" stroke={tUp ? "#fbcfe8" : "#f472b6"} strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>('MAP');
  const [currentLevel, setCurrentLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [signStartTime, setSignStartTime] = useState<number | null>(null);

  const { videoRef, isReady, results } = useMediaPipe();
  
  const levelData = signLevels.find(l => l.id === currentLevel) || signLevels[0];

  const handCenter = useMemo(() => getHandCenter(results), [results]);
  const isSignDetected = useMemo(() => detectSign(results, levelData.sign), [results, levelData.sign]);
  const signHeldTime = signStartTime ? Date.now() - signStartTime : 0;

  // State Machine Timers
  useEffect(() => {
    if (gameState === 'INVITATION') {
      const t = window.setTimeout(() => setGameState('SHADOW_GUIDE'), 3200);
      return () => window.clearTimeout(t);
    }
  }, [gameState]);

  useEffect(() => {
    if (gameState !== 'SHADOW_GUIDE') {
      setSignStartTime(null);
      return;
    }

    if (isSignDetected && signStartTime === null) {
      setSignStartTime(Date.now());
      return;
    }

    if (!isSignDetected && signStartTime !== null) {
      setSignStartTime(null);
    }
  }, [gameState, isSignDetected, signStartTime]);

  useEffect(() => {
    if (gameState === 'SHADOW_GUIDE' && signHeldTime > 1500) {
      setGameState('MAGIC_TRIGGER');
      setSignStartTime(null);
    }
  }, [gameState, signHeldTime]);

  useEffect(() => {
    if (gameState === 'MAGIC_TRIGGER') {
      triggerLuminaCrush();
      const t = window.setTimeout(() => setGameState('REVEAL'), 3000);
      return () => window.clearTimeout(t);
    }
  }, [gameState]);

  useEffect(() => {
    if (gameState === 'REVEAL') {
      const t = window.setTimeout(() => setGameState('DANCE_OFF'), 4500);
      return () => window.clearTimeout(t);
    }
  }, [gameState]);

  useEffect(() => {
    if (gameState !== 'DANCE_OFF' || !handCenter) return;
    const chance = Math.random();
    if (chance > 0.86) {
      setScore((s) => s + 1);
      if (chance > 0.94) {
        confetti({ particleCount: 24, spread: 70, origin: { x: handCenter.x, y: handCenter.y }, colors: ['#fde047', '#38bdf8', '#f472b6', '#a3e635'] });
      }
    }
  }, [gameState, handCenter]);

  const handleLevelSelect = (level: number) => {
    setCurrentLevel(level);
    setGameState('INVITATION');
  };

  const handleReturnToMap = () => {
    if (currentLevel < 10) setCurrentLevel(prev => prev + 1);
    setGameState('MAP');
  };

  return (
    <div className="relative h-screen w-full overflow-hidden bg-sky-200 touch-none">
      
      {/* Garden Background Theme */}
      <img src="/gardenbg2.jpeg" alt="Garden Theme" className="absolute inset-0 h-full w-full object-cover scale-105 blur-[2px] z-[-2]" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0f172a]/80 via-[#1e1b4b]/80 to-[#312e81]/90 z-[-1]" /> 

      {/* Video persists to prevent MediaPipe drops, opacity toggles visibility */}
      <video
        ref={videoRef}
        className={cn(
          'absolute inset-0 h-full w-full -scale-x-100 object-cover transition-all duration-1000 ease-out z-0',
          gameState === 'REVEAL' ? 'opacity-0 scale-110' : 'opacity-80 scale-100',
          gameState === 'SHADOW_GUIDE' && !isSignDetected ? 'blur-[4px] brightness-125' : 'blur-0 brightness-100',
          gameState === 'MAP' && 'opacity-0 z-[-5] pointer-events-none'
        )}
        autoPlay
        playsInline
        muted
      />

      {!isReady && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/80 backdrop-blur-md">
          <div className="rounded-[2rem] border-8 border-white bg-indigo-500/90 px-10 py-8 text-center shadow-[0_20px_0_rgba(67,56,202,0.8)]">
            <div className="text-3xl font-black text-white" style={{ fontFamily: HEADING_FONT }}>Waking up AI Vision...</div>
            <div className="mt-2 text-xl font-bold text-indigo-200" style={{ fontFamily: BODY_FONT }}>Hold tight, magic is loading ✨</div>
          </div>
        </div>
      )}

      {/* TOP HUD (Only visible on map) */}
      <AnimatePresence>
        {gameState === 'MAP' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute top-6 left-6 z-50 flex gap-6 w-full pr-12 justify-between pointer-events-auto">
            <button className="rounded-full border-[5px] border-white bg-pink-400 px-6 py-3 text-xl font-black text-white shadow-[0_8px_0_rgba(190,24,93,0.8)] hover:translate-y-1 hover:shadow-none transition-all" style={{ fontFamily: HEADING_FONT }}>
              Back Home
            </button>
            <div className="flex items-center gap-4 rounded-3xl border-[5px] border-white bg-yellow-300 px-6 py-2 shadow-[0_8px_0_rgba(161,98,7,0.8)]">
              <span className="text-3xl animate-pulse">⭐</span>
              <span className="text-3xl font-black text-yellow-950" style={{ fontFamily: HEADING_FONT }}>{score}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pointer-events-none absolute inset-0 z-10">
        <AnimatePresence mode="wait">
          {gameState === 'MAP' && (
            <div key="map" className="pointer-events-auto h-full w-full">
              <MapOverlay currentLevel={currentLevel} onLevelSelect={handleLevelSelect} />
            </div>
          )}
          {gameState === 'INVITATION' && <InvitationOverlay key="invitation" levelData={levelData} />}
          {gameState === 'SHADOW_GUIDE' && (
            <ShadowGuideOverlay
              key="shadow"
              isSignDetected={isSignDetected}
              progress={Math.min(signHeldTime / 1500, 1)}
              handCenter={handCenter}
              levelData={levelData}
            />
          )}
          {gameState === 'MAGIC_TRIGGER' && <MagicTriggerOverlay key="magic" handCenter={handCenter} levelData={levelData} />}
          {gameState === 'REVEAL' && <RevealOverlay key="reveal" levelData={levelData} />}
          {gameState === 'DANCE_OFF' && <DanceOffOverlay key="dance" score={score} levelData={levelData} onComplete={handleReturnToMap} />}
        </AnimatePresence>
      </div>
    </div>
  );
}

function triggerLuminaCrush() {
  const end = Date.now() + 2000;
  const frame = () => {
    confetti({ particleCount: 15, angle: 90, spread: 80, startVelocity: 45, origin: { x: 0.5, y: 0.8 }, colors: ['#fde047', '#38bdf8', '#f472b6', '#a3e635'] });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}

function MapOverlay({ currentLevel, onLevelSelect }: { currentLevel: number; onLevelSelect: (level: number) => void; }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, []);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col">
      <div ref={scrollRef} className="relative h-full overflow-y-auto overflow-x-hidden pt-24 pb-32">
        <div className="flex flex-col items-center w-full mb-12">
          <div className="rounded-[40px] border-[8px] border-white bg-indigo-500/90 px-12 py-6 shadow-[0_15px_0_rgba(67,56,202,0.8)] backdrop-blur-sm">
            <h2 className="text-5xl font-black text-white text-center tracking-wide" style={{ fontFamily: HEADING_FONT, WebkitTextStroke: '3px #3730a3', textShadow: '0 6px 0 rgba(0,0,0,0.15)' }}>
              Path of Lumina
            </h2>
          </div>
        </div>

        <div className="relative flex flex-col items-center justify-end min-h-[2500px]">
          {/* Main SVG Winding Path */}
          <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 400 2500" preserveAspectRatio="none">
            <path d="M 200,2400 C 50,2200 350,2000 200,1800 C 50,1600 350,1400 200,1200 C 50,1000 350,800 200,600 C 50,400 350,200 200,50" stroke="rgba(255,255,255,0.3)" strokeWidth="24" fill="none" strokeLinecap="round" />
            <path d="M 200,2400 C 50,2200 350,2000 200,1800 C 50,1600 350,1400 200,1200 C 50,1000 350,800 200,600 C 50,400 350,200 200,50" stroke="#f472b6" strokeWidth="24" fill="none" strokeLinecap="round" strokeDasharray="30 30" />
          </svg>

          {/* Place Nodes along the path mathematically */}
          {signLevels.map((lvl, index) => {
            // Distribute 10 levels evenly across the 2500px height (bottom to top)
            const yPos = 2400 - (index * 230);
            const xOffset = index % 2 === 0 ? 0 : (index % 4 === 1 ? -120 : 120); 

            return (
              <div key={lvl.id} className="absolute" style={{ top: `${yPos}px`, marginLeft: `${xOffset}px` }}>
                <LevelNode 
                  level={lvl.id} 
                  emoji={lvl.emoji} 
                  isActive={currentLevel === lvl.id} 
                  isUnlocked={currentLevel >= lvl.id} 
                  onClick={onLevelSelect} 
                />
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

function LevelNode({ level, emoji, isActive, isUnlocked, onClick }: any) {
  return (
    <motion.div animate={isActive ? { scale: [1, 1.1, 1] } : {}} transition={{ duration: 1.5, repeat: isActive ? Infinity : 0 }}>
      <button
        type="button"
        disabled={!isUnlocked}
        onClick={() => onClick(level)}
        className={cn(
          'relative flex h-28 w-28 items-center justify-center rounded-full border-[8px] border-white shadow-[0_12px_0_rgba(0,0,0,0.25)] transition-transform hover:scale-110',
          isUnlocked ? (level % 2 === 0 ? 'bg-cyan-400' : 'bg-fuchsia-400') : 'bg-slate-500 opacity-60 grayscale cursor-not-allowed',
          isActive && 'ring-8 ring-white/50 ring-offset-4'
        )}
      >
        <span className="text-5xl drop-shadow-md">{emoji}</span>
        {!isUnlocked && <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center"><span className="text-3xl">🔒</span></div>}
      </button>
    </motion.div>
  );
}

function InvitationOverlay({ levelData }: { levelData: any }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-md">
      <motion.div
        initial={{ y: -500, scale: 0.5 }}
        animate={{ y: 0, scale: 1 }}
        transition={{ type: 'spring', bounce: 0.7, duration: 1 }}
        className="relative flex flex-col items-center rounded-[50px] border-[10px] border-white bg-indigo-500 p-12 shadow-[0_25px_0_rgba(49,46,129,0.8)] max-w-lg text-center"
      >
        <div className="w-48 h-48 mb-6">
          <GuideHand sign={levelData.sign} />
        </div>
        <div className="text-4xl font-black text-white" style={{ fontFamily: HEADING_FONT }}>{levelData.title}</div>
        <div className="mt-4 text-xl font-bold text-indigo-200" style={{ fontFamily: BODY_FONT }}>{levelData.instruction}</div>
      </motion.div>
    </motion.div>
  );
}

function ShadowGuideOverlay({ isSignDetected, progress, handCenter, levelData }: any) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 pointer-events-none">
      
      {/* HUD Instruction */}
      <div className="absolute top-10 w-full flex justify-center">
         <div className="bg-black/60 backdrop-blur-md rounded-3xl p-6 border-4 border-white/20 shadow-2xl">
            <h2 className="text-4xl font-black text-white text-center" style={{ fontFamily: BODY_FONT }}>{levelData.instruction}</h2>
         </div>
      </div>

      {/* Guide Hand Box */}
      <div className="absolute right-10 bottom-10 rounded-[3rem] border-[6px] border-cyan-300 bg-black/50 p-6 shadow-[0_0_40px_rgba(0,255,255,0.4)] backdrop-blur-xl">
        <motion.div animate={{ scale: [1, 1.05, 1], y: [0, -8, 0] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}>
          <div className="w-44 h-44">
             <GuideHand sign={levelData.sign} glowIntensity={progress} />
          </div>
        </motion.div>
      </div>

      {/* Power Bar */}
      <div className="absolute bottom-16 left-10 w-96">
        <p className={`text-3xl font-black mb-4 drop-shadow-md transition-colors ${isSignDetected ? 'text-green-400 animate-pulse' : 'text-white'}`} style={{ fontFamily: HEADING_FONT }}>
          {isSignDetected ? "HOLD IT!" : "Mirror the sign!"}
        </p>
        <div className="h-16 w-full rounded-full border-[6px] border-white bg-black/60 overflow-hidden relative shadow-[0_0_30px_rgba(0,0,0,0.8)]">
           <motion.div 
             className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-fuchsia-500"
             animate={{ width: `${progress * 100}%` }}
             transition={{ ease: "linear", duration: 0.1 }}
           />
        </div>
      </div>

      {isSignDetected && handCenter && (
        <motion.div
          className="absolute -ml-36 -mt-36 h-72 w-72 rounded-full border-[12px] border-yellow-300 border-l-cyan-400 border-r-fuchsia-500"
          style={{ left: `${(1 - handCenter.x) * 100}%`, top: `${handCenter.y * 100}%` }}
          animate={{ rotate: 360, scale: 1 + progress * 0.4 }}
          transition={{ duration: 0.6, repeat: Infinity, ease: 'linear' }}
        >
          <div className="absolute inset-0 rounded-full bg-white/30 backdrop-blur-sm" />
          <motion.div className="absolute inset-0 rounded-full bg-gradient-to-tr from-cyan-300 via-fuchsia-500 to-pink-500 mix-blend-overlay" style={{ opacity: progress }} />
        </motion.div>
      )}
    </motion.div>
  );
}

function MagicTriggerOverlay({ levelData }: any) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center bg-cyan-400/50 backdrop-blur-md pointer-events-none">
      <span className="text-[200px] drop-shadow-2xl animate-spin">{levelData.emoji}</span>
      <motion.h1
        initial={{ scale: 0, y: 100 }}
        animate={{ scale: [1.2, 1], y: 0 }}
        transition={{ duration: 0.8, type: 'spring', bounce: 0.8 }}
        className="z-30 text-8xl font-black text-white drop-shadow-[0_18px_0_rgba(0,0,0,0.26)] mt-10"
        style={{ fontFamily: HEADING_FONT, WebkitTextStroke: '4px #0284c7' }}
      >
        AMAZING!
      </motion.h1>
    </motion.div>
  );
}

function RevealOverlay({ levelData }: { levelData: any }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-20 overflow-hidden bg-[#38bdf8] flex flex-col items-center justify-center">
      <motion.div animate={{ y: [0, -20, 0] }} transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }} className="absolute top-20 right-32 w-40 h-40 bg-yellow-300 rounded-full shadow-[0_0_80px_#fde047]" />
      
      <h1 className="relative z-10 text-[120px] font-black text-white drop-shadow-2xl tracking-widest mb-10" style={{ fontFamily: HEADING_FONT, WebkitTextStroke: '4px #0284c7' }}>
        {levelData.meaning.toUpperCase()}
      </h1>
      
      <div className="bg-white/30 rounded-full px-16 py-6 border-4 border-white/50 backdrop-blur-md z-10">
        <h2 className="text-4xl font-black text-white text-center" style={{ fontFamily: BODY_FONT }}>
          {levelData.useCase}
        </h2>
      </div>

      <motion.svg className="absolute bottom-0 w-[200%] h-80" viewBox="0 0 1200 120" preserveAspectRatio="none" animate={{ x: [0, -600] }} transition={{ repeat: Infinity, duration: 4, ease: "linear" }}>
        <path d="M0,40 C150,80 350,0 600,40 C850,80 1050,0 1200,40 L1200,120 L0,120 Z" fill="rgba(255,255,255,0.3)" />
        <path d="M0,60 C200,10 400,110 600,60 C800,10 1000,110 1200,60 L1200,120 L0,120 Z" fill="#0284c7" />
      </motion.svg>
    </motion.div>
  );
}

function DanceOffOverlay({ score, levelData, onComplete }: any) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-[60] flex flex-col items-center justify-center bg-slate-900 pointer-events-auto">
      <motion.div animate={{ backgroundColor: ['#4c1d95', '#be185d', '#0f766e', '#4c1d95'] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute inset-0 z-0" />
      <div className="absolute inset-0 z-0 opacity-30 bg-[linear-gradient(rgba(255,255,255,0.2)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.2)_1px,transparent_1px)] bg-[size:50px_50px] [transform:perspective(500px)_rotateX(60deg)] origin-bottom" />

      <div className="relative z-10 flex flex-col items-center text-center">
        <h1 className="text-8xl font-black text-white mb-10 drop-shadow-[0_0_30px_rgba(255,255,255,0.8)]" style={{ fontFamily: HEADING_FONT, WebkitTextStroke: '3px #000' }}>
          SIGN-SATIONAL!
        </h1>

        <motion.div animate={{ y: [0, -20, 0] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }} className="mb-8 text-[180px] drop-shadow-[0_0_50px_rgba(255,255,255,0.5)]">
          {levelData.emoji}
        </motion.div>

        <div className="bg-white/20 rounded-full px-12 py-4 mb-8 border-4 border-white/40 shadow-2xl backdrop-blur-sm">
          <h2 className="text-6xl font-black text-white text-center tracking-widest uppercase" style={{ fontFamily: BODY_FONT }}>
            {levelData.meaning}
          </h2>
        </div>

        <button 
          onClick={onComplete}
          className="mt-6 rounded-[30px] border-[6px] border-white bg-white px-12 py-6 text-4xl font-black text-indigo-700 shadow-[0_15px_0_rgba(0,0,0,0.3)] hover:translate-y-2 hover:shadow-[0_5px_0_rgba(0,0,0,0.3)] transition-all"
          style={{ fontFamily: HEADING_FONT }}
        >
          Continue Map ➔
        </button>
      </div>
    </motion.div>
  );
}