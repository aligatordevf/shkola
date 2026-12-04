import React, { useState } from 'react';
import { BellRing, Send, SlidersHorizontal, Sun, Moon } from 'lucide-react';
import { PUSH_PRESETS, PushPreset } from '../data/mockNetSchoolData';

interface PushComposerPanelProps {
  iphoneDark: boolean;
  onToggleIphoneDark: () => void;
  glassOpacity: number;
  onChangeGlassOpacity: (value: number) => void;
  onTriggerPush: (preset: PushPreset) => void;
  pushHistory: { id: string; title: string; time: string }[];
}

export const PushComposerPanel: React.FC<PushComposerPanelProps> = ({
  iphoneDark,
  onToggleIphoneDark,
  glassOpacity,
  onChangeGlassOpacity,
  onTriggerPush,
  pushHistory,
}) => {
  const [customSubject, setCustomSubject] = useState('Информатика');
  const [customMark, setCustomMark] = useState(5);
  const [customWeight, setCustomWeight] = useState(2);
  const [customMessage, setCustomMessage] = useState(
    'ЯУ Домашнее задание «Добавление элементов на экран» проверено.'
  );

  const handleSendCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const preset: PushPreset = {
      id: `custom-${Date.now()}`,
      label: 'Пользовательский Push',
      category: 'NETSCHOOL_GRADE',
      title: `${customSubject}: новая оценка ${customMark}`,
      subtitle: `Вес оценки: ×${customWeight} · Обогащено NotificationService`,
      body: customMessage,
      subject: customSubject,
      mark: customMark,
      weight: customWeight,
      lessonId: 102,
    };
    onTriggerPush(preset);
  };

  const apnsJsonPreview = JSON.stringify(
    {
      aps: {
        alert: {
          title: `${customSubject}: новая оценка ${customMark}`,
          body: customMessage,
        },
        sound: 'default',
        'mutable-content': 1,
        'interruption-level': 'time-sensitive',
        category: 'NETSCHOOL_GRADE',
      },
      subject: customSubject,
      mark: customMark,
      weight: customWeight,
    },
    null,
    2
  );

  return (
    <div className="space-y-6">
      {/* Glass Appearance Controls */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Параметры Liquid Glass на iPhone
            </h3>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => iphoneDark && onToggleIphoneDark()}
              className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                !iphoneDark
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Светлое стекло
            </button>
            <button
              type="button"
              onClick={() => !iphoneDark && onToggleIphoneDark()}
              className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                iphoneDark
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Тёмное стекло
            </button>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-1.5">
            <span>Плотность оптического стекла (.glassEffect)</span>
            <span className="font-mono tabular-nums">{glassOpacity}%</span>
          </div>
          <input
            type="range"
            min={35}
            max={82}
            value={glassOpacity}
            onChange={(e) => onChangeGlassOpacity(Number(e.target.value))}
            className="w-full accent-sky-600 cursor-pointer"
          />
        </div>
      </div>

      {/* APNs Push Simulator */}
      <div
        id="push-studio"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5"
      >
        <div>
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Тестер APNs Push-уведомлений
            </h3>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Отправьте тестовый Push на экран iPhone — баннер сразу обновит оценки или кабинет в дневнике по схеме{' '}
            <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
              nm17/netschoolapi
            </code>
            .
          </p>
        </div>

        {/* Preset Triggers */}
        <div className="flex flex-wrap gap-2">
          {PUSH_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onTriggerPush(preset)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-100 hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Custom APNs Form */}
        <form onSubmit={handleSendCustom} className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Предмет
              </span>
              <select
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Информатика">Информатика</option>
                <option value="Алгебра">Алгебра</option>
                <option value="Литература">Литература</option>
                <option value="География">География</option>
                <option value="Иностранный (английский) язык">Иностранный (английский) язык</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Оценка
              </span>
              <select
                value={customMark}
                onChange={(e) => setCustomMark(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 tabular-nums"
              >
                <option value={5}>5 (Отлично)</option>
                <option value={4}>4 (Хорошо)</option>
                <option value={3}>3 (Удовл.)</option>
                <option value={2}>2 (Неуд.)</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Вес оценки
              </span>
              <select
                value={customWeight}
                onChange={(e) => setCustomWeight(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 tabular-nums"
              >
                <option value={1}>×1 (Обычный)</option>
                <option value={2}>×2 (Контрольная)</option>
                <option value={3}>×3 (Итоговая)</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Текст уведомления
            </span>
            <input
              type="text"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </label>

          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            Отправить Push на симулятор
          </button>
        </form>

        {/* APNs Payload JSON Preview */}
        <div className="pt-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span>APNs Payload (обрабатывается в NotificationService.swift)</span>
            <span className="font-mono">mutable-content: 1</span>
          </div>
          <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto leading-relaxed">
            {apnsJsonPreview}
          </pre>
        </div>

        {pushHistory.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Журнал отправленных Push-событий
            </p>
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              {pushHistory.slice(0, 4).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{item.title}</span>
                  <span className="font-mono tabular-nums text-slate-400 shrink-0">{item.time}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
