import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Mic,
  Video,
  Sparkles,
  MessageSquare,
  ArrowRight,
  Plus,
  LogIn,
  Volume2,
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');
  const [roomId, setRoomId] = useState('');
  const [roomName, setRoomName] = useState('');
  const [activeTab, setActiveTab] = useState<'join' | 'create'>('join');
  const [isLoading, setIsLoading] = useState(false);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim() || !roomName.trim()) return;

    setIsLoading(true);
    const newRoomId = uuidv4().slice(0, 8);

    setTimeout(() => {
      localStorage.setItem('userName', nickname.trim());
      navigate(`/room/${newRoomId}`, {
        state: { roomName: roomName.trim(), isHost: true },
      });
    }, 500);
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim() || !roomId.trim()) return;

    setIsLoading(true);

    setTimeout(() => {
      localStorage.setItem('userName', nickname.trim());
      navigate(`/room/${roomId.trim()}`, {
        state: { isHost: false },
      });
    }, 500);
  };

  const features = [
    {
      icon: Volume2,
      title: '空间音频',
      description: '3D环绕立体声，近大远小，感受真实空间方位',
      color: 'text-neon-cyan',
      bgColor: 'bg-neon-cyan/20',
    },
    {
      icon: Users,
      title: '虚拟房间',
      description: '2D俯视图展示，拖拽移动，自由选择聆听位置',
      color: 'text-neon-purple',
      bgColor: 'bg-neon-purple/20',
    },
    {
      icon: Sparkles,
      title: 'AI降噪',
      description: '实时过滤背景噪音，让对话更清晰',
      color: 'text-green-400',
      bgColor: 'bg-green-500/20',
    },
    {
      icon: MessageSquare,
      title: '实时转写',
      description: '语音自动转文字，按说话人分段显示',
      color: 'text-neon-pink',
      bgColor: 'bg-neon-pink/20',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-dark flex flex-col">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-32 w-96 h-96 bg-neon-cyan/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-neon-purple/10 rounded-full blur-3xl" />
      </div>

      <header className="relative z-10 px-8 py-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-neon-cyan to-neon-purple">
            <Users size={24} className="text-white" />
          </div>
          <span className="text-xl font-bold font-display text-gradient">
            虚拟会议室
          </span>
        </div>
      </header>

      <main className="flex-1 relative z-10 flex items-center justify-center px-8 py-12">
        <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="space-y-4">
              <h1 className="text-5xl lg:text-6xl font-bold font-display leading-tight">
                <span className="text-white">沉浸式</span>
                <br />
                <span className="text-gradient">空间音频会议</span>
              </h1>
              <p className="text-lg text-white/60 leading-relaxed max-w-lg">
                每个参会者在虚拟房间里都有独立位置，声音会根据说话人的方位和距离产生变化，
                让远程会议如面对面般自然。
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="glass rounded-xl p-4 hover:bg-white/10 transition-colors"
                >
                  <div
                    className={`w-10 h-10 rounded-lg ${feature.bgColor} flex items-center justify-center mb-3`}
                  >
                    <feature.icon size={20} className={feature.color} />
                  </div>
                  <h3 className="text-white font-semibold mb-1">{feature.title}</h3>
                  <p className="text-sm text-white/50">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass rounded-2xl p-8 shadow-2xl">
            <div className="flex mb-6 bg-white/5 rounded-xl p-1">
              <button
                onClick={() => setActiveTab('join')}
                className={`flex-1 py-2.5 px-4 rounded-lg font-medium text-sm transition-all ${
                  activeTab === 'join'
                    ? 'bg-neon-cyan/20 text-neon-cyan'
                    : 'text-white/50 hover:text-white/80'
                }`}
              >
                <LogIn size={16} className="inline mr-2" />
                加入房间
              </button>
              <button
                onClick={() => setActiveTab('create')}
                className={`flex-1 py-2.5 px-4 rounded-lg font-medium text-sm transition-all ${
                  activeTab === 'create'
                    ? 'bg-neon-cyan/20 text-neon-cyan'
                    : 'text-white/50 hover:text-white/80'
                }`}
              >
                <Plus size={16} className="inline mr-2" />
                创建房间
              </button>
            </div>

            {activeTab === 'join' ? (
              <form onSubmit={handleJoinRoom} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-sm text-white/70 font-medium">
                    你的昵称
                  </label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="输入你的昵称"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm text-white/70 font-medium">
                    房间 ID
                  </label>
                  <input
                    type="text"
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                    placeholder="输入房间 ID"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition-all font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!nickname.trim() || !roomId.trim() || isLoading}
                  className="w-full py-3.5 bg-gradient-to-r from-neon-cyan to-neon-purple text-white rounded-xl font-semibold hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 group"
                >
                  {isLoading ? (
                    <span className="animate-pulse">连接中...</span>
                  ) : (
                    <>
                      加入会议
                      <ArrowRight
                        size={18}
                        className="group-hover:translate-x-1 transition-transform"
                      />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleCreateRoom} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-sm text-white/70 font-medium">
                    你的昵称
                  </label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="输入你的昵称"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm text-white/70 font-medium">
                    房间名称
                  </label>
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="输入房间名称"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!nickname.trim() || !roomName.trim() || isLoading}
                  className="w-full py-3.5 bg-gradient-to-r from-neon-cyan to-neon-purple text-white rounded-xl font-semibold hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 group"
                >
                  {isLoading ? (
                    <span className="animate-pulse">创建中...</span>
                  ) : (
                    <>
                      创建房间
                      <Plus
                        size={18}
                        className="group-hover:scale-110 transition-transform"
                      />
                    </>
                  )}
                </button>
              </form>
            )}

            <div className="mt-6 pt-6 border-t border-white/10">
              <div className="flex items-center gap-4 text-xs text-white/40">
                <div className="flex items-center gap-1.5">
                  <Mic size={12} />
                  <span>麦克风</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Video size={12} />
                  <span>摄像头</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Sparkles size={12} />
                  <span>AI降噪</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 px-8 py-6 text-center text-sm text-white/30">
        <p>基于 WebRTC + Web Audio API 构建的沉浸式虚拟会议系统</p>
      </footer>
    </div>
  );
};
