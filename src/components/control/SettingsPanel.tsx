import React from 'react';
import { X, Volume2, Mic, Video, Sparkles, Headphones, Speaker, Waves } from 'lucide-react';
import { useUIStore } from '@/store/useRoomStore';
import { PRESET_LABELS, PRESET_DESCRIPTIONS } from '@/utils/audio/AcousticEnvironment';
import type { AcousticPreset } from '@/types';

export const SettingsPanel: React.FC = () => {
  const {
    isSettingsOpen,
    toggleSettings,
    masterVolume,
    setMasterVolume,
    noiseSuppressionEnabled,
    toggleNoiseSuppression,
    spatialAudioEnabled,
    toggleSpatialAudio,
    spatialAudioConfig,
    setSpatialAudioConfig,
    acousticConfig,
    setAcousticConfig,
    microphoneMuted,
    cameraOn,
  } = useUIStore();

  if (!isSettingsOpen) return null;

  const acousticPresets: { value: AcousticPreset; icon: string }[] = [
    { value: 'none', icon: '🔇' },
    { value: 'small_room', icon: '🏢' },
    { value: 'cathedral', icon: '⛪' },
    { value: 'cave', icon: '🕳️' },
    { value: 'auditorium', icon: '🎭' },
    { value: 'outdoor', icon: '🌿' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="glass rounded-2xl w-full max-w-md mx-4 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="text-lg font-semibold text-white font-display">设置</h2>
          <button
            onClick={toggleSettings}
            className="p-2 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-neon-cyan/20">
                <Volume2 size={18} className="text-neon-cyan" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-white">音频设置</h3>
                <p className="text-xs text-white/50">调整音量和音频效果</p>
              </div>
            </div>

            <div className="space-y-3 pl-11">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/70">主音量</span>
                  <span className="text-sm text-white/50">
                    {Math.round(masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={masterVolume}
                  onChange={(e) => setMasterVolume(parseFloat(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer accent-neon-cyan"
                />
              </div>

              <div className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <Sparkles size={16} className="text-neon-purple" />
                  <div>
                    <p className="text-sm text-white/80">AI 降噪</p>
                    <p className="text-xs text-white/40">实时过滤背景噪音</p>
                  </div>
                </div>
                <button
                  onClick={toggleNoiseSuppression}
                  className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${
                    noiseSuppressionEnabled
                      ? 'bg-neon-purple'
                      : 'bg-white/20'
                  }`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
                      noiseSuppressionEnabled
                        ? 'translate-x-7'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <Headphones size={16} className="text-neon-cyan" />
                  <div>
                    <p className="text-sm text-white/80">空间音频</p>
                    <p className="text-xs text-white/40">3D 环绕立体声效果</p>
                  </div>
                </div>
                <button
                  onClick={toggleSpatialAudio}
                  className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${
                    spatialAudioEnabled
                      ? 'bg-neon-cyan'
                      : 'bg-white/20'
                  }`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
                      spatialAudioEnabled
                        ? 'translate-x-7'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {spatialAudioEnabled && (
                <div className="space-y-3 pt-2 pl-4 border-l border-white/10">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/60">输出模式</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSpatialAudioConfig({ outputMode: 'headphones' })}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                          spatialAudioConfig.outputMode === 'headphones'
                            ? 'bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/30'
                            : 'bg-white/5 text-white/50 border border-white/10 hover:bg-white/10'
                        }`}
                      >
                        <Headphones size={14} />
                        耳机
                      </button>
                      <button
                        onClick={() => setSpatialAudioConfig({ outputMode: 'speakers' })}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                          spatialAudioConfig.outputMode === 'speakers'
                            ? 'bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/30'
                            : 'bg-white/5 text-white/50 border border-white/10 hover:bg-white/10'
                        }`}
                      >
                        <Speaker size={14} />
                        外放
                      </button>
                    </div>
                    {spatialAudioConfig.outputMode === 'speakers' && (
                      <p className="text-xs text-white/30">
                        外放模式使用立体声声像定位 + 交叉混音，适合笔记本扬声器
                      </p>
                    )}
                  </div>

                  {spatialAudioConfig.outputMode === 'speakers' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/60">
                          交叉混音: {Math.round(spatialAudioConfig.speakerCrosstalk * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="0.8"
                        step="0.05"
                        value={spatialAudioConfig.speakerCrosstalk}
                        onChange={(e) =>
                          setSpatialAudioConfig({
                            speakerCrosstalk: parseFloat(e.target.value),
                          })
                        }
                        className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-neon-cyan"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/60">距离衰减模型</span>
                    </div>
                    <select
                      value={spatialAudioConfig.distanceModel}
                      onChange={(e) =>
                        setSpatialAudioConfig({
                          distanceModel: e.target.value as any,
                        })
                      }
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white/80 focus:outline-none focus:border-neon-cyan/50"
                    >
                      <option value="linear">线性</option>
                      <option value="inverse">反比</option>
                      <option value="exponential">指数</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/60">声像模型</span>
                    </div>
                    <select
                      value={spatialAudioConfig.panningModel}
                      onChange={(e) =>
                        setSpatialAudioConfig({
                          panningModel: e.target.value as any,
                        })
                      }
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white/80 focus:outline-none focus:border-neon-cyan/50"
                    >
                      <option value="equalpower">等功率</option>
                      <option value="HRTF">HRTF</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/60">
                        滚降系数: {spatialAudioConfig.rolloffFactor}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="3"
                      step="0.1"
                      value={spatialAudioConfig.rolloffFactor}
                      onChange={(e) =>
                        setSpatialAudioConfig({
                          rolloffFactor: parseFloat(e.target.value),
                        })
                      }
                      className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-neon-cyan"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-white/10 pt-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20">
                <Waves size={18} className="text-amber-400" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-white">声学环境</h3>
                <p className="text-xs text-white/50">模拟不同房间的混响效果</p>
              </div>
            </div>

            <div className="space-y-3 pl-11">
              <div className="grid grid-cols-3 gap-2">
                {acousticPresets.map(({ value, icon }) => (
                  <button
                    key={value}
                    onClick={() => setAcousticConfig({ preset: value })}
                    className={`flex flex-col items-center gap-1 px-2 py-2.5 rounded-lg text-xs transition-all ${
                      acousticConfig.preset === value
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30 scale-[1.02]'
                        : 'bg-white/5 text-white/50 border border-white/10 hover:bg-white/10 hover:text-white/70'
                    }`}
                  >
                    <span className="text-base">{icon}</span>
                    <span className="truncate w-full text-center">
                      {PRESET_LABELS[value].replace(/（.*）/, '')}
                    </span>
                  </button>
                ))}
              </div>

              {acousticConfig.preset !== 'none' && (
                <>
                  <p className="text-xs text-white/30">
                    {PRESET_DESCRIPTIONS[acousticConfig.preset]}
                  </p>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/60">
                        混响强度: {Math.round(acousticConfig.wetMix * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="0.8"
                      step="0.05"
                      value={acousticConfig.wetMix}
                      onChange={(e) =>
                        setAcousticConfig({ wetMix: parseFloat(e.target.value) })
                      }
                      className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-amber-400"
                    />
                  </div>

                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="text-xs text-white/70">距离关联混响</p>
                      <p className="text-xs text-white/30">
                        距离越远混响越强
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        setAcousticConfig({
                          distanceScaling: !acousticConfig.distanceScaling,
                        })
                      }
                      className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${
                        acousticConfig.distanceScaling
                          ? 'bg-amber-400'
                          : 'bg-white/20'
                      }`}
                    >
                      <div
                        className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
                          acousticConfig.distanceScaling
                            ? 'translate-x-5'
                            : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="border-t border-white/10 pt-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/20">
                <Mic size={18} className="text-green-400" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-white">麦克风</h3>
                <p className="text-xs text-white/50">
                  {microphoneMuted ? '已静音' : '已开启'}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <Video size={18} className="text-blue-400" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-white">摄像头</h3>
                <p className="text-xs text-white/50">
                  {cameraOn ? '已开启' : '已关闭'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-white/10 bg-white/5">
          <button
            onClick={toggleSettings}
            className="w-full py-2.5 bg-neon-cyan/20 text-neon-cyan rounded-xl font-medium hover:bg-neon-cyan/30 transition-colors"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
};
