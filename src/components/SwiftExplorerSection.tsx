import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderTree } from 'lucide-react';
import { SWIFT_PROJECT_FILES, SwiftProjectFile } from '../data/swiftProjectFiles';

interface SwiftExplorerSectionProps {
  onDownloadZip: () => void;
}

const CATEGORIES: ('Все' | SwiftProjectFile['category'])[] = [
  'Все',
  'Core & Auth',
  'Liquid Glass UI',
  'APNs Push',
  'Project Config',
];

export const SwiftExplorerSection: React.FC<SwiftExplorerSectionProps> = ({
  onDownloadZip,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Все' | SwiftProjectFile['category']>('Все');
  const [activePath, setActivePath] = useState<string>(SWIFT_PROJECT_FILES[0].path);
  const [copied, setCopied] = useState(false);

  const filteredFiles = useMemo(() => {
    if (selectedCategory === 'Все') return SWIFT_PROJECT_FILES;
    return SWIFT_PROJECT_FILES.filter((f) => f.category === selectedCategory);
  }, [selectedCategory]);

  const activeFile =
    SWIFT_PROJECT_FILES.find((f) => f.path === activePath) ?? filteredFiles[0] ?? SWIFT_PROJECT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <section id="swift-code" className="py-16 border-t border-slate-200 dark:border-slate-800">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
            Xcode 26 · Swift 6 · SwiftUI
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Исходный код iOS-проекта NetGlass
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2 max-w-2xl">
            Полный набор Swift-модулей: асинхронный клиент на базе{' '}
            <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
              nm17/netschoolapi
            </code>
            , модификаторы Liquid Glass, APNs Push-менеджер, Notification Service Extension и спецификация XcodeGen.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          className="px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <Download className="w-4 h-4" />
          Скачать Swift-проект (.zip)
        </button>
      </div>

      {/* Category Filter Bar */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl overflow-x-auto no-scrollbar mb-6 w-fit max-w-full">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                const nextList =
                  cat === 'Все'
                    ? SWIFT_PROJECT_FILES
                    : SWIFT_PROJECT_FILES.filter((f) => f.category === cat);
                if (nextList.length > 0 && !nextList.some((f) => f.path === activePath)) {
                  setActivePath(nextList[0].path);
                }
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Split Code Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {/* File Tree */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-3 bg-slate-50/70 dark:bg-slate-950/40 max-h-[540px] overflow-y-auto">
          <div className="flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <FolderTree className="w-3.5 h-3.5" />
            <span>ios/NetGlass ({filteredFiles.length})</span>
          </div>

          <div className="space-y-1 mt-1">
            {filteredFiles.map((file) => {
              const isSelected = file.path === activeFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setActivePath(file.path)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors flex items-start gap-2.5 ${
                    isSelected
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <FileCode2 className="w-4 h-4 mt-0.5 shrink-0 text-sky-600 dark:text-sky-400" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{file.name}</div>
                    <div className="text-[11px] opacity-70 truncate">{file.path}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Code Viewer */}
        <div className="lg:col-span-8 flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900">
            <div className="min-w-0">
              <div className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                {activeFile.path}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {activeFile.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Скопировано' : 'Копировать'}
            </button>
          </div>

          <pre className="p-4 sm:p-5 bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed overflow-auto max-h-[480px] tabular-nums">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </section>
  );
};
