'use client';

import { useState } from 'react';

const SENTIMENTS = [
  { emotion: 'joy', emoji: '😊', label: '기쁨' },
  { emotion: 'sadness', emoji: '😢', label: '슬픔' },
  { emotion: 'anger', emoji: '😠', label: '분노' },
  { emotion: 'anxiety', emoji: '😰', label: '불안' },
  { emotion: 'neutral', emoji: '😐', label: '평온' },
];

interface DiaryEntry {
  datetime: string;
  diary: string;
}

export default function Home() {
  const [content, setContent] = useState('');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState<{ title: string; emotion: string; emoji: string; analysis: string } | null>(null);
  
  // Modal State
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [diaryList, setDiaryList] = useState<DiaryEntry[]>([]);
  const [isListLoading, setIsListLoading] = useState(false);

  const handleAnalyze = async () => {
    if (isAnalyzing) return;
    if (!content.trim()) {
      alert('분석할 일기 내용을 입력해 주세요!');
      return;
    }

    setIsAnalyzing(true);
    setResult(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.details || errorData.error || 'Analysis failed');
      }

      const data = await response.json();
      setResult(data);
    } catch (error: any) {
      console.error('Error:', error);
      alert(`분석 중 오류가 발생했습니다: ${error.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setContent('');
    setResult(null);
    setSelectedDate(null);
  };

  const handleSave = async () => {
    if (!result || !content.trim()) {
      alert('분석 결과가 있어야 저장할 수 있습니다.');
      return;
    }

    setIsSaving(true);
    try {
      // 프록시 API를 사용하여 저장 (CORS 해결)
      const resp = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ diary: content }),
      });

      if (!resp.ok) throw new Error('저장 실패');

      alert('오늘의 일기가 구글 시트에 성공적으로 저장되었습니다!');
      handleReset();
    } catch (error) {
      console.error('Save error:', error);
      alert('저장 중 오류가 발생했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const fetchDiaryList = async () => {
    setIsListModalOpen(true);
    setIsListLoading(true);
    try {
      const resp = await fetch('/api/list');
      const data = await resp.json();
      
      if (data.error) {
        throw new Error(data.details || data.error);
      }
      
      // 구글 시트 데이터가 배열인지 확인
      const processedList = (Array.isArray(data) ? data : []).map((item: any) => {
        // 필드명이 정확하지 않을 경우를 대비한 매칭 로직
        const findValue = (keys: string[]) => {
          const key = Object.keys(item).find(k => keys.includes(k.toLowerCase().trim()));
          return key ? item[key] : '';
        };

        return {
          datetime: findValue(['datetime', 'date', '날짜', '시간', '작성시간']),
          diary: findValue(['diary', 'content', '일기', '내용', '일기내용'])
        };
      }).filter(item => item.datetime || item.diary);

      setDiaryList(processedList);
    } catch (error: any) {
      console.error('List fetch error:', error);
      alert(`목록을 불러오지 못했습니다: ${error.message}`);
    } finally {
      setIsListLoading(false);
    }
  };

  const formatDateHelper = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      // ISO 형식이나 기타 날짜 형식을 'yyyy-MM-dd HH:mm:ss' 형태로 변환
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr.replace(/[TZ]/g, ' ').split('.')[0];
      
      const pad = (n: number) => n.toString().padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    } catch (e) {
      return dateStr.replace(/[TZ]/g, ' ').split('.')[0];
    }
  };

  const selectDiary = (entry: DiaryEntry) => {
    if (!entry.diary) {
      alert('일기 내용이 비어있는 기록입니다.');
      return;
    }
    setContent(entry.diary);
    setSelectedDate(formatDateHelper(entry.datetime.toString()));
    setResult(null); // 이전 분석 결과 초기화
    setIsListModalOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-6 md:p-12 max-w-4xl mx-auto relative">
      {/* List Button */}
      <div className="absolute top-6 right-6 md:top-12 md:right-12">
        <button 
          onClick={fetchDiaryList}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full glass-morphism premium-shadow text-sm font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all active:scale-95"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          일기 목록
        </button>
      </div>

      {/* Header */}
      <header className="w-full text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight">
          AI <span className="gradient-text">분석 일기</span>
        </h1>
        {selectedDate ? (
          <div className="inline-block px-4 py-1.5 rounded-full bg-accent-soft text-accent font-medium text-sm animate-float">
            작성일: {selectedDate}
          </div>
        ) : (
          <p className="text-zinc-500 dark:text-zinc-400 text-lg">
            오늘의 기록을 통해 당신의 마음을 읽어드립니다.
          </p>
        )}
      </header>

      <main className="w-full grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Input Area */}
        <section className="flex flex-col gap-4">
          <div className="glass-morphism premium-shadow rounded-2xl p-6 flex flex-col gap-4">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse"></span>
              일기 작성
            </h2>
            <textarea
              className="w-full h-64 bg-transparent border-none focus:ring-0 text-lg resize-none placeholder:text-zinc-400 outline-none"
              placeholder="여기에 오늘 하루의 마음을 솔직하게 기록해 보세요..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
            <div className="flex flex-col gap-3">
              <button
                onClick={handleAnalyze}
                className="w-full py-4 rounded-xl bg-[#84cc16] hover:bg-[#a3e635] text-white font-bold text-lg premium-shadow transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    분석 중...
                  </>
                ) : (
                  'AI분석'
                )}
              </button>
              
              <div className="flex gap-3">
                <button
                  onClick={handleReset}
                  className="flex-1 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-semibold transition-all hover:bg-zinc-200 dark:hover:bg-zinc-700 active:scale-[0.98]"
                >
                  재시작
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex-1 py-3 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 font-semibold transition-all hover:bg-zinc-50 dark:hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-50"
                >
                  {isSaving ? '저장 중...' : '저장'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Result Area */}
        <section className="flex flex-col gap-6">
          <div className="glass-morphism premium-shadow rounded-2xl p-6">
            {result && (
              <div className="mb-6 pb-6 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-xs font-bold text-accent uppercase tracking-widest mb-2 block">AI 요약 제목</span>
                <h3 className="text-2xl font-bold text-zinc-800 dark:text-zinc-100 leading-tight">
                  &quot;{result.title}&quot;
                </h3>
              </div>
            )}
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              감정 지표
            </h2>
            <div className="flex justify-between items-center px-2">
              {SENTIMENTS.map((s) => {
                const isActive = result?.emotion === s.emotion;
                return (
                  <div
                    key={s.emotion}
                    className={`flex flex-col items-center gap-2 transition-all duration-500 ${
                      isActive ? 'scale-125 translate-y-[-8px]' : result ? 'opacity-40 grayscale-[0.5]' : 'opacity-100'
                    }`}
                  >
                    <span 
                      className={`text-5xl filter transition-all duration-700 ${
                        isActive 
                          ? 'animate-float drop-shadow-[0_0_20px_rgba(99,102,241,0.8)] scale-125' 
                          : result ? 'opacity-30 grayscale blur-[1px]' : 'hover:scale-110'
                      }`}
                    >
                      {s.emoji}
                    </span>
                    <span className={`text-xs font-medium ${isActive ? 'text-accent' : 'text-zinc-400'}`}>
                      {s.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={`glass-morphism premium-shadow rounded-2xl p-6 transition-all duration-700 ${
            result ? 'opacity-100 translate-y-0' : 'opacity-30 pointer-events-none'
          }`}>
            <h2 className="text-xl font-semibold mb-4">AI 일기 감성 분석 결과</h2>
            <div className="bg-accent-soft border border-accent/20 rounded-xl p-5 min-h-[120px]">
              {result ? (
                <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed text-lg">
                  {result.analysis}
                </p>
              ) : (
                <p className="text-zinc-400 italic">
                  일기를 작성하고 분석하면 이곳에 결과가 나타납니다.
                </p>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* List Modal */}
      {isListModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-3xl premium-shadow flex flex-col max-h-[80vh] overflow-hidden">
            <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
              <h2 className="text-xl font-bold italic">과거 기록 목록</h2>
              <button 
                onClick={() => setIsListModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              {isListLoading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <div className="w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-zinc-500 font-medium">기록을 불러오는 중...</p>
                </div>
              ) : diaryList.length > 0 ? (
                <div className="grid gap-3">
                  {diaryList.reverse().map((entry, idx) => (
                    <button
                      key={idx}
                      onClick={() => selectDiary(entry)}
                      className="w-full text-left p-4 rounded-2xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50 border border-transparent hover:border-accent/10 transition-all flex flex-col gap-1 group"
                    >
                      <span className="text-accent text-sm font-bold tracking-tight">
                        {formatDateHelper(entry.datetime.toString())}
                      </span>
                      <p className="text-zinc-600 dark:text-zinc-400 line-clamp-2 text-sm leading-relaxed group-hover:text-zinc-900 dark:group-hover:text-zinc-100 transition-colors">
                        {entry.diary}
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20 text-zinc-400">
                  저장된 일기가 없습니다.
                </div>
              )}
            </div>
            <div className="p-4 bg-zinc-50 dark:bg-zinc-800/30 text-center">
              <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">Total {diaryList.length} Entries</p>
            </div>
          </div>
        </div>
      )}

      <footer className="mt-20 py-8 text-zinc-400 text-sm">
        &copy; 2026 AI Diary Insights. All rights reserved.
      </footer>
    </div>
  );
}
